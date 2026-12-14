# Tasks

## 1. Python 错误通道重构

- [x] 1.1 在 `examples/ecommerce-mini-python/src/api/server.py` 定义错误码表 `ERROR_STATUS = {"CART_EMPTY": 400, "OUT_OF_STOCK": 409, "NOT_FOUND": 404, "MAX_QUANTITY_EXCEEDED": 400, "MISSING_USER_ID": 400, "PRODUCT_NOT_FOUND": 404, "CART_ITEM_NOT_FOUND": 404}`，注册 `ValueError` 异常处理器：命中返回 `{"code": str(e), "message": <既有文案>}`，未命中 re-raise。验证：任一业务错误端点返回 `{code, message}`
- [x] 1.2 删除 8 个端点中的 try/except 与 10 处 `HTTPException` raise：服务层 `ValueError` 直达处理器；`get_product` 抛 `PRODUCT_NOT_FOUND`，`get_order` / `pay_order` 抛 `NOT_FOUND`。验证：`grep HTTPException src/api/server.py` 无业务路径残留
- [x] 1.3 在 `tests/test_smoke.py` 改写 6 处断言：`["detail"]` → `["code"]` 精确匹配错误码，原文案子串检查移到 `["message"]`。验证：`.venv/bin/python -m pytest tests -q` 显示 8 passed

## 2. 契约核对与全量回归

- [x] 2.1 对照 `error-handling` spec 场景逐条核对：统一结构（code+message）、OUT_OF_STOCK→409、CART_EMPTY→400、NOT_FOUND→404、MAX_QUANTITY_EXCEEDED→400；并与 Node `src/http/server.js` catch 映射表比对状态码一致。验证：Python 测试断言与两侧映射表逐项比对
- [x] 2.2 【核对发现的修正】Node `server.js` catch 补 `MAX_QUANTITY_EXCEEDED → 400` 映射；`__tests__/integration.spec.js` 补一条加购超限用例（quantity 100 → 400 + code=MAX_QUANTITY_EXCEEDED）。验证：`npm test` 通过
- [x] 2.3 全量回归：Python `pytest` 8/8、Node `npm test` 23/23；`openspec validate unify-python-error-format --type change` 通过；`openspec validate --specs --strict` 7/7。验证：全部命令通过

## 3. 版本升级与双语文档

- [x] 3.1 更新 `CHANGELOG.md`：新增 v2.4.1 段落（覆盖 v2.1.1–v2.4.1 五个版本），记录 `/openspec` 路由器、lifecycle actions、presets、`skillsScope` 固化与本次错误格式清偿。验证：版本、日期与 CLI 实际输出一致
- [x] 3.2 新增 `docs/openspec-v2.4.1-workflow-practice.md` 及 `docs-en/` 英文镜像：覆盖五版本要点、路由器实操（本次 change 的发起方式）、lifecycle action 配置与归档触发、错误格式清偿结果与 FastAPI 422 边界说明。验证：中英结构对应，命令可复现
- [x] 3.3 更新 `README.md`、`README-en.md`、`CLAUDE.md`：版本号升至 v2.4.1、工作流入口补 `/openspec` 路由器、核心特性补「错误契约全闭环」、已知分歧移除错误格式条目（改记 FastAPI 422 边界）。验证：全文不再把 `{detail}` 差异列为在册债务

## Workflow follow-up

- 评审通过后运行 `openspec archive unify-python-error-format` 归档（归档前 lifecycle action `validate-before-archive` 应以 suggest 模式触发一次）。
- 归档后运行 `openspec validate --archived` 与 `openspec list --archived`，确认 9 个归档 change 全部通过。
