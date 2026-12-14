## Context

见 `proposal.md` 的 Why。当前状态：

- `server.py` 中 8 个端点共 10 处 `raise HTTPException(..., detail=...)`，服务层抛 `ValueError("CODE")` 后由每个端点各自 try/except 翻译——同一映射逻辑复制了 6 份。
- 测试 6 处断言 `res.json()["detail"]`，其中 2 处（out of stock、Missing userId）做子串匹配，其余做精确匹配。
- Node 端错误通道：`sendError(res, code, message, status)` 输出 `{code, message}`，catch 块集中映射——Python 与之对齐即合规。
- `error-handling` 规范的场景全部使用列表格式，行为契约完整。

## Goals / Non-Goals

**Goals:**

- Python 全部业务错误输出 `{code, message}`，状态码映射与 Node 一致。
- 错误码→状态码映射收敛到唯一一处，消除 6 份重复的 try/except。
- 测试从断言 `detail` 切换到断言 `code`（必要时补 `message` 检查），测试数保持 8。

**Non-Goals:**

- 不统一 FastAPI 框架级错误（如请求体校验失败的 422 `RequestValidationError`）——那是框架输入校验，不是 `error-handling` 规范定义的业务错误；在文章中记录该边界。
- 不改动服务层的 `ValueError("CODE")` 抛错方式（它与 Node 的 `Error('CODE')` 对称，是双实现共享的领域错误通道）。
- 不新增错误码。

## Decisions

**D1: 全局 `ValueError` 异常处理器 + 集中映射表，而非逐端点翻译**

注册一个 `app.exception_handler(ValueError)`：查 `CODE → status` 表命中则返回 `JSONResponse({"code":..., "message":...}, status)`；未命中（编程错误）则原样 re-raise 走 500。端点函数回归「调服务、返回结果」的薄层，10 处 raise 与 6 份 try/except 全部删除。映射表是 `error-handling` 规范的程序化表达，单一事实来源。

- 备选：保留 try/except、改返回 `JSONResponse`——样板依旧重复，新端点还会继续复制，弃用。

**D2: 404 类端点改抛 `ValueError("NOT_FOUND")` 等领域码**

`get_product` / `get_order` / `pay_order` 当前直接 `raise HTTPException(404)`。改为抛领域错误码（`PRODUCT_NOT_FOUND` 保留原码更精确），统一走 D1 通道。注意：`get_product` 用 `PRODUCT_NOT_FOUND`（与加购不存在商品一致），`get_order` / `pay_order` 用 `NOT_FOUND`（与 Node 一致）。

- 备选：保留 HTTPException 并为其注册第二个处理器——两条通道两处维护，违背 D1 的单一映射原则，弃用。

**D3: `message` 沿用现有文案，仅新增 `code` 字段**

现有文案（"Out of stock"、"Order not found" 等）已是人类可读的，保持不变可以最小化测试改写面（子串断言只需把 `["detail"]` 换成 `["message"]`）。code 取服务层已抛的领域码，与 Node 的错误码集合一致。

**D4: 测试断言 `code` 精确匹配 + `message` 子串保留**

7 处 `detail` 断言（含 1 处双断言场景）全部改为：`res.json()["code"] == "<CODE>"` 精确断言 + 原 `detail` 子串检查移到 `message` 上保留。比只断言 code 更强：格式与文案同时锁定。

**D5: `.openspec.yaml` 声明 `skip_specs: true`**

`error-handling` 契约已存在，Python 侧是「实现向规范对齐」，无 spec 级行为变化。

**D6: Node 补 `MAX_QUANTITY_EXCEEDED` 映射（实施中发现的范围修正）**

任务 2.1 的双实现映射表核对发现：Node `server.js` 的 catch 块没有 `MAX_QUANTITY_EXCEEDED` 分支——cart 服务会抛出该码，HTTP 层未命中映射会走 500，而 `error-handling` 规范的场景明确要求 400。原计划「Node 无变更」基于错误前提（未逐项核对 Node 映射表）。修正：Node catch 补一行 `MAX_QUANTITY_EXCEEDED → 400`，集成测试补一条超限用例。这正是「统一错误契约」change 应当覆盖的内容，跨检查发现即修复，而不是记成新债务。

## Risks / Trade-offs

- [Python 响应结构变更影响既有消费者] → 本仓库内唯一消费者是测试（同步改写）；对外契约与 Node 对齐是本次目的，双实现一致性收益大于兼容性成本。
- [全局异常处理器可能吞掉非业务 ValueError] → 未命中映射表即 re-raise，编程错误仍走 500 + 堆栈；测试覆盖一条未知码路径可锁死该行为（可选）。
- [FastAPI 422 仍为框架格式] → 记录为已知边界而非债务：`error-handling` 规范管辖业务错误，输入校验错误格式由框架负责，双实现同样不对齐（Node 手工解析，无 422 通道）。

## Migration Plan

无迁移。响应体结构变更随本次部署生效；无数据迁移、无灰度需求。

## Open Questions

无。
