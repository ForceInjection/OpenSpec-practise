from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import List, Optional

from ..domain.models import Product, Order, Cart
from ..repo.memory import MemoryRepo
from ..services.catalog import CatalogService
from ..services.cart import CartService
from ..services.order import OrderService

app = FastAPI()

# DI Setup
product_repo = MemoryRepo[Product]()
cart_repo = MemoryRepo[Cart]()
order_repo = MemoryRepo[Order]()

catalog_svc = CatalogService(product_repo)
cart_svc = CartService(cart_repo, catalog_svc)
order_svc = OrderService(order_repo, cart_svc, catalog_svc)

# Unified business error channel: services raise ValueError("CODE"),
# the handler maps it to the spec's {code, message} shape.
# Status codes mirror Node's catch mapping in src/http/server.js.
ERROR_STATUS = {
    "CART_EMPTY": 400,
    "OUT_OF_STOCK": 409,
    "NOT_FOUND": 404,
    "MAX_QUANTITY_EXCEEDED": 400,
    "MISSING_USER_ID": 400,
    "PRODUCT_NOT_FOUND": 404,
    "CART_ITEM_NOT_FOUND": 404,
}

ERROR_MESSAGES = {
    "CART_EMPTY": "Cart is empty",
    "OUT_OF_STOCK": "Out of stock",
    "NOT_FOUND": "Not found",
    "MAX_QUANTITY_EXCEEDED": "Max quantity exceeded",
    "MISSING_USER_ID": "Missing userId",
    "PRODUCT_NOT_FOUND": "Product not found",
    "CART_ITEM_NOT_FOUND": "Cart item not found",
}

@app.exception_handler(ValueError)
async def business_error_handler(request: Request, exc: ValueError):
    code = str(exc)
    if code not in ERROR_STATUS:
        raise exc
    return JSONResponse(
        status_code=ERROR_STATUS[code],
        content={"code": code, "message": ERROR_MESSAGES[code]},
    )

# DTOs
class AddProductRequest(BaseModel):
    name: str
    priceCents: int
    stock: int

class AddToCartRequest(BaseModel):
    userId: str
    productId: str
    quantity: int

class CreateOrderRequest(BaseModel):
    userId: str

@app.get("/api/products", response_model=List[Product])
def list_products(name: Optional[str] = None, sort: Optional[str] = None):
    return catalog_svc.list_products(name, sort)

@app.get("/api/products/{id}", response_model=Product)
def get_product(id: str):
    product = catalog_svc.get_product(id)
    if product is None:
        raise ValueError("PRODUCT_NOT_FOUND")
    return product

@app.post("/api/products", status_code=201, response_model=Product)
def add_product(req: AddProductRequest):
    return catalog_svc.add_product(req.name, req.priceCents, req.stock)

@app.post("/api/cart/items", response_model=Cart)
def add_to_cart(req: AddToCartRequest):
    return cart_svc.add_to_cart(req.userId, req.productId, req.quantity)

@app.get("/api/cart/items", response_model=Cart)
def get_cart_items(userId: str = "user_dev"):
    return cart_svc.get_cart(userId)

@app.delete("/api/cart/items/{productId}", response_model=Cart)
def remove_cart_item(productId: str, userId: str = "user_dev"):
    return cart_svc.remove_item(userId, productId)

@app.post("/api/orders", status_code=201, response_model=Order)
def create_order(req: CreateOrderRequest):
    return order_svc.create_order(req.userId)

@app.get("/api/orders", response_model=List[Order])
def list_orders(userId: Optional[str] = None):
    return order_svc.list_orders(userId)

@app.get("/api/orders/{id}", response_model=Order)
def get_order(id: str):
    order = order_svc.get_order(id)
    if order is None:
        raise ValueError("NOT_FOUND")
    return order

@app.post("/api/payments/{id}", response_model=Order)
def pay_order(id: str):
    order = order_svc.pay_order(id)
    if order is None:
        raise ValueError("NOT_FOUND")
    return order
