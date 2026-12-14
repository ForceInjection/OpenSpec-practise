import http from 'http'
import { ProductRepo, CartRepo, OrderRepo } from '../repo/memoryRepo.js'
import { CatalogService } from '../services/catalog.js'
import { CartService } from '../services/cart.js'
import { OrderService } from '../services/order.js'

const productRepo = new ProductRepo()
const cartRepo = new CartRepo()
const orderRepo = new OrderRepo()

const catalogService = new CatalogService(productRepo)
const cartService = new CartService(cartRepo, productRepo)
const orderService = new OrderService(cartRepo, orderRepo, productRepo)

const readJson = async (req) => {
  return new Promise((resolve, reject) => {
    let body = ''
    req.on('data', chunk => body += chunk)
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {})
      } catch (e) {
        reject(e)
      }
    })
  })
}

const sendJson = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

const sendError = (res, code, message, status = 500) => {
  sendJson(res, status, { code, message })
}

export function createServer() {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`)
    const pathname = url.pathname

    try {
      if (pathname === '/api/products' && req.method === 'GET') {
        const name = url.searchParams.get('name')
        const sort = url.searchParams.get('sort')
        return sendJson(res, 200, catalogService.list(name, sort))
      }

      if (pathname === '/api/products' && req.method === 'POST') {
        const body = await readJson(req)
        const product = catalogService.addProduct(body)
        return sendJson(res, 201, product)
      }

      if (pathname.startsWith('/api/products/') && req.method === 'GET') {
        const id = pathname.split('/').pop()
        const product = catalogService.getProduct(id)
        if (!product) return sendError(res, 'NOT_FOUND', 'Product not found', 404)
        return sendJson(res, 200, product)
      }

      if (pathname === '/api/cart/items' && req.method === 'POST') {
        const body = await readJson(req)
        // Mock user ID for dev
        const userId = 'user_dev'
        const cart = cartService.addToCart(userId, body.productId, body.quantity)
        return sendJson(res, 200, cart)
      }

      if (pathname === '/api/cart/items' && req.method === 'GET') {
        // Mock user ID for dev
        const userId = 'user_dev'
        const cart = cartService.getCart(userId)
        return sendJson(res, 200, cart)
      }

      if (pathname.startsWith('/api/cart/items/') && req.method === 'DELETE') {
        const productId = pathname.split('/').pop()
        // Mock user ID for dev
        const userId = 'user_dev'
        const cart = cartService.removeItem(userId, productId)
        return sendJson(res, 200, cart)
      }

      if (pathname === '/api/orders' && req.method === 'POST') {
        const body = await readJson(req)
        // Mock user ID for dev if not provided
        const userId = body.userId || 'user_dev'
        const order = orderService.createOrder(userId)
        return sendJson(res, 201, order)
      }

      if (pathname === '/api/orders' && req.method === 'GET') {
        const userId = url.searchParams.get('userId')
        const list = orderService.listOrders(userId)
        return sendJson(res, 200, list)
      }

      if (pathname.startsWith('/api/orders/') && req.method === 'GET') {
          const id = pathname.split('/').pop()
          const order = orderRepo.findById(id)
          if (!order) return sendError(res, 'NOT_FOUND', 'Order not found', 404)
          return sendJson(res, 200, order)
      }

      if (pathname.startsWith('/api/payments/') && req.method === 'POST') {
        const id = pathname.split('/').pop()
        const order = orderService.payOrder(id)
        return sendJson(res, 200, order)
      }

      sendError(res, 'NOT_FOUND', 'Endpoint not found', 404)

    } catch (e) {
      if (e.message === 'CART_EMPTY')
        return sendError(res, 'CART_EMPTY', '购物车为空', 400)
      if (e.message === 'OUT_OF_STOCK')
        return sendError(res, 'OUT_OF_STOCK', '库存不足', 409)
      if (e.message === 'PRODUCT_NOT_FOUND')
        return sendError(res, 'PRODUCT_NOT_FOUND', '商品不存在', 404)
      if (e.message === 'CART_ITEM_NOT_FOUND')
        return sendError(res, 'CART_ITEM_NOT_FOUND', '购物车中不存在该商品', 404)
      if (e.message === 'MISSING_USER_ID')
        return sendError(res, 'MISSING_USER_ID', '缺少 userId 参数', 400)
      if (e.message === 'MAX_QUANTITY_EXCEEDED')
        return sendError(res, 'MAX_QUANTITY_EXCEEDED', 'Max quantity exceeded', 400)
      if (e.message === 'NOT_FOUND')
        return sendError(res, 'NOT_FOUND', 'Order not found', 404)
        
      console.error(e)
      sendError(res, 'INTERNAL_ERROR', e.message, 500)
    }
  })

  return { server, services: { catalogService, cartService, orderService } }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { server } = createServer()
  server.listen(3000, () => {
    console.log('Server running on port 3000')
  })
}
