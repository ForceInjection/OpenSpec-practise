# 路由器、生命周期与最后一笔债务：OpenSpec v2.4.1 工作流实践

2.1.0 完成布局迁移之后，OpenSpec 用五个月连续发了五个版本（v2.1.1 至 v2.4.1），主线从「技能装在哪」转向「工作流如何编程」：`/openspec` 路由器接管调用入口，lifecycle actions 把团队仪式写进配置，presets 让配置跨项目复用。

本文记录这次升级与实践：路由器实操（本次 change 就是用自然语言发起的）、仓库第一个 lifecycle action 的配置与归档触发，以及清偿最后一笔在册债务——`unify-python-error-format`，让 `error-handling` 成为第七个完全落地的能力。

## 一、五个版本的变化要点

### 1.1 v2.1.1：离线安装与更谨慎的 archive

- **技能内置在 CLI 包里** — 2.1.0 的技能安装要 clone GitHub 仓库，离线或严格防火墙下会失败；现在技能随 CLI 分发，装到哪都一致。
- **Archive 不再半途而废** — 归档目录已存在时，archive 先停手再动主 spec；此前可能主 spec 更新了一半才失败，留下两边不一致的烂摊子。
- **校验前移** — delta spec 允许 YAML frontmatter；MODIFIED 需求超 500 字符在编写期就告警，不必等到 `--strict` 或归档时才炸。

### 1.2 v2.2.0：`/openspec` 路由器

- **一个入口接一切** — `/openspec` 接受自然语言请求，自动挑对技能；Codex 下是 `$openspec`。不知道该调 12 个技能里的哪一个不再是问题。
- **能回答问题** — 问「add-auth 到哪一步了」它会查项目再答状态与下一步。
- **能串多步** — 「verify add-auth 然后 archive」会按序执行两段，需要确认处暂停。
- **references/ 目录** — 技能可携带按需展开的参考文档；路由器是第一个使用者（`answers.md`、`project-config.md`、`where-things-stand.md`）。
- 原有 12 个技能全部保持原名可用——路由器是新增入口，不是替换。

### 1.3 v2.3.0：Lifecycle actions

在 `change.create` / `change.apply` / `change.archive` 的前后检查点挂自定义动作：config.yaml 里定义 `actions`（title + instructions）与 `triggers`（挂哪个检查点、`auto` 自动执行还是 `suggest` 询问后执行）。动作是 agent 指令，复用 agent 已有的工具与集成，不是后台任务也不是强制的 CI 检查。`openspec lifecycle actions` 查看配置。

### 1.4 v2.4.0：Presets 与 store 专用 checkout

- **Presets** — 把 schema、context、rules、lifecycle actions 打包成一个可放在 git 仓库或本地目录的预设；`preset add` 链接、`preset update` 升级、`preset extract` 把自己项目的配置抽成预设。本仓库的 config.yaml（schema + context + rules）正是 preset 的典型内容。
- **Store 专用 checkout** — `checkout: dedicated` 让并行 agent 会话各持 store 工作副本，不再共写同一份规划文件。本仓库未用 store，暂不涉及。
- `update --dry-run --json` 新增 `asks` 字段——脚本可据此判断哪个项目会弹交互问题。

### 1.5 v2.4.1：保护本地修改与固化 scope

- **改过的全局技能受保护** — `init` / `update` 替换前询问；脚本场景必须 `--force` 才会覆盖。
- **`skillsScope: project` 写进项目配置** — `init --scope project` 固化选择并随仓库分发，团队成员的 update 不再被问「切全局吗」。
- 项目指引明确分工：`context` 放共享约束、`rules` 放单 artifact 规则、`operations` 放 apply/archive 指令。

## 二、升级操作与迁移实测

```bash
npm install -g @fission-ai/openspec@2.4.1
openspec update --dry-run --json
```

dry-run 的 JSON 输出首次携带 `asks` 字段（v2.4.0 新增），本仓库返回 `asks: true`——交互模式下会询问 scope。变更清单 11 项：6 个既有技能更新、路由器 `openspec/SKILL.md` 与 3 个 `references/` 文件新增、`.claude/skills/openspec` 链接新增：

```json
{ "asks": true, "changes": 11, "failures": [], "notes": [] }
```

非交互 `update --force` 应用后，再显式固化 scope（v2.4.1 的推荐做法）：

```bash
OPEN_SPEC_INTERACTIVE=0 openspec init --scope project --tools claude
# Saved "skillsScope: project". Commit openspec/config.yaml to share this choice with your team.
```

`config.yaml` 末尾多出一行 `skillsScope: project`，CLI 顺带把两条长规则行重新折行（语义不变，validate 照常通过）。这一行随仓库提交后，clone 者的 update 不会再被 scope 问题打断。

升级后回归全绿：strict 7/7、findings 清零、归档 8/8、Node 22/22、Python 8/8。

## 三、配置第一个 lifecycle action

本仓库每次归档前都有固定仪式：`validate --specs --strict` 加 `validate --archived`。v2.3.0 的 lifecycle actions 正好把仪式从「人记得做」变成「配置要求做」：

```yaml
lifecycle:
  actions:
    validate-before-archive:
      title: 归档前校验主 spec 与归档
      instructions: |
        运行 `openspec validate --specs --strict` 与 `openspec validate --archived`。
        若全部通过则报告结果并继续归档；若有任何失败，先列出问题并停止归档，等修复后重试。
        不要跳过或折叠输出中的警告。

  triggers:
    - on: change.archive.before
      action: validate-before-archive
      mode: suggest
```

`openspec lifecycle actions` 确认注册：

```text
change.archive.before
  1. validate-before-archive (suggest): 归档前校验主 spec 与归档
```

