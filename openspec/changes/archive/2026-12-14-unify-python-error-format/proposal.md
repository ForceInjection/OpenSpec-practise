## Why

`error-handling` 规范要求所有业务错误返回统一结构 `{ "code": "ERROR_CODE", "message": "Human readable message" }`。Node 端自 MVP 起就符合，Python 端却全部走 FastAPI 的 `HTTPException`，响应体为 `{ "detail": "..." }`——这是 v2.1.0 实践收尾后仓库在册的最后一笔 spec-code 差异债务，历次实践文章均已点名。补齐后，`error-handling` 成为第七个也是最后一个完全落地的能力，双实现契约完全对齐。

## What Changes

- **Python 业务错误通道重构**：全部端点改由统一的异常处理器输出 `{code, message}`，错误码与 HTTP 状态码的映射集中在一张表（CART_EMPTY→400、OUT_OF_STOCK→409、NOT_FOUND→404、MAX_QUANTITY_EXCEEDED→400、MISSING_USER_ID→400、PRODUCT_NOT_FOUND→404、CART_ITEM_NOT_FOUND→404）。
- **`server.py` 去样板化**：删除 10 处 `HTTPException` raise 与逐端点 try/except，服务层 `ValueError("CODE")` 直达异常处理器。
- **测试断言改写**：6 处 `detail` 断言改为 `code` 断言，消息文本检查移到 `message` 字段。
- **无规范变更**：`error-handling` 契约已存在，本次是纯实现对齐；`.openspec.yaml` 声明 `skip_specs: true`。

## Capabilities

### New Capabilities

无。不引入新的系统行为。

### Modified Capabilities

无。本次让 Python 实现**符合**既有 `error-handling` 规范，规范本身不变，不生成 delta spec。

## Impact

- **Python**（`examples/ecommerce-mini-python/`）：
  - `src/api/server.py`：新增 `ValueError` 异常处理器与错误码表；端点删除 try/except 样板
  - `tests/test_smoke.py`：6 处断言改写
- **Node.js**：**一处补齐**——实施核对中发现 `server.js` 的 catch 映射表漏了 `MAX_QUANTITY_EXCEEDED`（cart 服务会抛出，HTTP 层未映射，实际会走 500，而规范场景要求 400）。补一行映射并加集成测试。
- **API 契约**：Python 错误响应体从 `{detail}` 变为 `{code, message}`——对 Python 侧消费者是**响应结构变更**，本仓库内唯一消费者是测试（同步改写）；与 Node 的既有结构对齐是收益。
- **SLO**：异常处理路径仅多一次字典查找，无性能影响。