选 `suggest` 而非 `auto`：动作在归档检查点「提议并等待确认」，保留人工把关的节奏。这个 action 在本次实践的归档环节实际触发了一次（见 4.4）。

## 四、实践案例：unify-python-error-format

### 4.1 用路由器发起 change

这次没有直接调用 `openspec-propose` 技能，而是把自然语言请求交给路由器：

> 为「统一 Python 实现的错误响应格式」发起新的 change：Python 全部业务端点目前用 FastAPI 的 {detail} 返回错误，error-handling 规范要求统一 {code, message} 结构，Node 端已符合。这是清偿仓库最后一笔在册的 spec-code 差异债务。

路由器做项目检查（`openspec list --json` 确认 root）后分派给 propose 流程——入口变了，下游与 1.x 完全一致：`new change` → 按 `status --json` 的依赖顺序生成 artifacts。请求描述里的关键事实（`{detail}` vs `{code, message}`、Node 已合规）直接成为 proposal 的 Why。

### 4.2 错误通道重构

`error-handling` 规范要求 `{ "code": "ERROR_CODE", "message": "Human readable message" }`。Python 原状：服务层抛 `ValueError("CODE")`，每个端点各自 try/except 翻译成 `HTTPException`——同一映射逻辑复制了 6 份。重构后：

- **集中映射表**：`ERROR_STATUS`（码 → 状态码）与 `ERROR_MESSAGES`（码 → 文案）各一份，7 个错误码与 Node 的 catch 映射逐项一致；
- **全局异常处理器**：`app.exception_handler(ValueError)` 命中映射表返回 `{code, message}`，未命中（编程错误）原样 re-raise 走 500；
- **端点回归薄层**：10 处 `HTTPException` raise 与 6 份 try/except 全部删除，`get_product` 改抛 `PRODUCT_NOT_FOUND`、订单与支付 404 改抛 `NOT_FOUND`，统一走同一通道。

`NOT_FOUND` 的集中文案是通用的「Not found」——Node 同码不同文案（Product/Order not found），上下文由抛出点表达；Python 侧测试断言相应改为精确匹配「Not found」。

### 4.3 跨核对发现 Node 漏映射

任务 2.1 要求把双实现的错误码 → 状态码映射逐项比对。比对结果抓到一个计划外问题：**Node 的 catch 块没有 `MAX_QUANTITY_EXCEEDED` 分支**——cart 服务会抛这个码，HTTP 层未命中映射会返回 500，而 `error-handling` 规范的场景明确要求 400。Python 侧此前的 HTTPException 通道倒是一直映射正确。

这正是「计划基于未核实前提」的实例：proposal 原本写「Node 无变更（已合规）」，逐项核对才发现不合规。按 update 流程修订 artifacts（proposal 的 Impact、design 新增 D6、tasks 插入 2.2），Node 补一行映射 + 一条加购超限集成测试。SDD 的价值不在「计划不会错」，在「核对步骤会把错暴露在归档之前」。

### 4.4 归档与 lifecycle 触发

任务全勾后归档。归档检查点上 lifecycle action 以 suggest 模式触发：先执行 `validate --specs --strict`（7/7）与 `validate --archived`（8/8），报告全绿后继续归档。归档后 9 个 change 全部通过。

### 4.5 验证结果

| 检查项 | 结果 |
| --- | --- |
| Python `pytest` | 8/8（6 处断言改写） |
| Node `npm test` | **23/23**（补 1 条超限集成测试） |
| `openspec validate --specs --strict` | 7/7 |
| 双实现错误码映射比对 | 7 码 × 状态码逐项一致 |
| 归档 | 9/9（lifecycle action 触发并执行） |

## 五、总结与遗留观察

### 5.1 调用入口的三次演进

`/opsx:propose`（命令）→ `openspec-propose`（技能）→ `/openspec <自然语言>`（路由器）。每一次都不是替换而是叠加：命令文件没了但技能还在，技能直接调用也行但路由器更省心。对新手的价值最直接——不需要知道「12 个技能各管什么」就能正确发起工作流。

### 5.2 仪式进配置

lifecycle action 的本质是把「团队记忆」从人脑搬进 config.yaml。选择 `suggest` 模式保留了确认环节；如果某天 ritual 完全成熟（比如 CI 已有等价强制），再考虑 `auto`。注意它的边界：动作是 agent 指令，直接跑 `openspec archive` CLI 不触发——它是协作流的护栏，不是强制闸门。

### 5.3 七个能力全部闭环

`unify-python-error-format` 落地后，`error-handling` 规范的场景在双实现全部成立：统一结构、409/400/404 状态码、错误码集合一致（Node 侧还顺带修了漏映射）。在册债务清零。唯一记录性边界：FastAPI 框架级 422（请求体校验失败）仍是 `{detail}` 形状——那是输入校验不是业务错误，规范不管辖，双实现（Node 手工解析）本来就不对齐，作为已知边界记录而非债务。

### 5.4 遗留观察

- **Presets 的用武之地**：本仓库 config.yaml 的 schema + rules 就是典型 preset 内容；若未来起第二个 OpenSpec 仓库，用 `preset extract` 把这套配置抽成预设再 `preset add`，比手工复制可靠。
- **Node prod 路由覆盖不足**、**dev 固定 `user_dev`**：延续既有观察，未变。
- **路由器的多步串联**：「verify 然后 archive」的串步能力还没实测过，若启用 expanded profile 值得一试。

---

_本文基于 [OpenSpec Practise](https://github.com/ForceInjection/OpenSpec-practise) 仓库的 `unify-python-error-format` 实践（2026-12-14），完整产物见 `openspec/changes/archive/2026-12-14-unify-python-error-format/`。_
