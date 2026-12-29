# Changelog

本项目跟随 OpenSpec（[Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec)）版本演进的实践记录。

## v2.5.0 (2026-12-29)

OpenSpec v2.4.2 与 v2.5.0 的主题是**技能瘦身**：把长指令移入 v2.2.0 引入的 `references/` 按需加载机制，技能本体减半、上下文占用大降：

- **v2.4.2** — Explore 技能从 3300 词减至约 1400 词；创建 change、未初始化项目处理等步骤移入参考文件
- **v2.5.0** — 其余六个技能全部瘦身（Apply 1900→850 词，Propose/Archive/Update/Sync/Verify 减半左右，Bulk archive −40%）；Apply 改为**结束时一次性向 CLI 确认任务勾选**（不再逐任务确认，长 change 更省上下文）；Propose 在歧义会实质影响计划时先问再创建、起草前先读现有 specs；Explore 恢复 2.4.2 丢失的护栏（change 名冲突即停、不假设自定义 schema 的 spec 路径、写规划文件时应用 preset 的 context/rules）
- **唯一 CLI 接口变化（minor）** — `instructions apply --json` 新增 `trackingFiles` 字段；解析式 `tasks` 列表标记废弃，**下个大版本移除**（脚本需迁移到 `trackingFiles` + `progress`）
- 若干 patch：config.yaml 设置项写入位置修正、安装器 404 回退、预设边界修复

本仓库跟进：

- CLI 升级至 2.5.0；`update --dry-run --json` 预览 22 个文件（7 个 SKILL.md 更新 + 19 个 references 文件新增），`asks: false`；非交互 `--force` 应用后每技能带 2–4 个参考文件
- 实测瘦身效果：propose 1258 词、apply 824 词、update 766 词（此前 propose 约 1900+ 词）
- 升级后回归全绿：strict 7/7、findings 清零、归档 9/9、Node 23/23、Python 8/8；`config.yaml` 未变

无独立实践 change：本轮为内部重构，无新行为特性；`tasks` 字段废弃是下次大版本升级时需要核对的迁移点。

## v2.4.1 (2026-12-12)

OpenSpec 2.1.0 之后连续五个版本，主线从「布局迁移」转向「工作流的可编程性」：

- **v2.1.1** — 技能改由 CLI 包内置安装（不再依赖 Git/网络，离线可装）；archive 更谨慎（归档目录已存在时先停手，不再出现「主 spec 改了一半才失败」）；`--strict` 允许 delta 带 frontmatter、MODIFIED 超 500 字符在编写期告警
- **v2.2.0** — **`/openspec` 技能路由器**：一个入口接自然语言，自动挑选技能、回答项目状态、按序串联多步请求；技能可携带 `references/` 子目录（按需展开的细节文档）
- **v2.3.0** — **Lifecycle actions**：在 create/apply/archive 的前后检查点挂自定义动作（config.yaml 定义，`auto` 自动执行 / `suggest` 询问后执行），动作是 agent 指令而非后台任务；`openspec lifecycle actions` 查看已配置动作
- **v2.4.0** — **Presets**（schema + context + rules + actions 打包成可跨项目共享的预设，`preset add/update/extract`）；**store 专用 checkout**（并行 agent 会话各自持有 store 工作副本）；`update --dry-run --json` 新增 `asks` 字段提示是否会交互询问
- **v2.4.1** — 全局技能的本地修改受保护（替换前询问，脚本需 `--force`）；`init --scope project` 把 `skillsScope: project` 写入项目配置并随仓库分发

本仓库跟进：

- CLI 升级至 2.4.1；`update --dry-run --json` 预览 11 个文件（6 技能更新 + 路由器 `openspec/SKILL.md` + 3 个 `references/` 文件 + 1 个 `.claude` 链接），实测 `asks: true` 字段
- 非交互 `update --force` 应用；`openspec init --scope project` 固化 `skillsScope: project` 到 `config.yaml`（CLI 顺带重排了长规则行折行，语义不变）
- 配置首个 lifecycle action：`validate-before-archive`（`change.archive.before` 触发，`suggest` 模式），把「归档前跑 strict + 归档校验」的固定仪式写进配置
- 升级后回归：strict 7/7、findings 清零、归档 8/8、Node 22/22、Python 8/8 全绿

### 完整工作流实践：unify-python-error-format

用 `/openspec` 路由器以自然语言发起（2.2.0 实操），清偿最后一笔在册债务：

1. **Propose** — Python 业务错误从 FastAPI `{detail}` 改为规范的 `{code, message}`：全局 `ValueError` 异常处理器 + 集中错误码表，删除 10 处 `HTTPException` 与 6 份重复 try/except；`skip_specs: true`（error-handling 契约已存在）
2. **Apply** — 测试 6 处 `detail` 断言改写为 `code` 精确匹配 + `message` 子串；**跨核对发现 Node catch 表漏了 `MAX_QUANTITY_EXCEEDED`**（触发会走 500，规范要求 400）——按 update 流程修订范围，Node 补一行映射 + 一条集成测试
3. **Validate** — 双实现状态码映射逐项比对一致；**Node 23/23、Python 8/8 全绿**；strict 7/7
4. **Archive** — 归档前 lifecycle action 以 suggest 模式触发，执行 strict + 归档校验后完成归档；9 个归档 change 全部通过

至此 `error-handling` 成为第七个完全落地的能力，双实现契约完全对齐；仅剩 FastAPI 框架级 422（输入校验）不属业务错误通道的记录性边界。详细复盘见 [v2.4.1 工作流实践文档](docs/openspec-v2.4.1-workflow-practice.md)。

## v2.1.0 (2026-11-17)

OpenSpec 进入 2.x：v1.16.1 与 v1.17.0 过渡，**v2.0.0 是首个 BREAKING 大版本**，v2.1.0 补全局技能。工作流本身（Explore → Propose → Apply → Archive）没有变化，变的是技能的安装位置与调用方式。

- **v1.16.1** — delta 校验收紧：需求放在未识别的 delta 段落（如 `## DEPRECATED`）时 `validate` 失败、`archive` 拒绝，不再静默丢弃；闭合 `##` 标题与 telemetry 关闭下的版本检查修复
- **v1.17.0** — `openspec update` 可从 0.12 以来的任意版本一次升到位；预告 `/opsx:*` 命令文件将在 2.0 移除，提供 `openspec config set delivery skills` 提前切换
- **v2.0.0（BREAKING）** — 技能统一安装到 `.agents/skills/`，Claude Code 等不读该目录的工具得到**符号链接**；**`/opsx:*` 斜杠命令移除**（`/opsx:propose` → 技能 `openspec-propose`）；`openspec update` 清理旧版生成的命令文件与重复技能（改过的文件保留并列表）；Amazon Q 支持移除
- **v2.1.0** — 技能可安装到全局（Vercel `skills` 安装器，需 Git + GitHub 访问）；`openspec update` 在交互模式下询问技能「留在项目内 / 切全局」，**CI 或 agent 环境（`OPEN_SPEC_INTERACTIVE=0`）不询问、就地刷新**；npm 安装 Node 门槛升至 **≥ 22.20.0**

本仓库跟进：

- CLI 升级至 2.1.0；`openspec update --dry-run` 预览 25 个文件变更后 `--force` 应用
- 布局迁移实测：`.claude/commands/opsx/`（6 个命令文件）被移除；`.agents/skills/openspec-*/SKILL.md` 成为唯一真身；`.claude/skills/openspec-*` 变为相对符号链接——非交互模式未询问 scope，技能留在项目内，`config.yaml` 未变
- 升级后回归：`validate --specs --strict` 7/7、findings 清零、归档 7/7、Node 18/18、Python 7/7 全绿
- Node v26 ≥ 22.20，npm 安装不受影响；独立二进制无 Node 要求

### 完整工作流实践：payment-implementation

用 2.x 技能工作流（无 `/opsx` 命令）补齐 7 个能力中最后一个「spec 完整、代码为零」的缺口：

1. **Propose**（技能 `openspec-propose`）— `payment` 已有 2 个需求、4 个场景的完整契约，声明 `skip_specs: true` 做纯实现对齐；5 个设计决策（方法放 `OrderService`、重复支付按幂等成功、状态机集中在服务层等）
2. **Apply** — Node `OrderService.payOrder` + `POST /api/payments/:orderId` 路由 + `NOT_FOUND` → 404 映射；Python `pay_order` + `POST /api/payments/{id}`；双实现各补支付 E2E（成功 → PAID、重复支付幂等 200、404）
3. **Validate** — 对照 spec 4 场景逐条核对；change 校验通过；`--strict` 7/7；**Node 22/22、Python 8/8 全绿**
4. **Archive** — 归档至 `changes/archive/2026-11-18-payment-implementation/`，8 个归档 change 全部通过

至此 7 个能力的 spec-code 缺口全部闭合，仅剩错误响应格式差异一项已知债务。详细复盘见 [v2.1.0 工作流实践文档](docs/openspec-v2.1.0-workflow-practice.md)。

## v1.16.0 (2026-10-30)

OpenSpec v1.15.0 与 v1.16.0 相继发布。v1.15.0 主打**安装与升级体验**，v1.16.0 带来一个 BREAKING 变更和新的 spec 校验：

- **v1.15.0 独立安装与 dry-run** — 无需 Node.js 的一键安装（macOS/Linux/Windows 二进制，含 SHA256SUMS）；`openspec update --dry-run` 先预览将增删改哪些文件再动手；`--json` 命令提速；`/opsx:verify` 按精确名称匹配 REMOVED 需求
- **v1.16.0 BREAKING: npm 安装要求 Node ≥ 22.12.0** — Node 20 已于 2026-04-30 EOL；独立二进制不受影响
- **v1.16.0 Scenario 步骤检查** — 场景缺 WHEN/GIVEN 或 THEN 步骤时告警（主 spec 与 change delta 都检查），`--strict` 下失败；检查器识别的是列表格式 `- **WHEN** ...`
- **v1.16.0 其他** — `openspec.dev` 安装入口；`config.yaml` 无效时 `validate` 退出码 1（此前静默通过并忽略全部规则）；store 建议提示；行内代码围栏与无空格标题的解析修复

本仓库跟进：

- CLI 升级至 1.16.0；首次使用 `openspec update --dry-run --json` 预览（6 个 skill 文件、0 失败），再 `--force` 刷新——本次仅 `generatedBy` 版本行变化，commands 无变化
- **步骤检查暴露历史格式欠账**：`product-query` 用列表格式通过，其余 6 个主 spec 自 v1-MVP 起的裸关键字格式（`When 发送 POST ...`）不被识别，`--strict` 下 6/7 失败
- 兼容性检查：本机 Node 26 ≥ 22.12，BREAKING 不影响；示例代码的 "Node v20+" 门槛与 CLI 门槛无关
- 意外实测了 v1.16 新守护：一次错误的 `config.yaml` 编辑（规则文本含 `: ` 序列）令 `validate` 立即退出报错，而非静默忽略规则

### 完整工作流实践：scenario-step-format-migration

首次为**纯 spec 格式迁移**使用 `skip_specs: true`：

1. **Explore/Propose** — 对比通过与失败的 spec 定位格式差异；决定直接迁移主 spec 而非写约 20 个 MODIFIED delta（纯格式差异会淹没 diff），change 声明 `skip_specs: true`
2. **Apply** — 迁移脚本将 6 个主 spec、48 个场景、195 个步骤行转换为 `- **GIVEN**/**WHEN**/**THEN**/**AND**` 列表格式；脚本内置场景数/步骤数前后一致性断言；`git diff` 复核确认只有步骤行变化、场景名与内容零改动；`config.yaml` 的 specs 规则同步明确列表格式
3. **Validate** — `validate --specs --strict` 从 1/7 恢复 7/7；findings 清零；`validate --archived` 6/6（归档 delta 不受此检查影响，保持教学原样）
4. **回归** — Node 18/18、Python 7/7 全绿
5. **Archive** — 归档至 `changes/archive/2026-11-02-scenario-step-format-migration/`

详细复盘见 [v1.16.0 工作流实践文档](docs/openspec-v1.16.0-workflow-practice.md)。

## v1.14.3 (2026-10-17)

OpenSpec v1.13.1 至 v1.14.3 连续六个版本，均无 breaking change，主题从「消灭静默失败」转向**收紧安全与校验边界**：

- **v1.13.1 安全加固** — 配置值不能再向 agent 指令注入内容；构造文件不能卡死 update/archive；仓库 `.npmrc` 不能重定向更新检查；skills/commands 按 profile 生成；`status` 输出 `Next:` 命令建议
- **v1.13.2 verify 与 Windows** — `/opsx:verify` 不再把跳过的检查算作通过；Windows archive 不再残留锁文件；重写 CRLF 文件保持行尾；每个任务组自带测试与文档更新
- **v1.14.0 工具与归档浏览** — 新增 Amp、Warp 等 10 种工具集成；`openspec list --archived/--all`；`openspec view` 显示工作流状态；`openspec version --check`；未知 `.openspec.yaml` 键告警
- **v1.14.1 启动与写入** — 命令按需加载（`--version` 24 vs 485 modules）；agent 逐文件写 spec；需求超过 500 字符在 `--strict` 下失败；apply 完成后先 review 再 archive
- **v1.14.2 扩展元数据** — `.openspec.yaml` 支持 `x-` 前缀扩展键；archive 丢弃 delta 文本时告警；支持符号链接的 `openspec/`、`changes/`、`specs/`
- **v1.14.3 链接与边界** — `spec.md` 可指向项目内其他文件；propose/ff/continue/explore 的 glob 路径不得越出 change 目录；移除 `braces` 依赖；修复 CI 中 `validate --all` 挂起

本仓库跟进：

- CLI 升级至 1.14.3，`openspec update --force` 刷新 12 个命令/技能文件（6 commands + 6 skills，+353/−97）
- 默认仍是 `core` profile 的 6 个命令；`new`、`continue`、`ff`、`bulk-archive`、`verify`、`onboard` 为可选工作流，需 `openspec config profile` 后 `openspec update`
- 升级后回归：7 个主 spec、5 个归档 change、Node 18/18、Python 6/6 全部通过；本次实践后 Python 7/7
- 兼容性检查：现有需求均短于 500 字符；归档 `.openspec.yaml` 仅含 `schema`/`created`（均为已识别键），`--strict` 不受影响

### 完整工作流实践：python-order-get-by-id

首次使用 `skip_specs: true` 完成一次**纯实现对齐**：

1. **Explore** — `openspec list --specs` 盘点 7 个能力；确认 `order-management` 的「订单查询」需求已定义 200/404 两条场景，但 Python 端从未实现 `GET /api/orders/{id}`
2. **Propose** — 先跑 `openspec context --json`；在 `.openspec.yaml` 声明 `skip_specs: true`，理由是行为契约已存在，不应为通过校验虚构需求；proposal/design/tasks 照常生成
3. **Apply** — Python 新增 `OrderService.get_order`、`GET /api/orders/{id}` 路由与 `test_order_get_by_id`；404 沿用 FastAPI `detail` 通道；Node 端不改动
4. **Validate** — `openspec validate python-order-get-by-id --type change` 通过并输出 skip_specs 说明；`openspec validate --specs --report findings` 7/7 无 findings；Node 18/18、Python 7/7
5. **Archive** — `openspec archive python-order-get-by-id` 归档（无 delta 合并），归档后 `openspec validate --archived` 6/6

详细复盘见 [v1.14.3 工作流实践文档](docs/openspec-v1.14.3-workflow-practice.md)。

## v1.13.0 (2026-09-09)

OpenSpec v1.13.0 是 delta 解析器与 archive 的健壮性迭代，主题是**消灭静默失败**：

- **archive 不再改写 fenced 代码块** — 空行整理变为 fence-aware，YAML/Python 示例跨归档保持原样
- **`*`/`+` 列表符的 REMOVED/RENAMED 生效** — 此前只有 `-` 被识别：validate 通过、archive 报成功、需求却未变
- **重复 delta 段落全部生效** — 此前两个 `## ADDED Requirements` 只应用一份就归档
- **apply 对无 delta specs 的 change 发出警告** — 提示写 specs 或 `skip_specs: true`
- **explore 列出 spec 清单** — 新增 `openspec list --specs` 指导（`openspec list` 只显示 in-flight changes）
- **propose 先加载项目上下文** — `openspec context --json` 确认 root 后才规划；无 root 时停下询问
- **update 修复损坏的 command 文件** — 此前只比对 skill 文件

本仓库跟进：

- CLI 升级至 1.13.0，`openspec update --force` 刷新 8 个命令/技能文件（110 行新增）
- explore 模板新增「Planning a Change」发现式提问与 spec 清单盘点；propose 模板新增 context 加载步骤
- 实践 `order-list-query` 完整工作流，详见下方

### 完整工作流实践：order-list-query

用 v1.13.0 工作流（Explore → Propose → Apply → Archive）新增「订单列表查询」，重点验证了新模板与 findings 报告：

1. **Explore（新模板）** — 按 `openspec list --specs` 盘点 7 个能力，对照双实现路由表选定订单列表缺口；发现 Python `Order` 模型缺 `user_id` 字段的双实现差异
2. **Propose（新流程）** — `openspec context --json` 先行；ADDED「订单列表查询」3 场景；design 记录 5 决策（服务层过滤、缺参显式 400、Python 模型补 `user_id` 对齐双实现 JSON 等）
3. **Apply** — 双实现各约 20 行；Node 集成测试再次踩中 dev 固定 `user_dev` 的坑（PR #11 同款），改为相对断言，多用户隔离由 Python 侧覆盖；Node 18/18、Python 6/6
4. **findings 报告（v1.12 新特性）** — 首跑抓到 3 个真实问题：cart/payment Purpose 过短、product-query Purpose 仍是归档占位符，逐一修复后清零
5. **Archive** — 合并 +1 added，归档至 `changes/archive/2026-09-10-order-list-query/`

实践产物：主 spec `order-management` 更新为 4 个 Requirement。详细复盘见 [v1.13.0 工作流实践文档](docs/openspec-v1.13.0-workflow-practice.md)。

## v1.12.0 (2026-09-03)

OpenSpec v1.12.0 是校验报告与规划质量的迭代，核心变化：

- **`validate --report findings`** — 只输出 errors/warnings/info 的聚焦报告，保留 totals 与 exit code（适合 CI）
- **Code-grounded planning** — propose/explore 先检查代码、测试、文档再写 artifacts
- **SourceCraft 工具支持**、init 目录 Git 跟踪修复、一致的 IDE 重启提示
- **修复** — Node 20 兼容（chalk）、npm Git 安装无需 pnpm、`fast-uri` 安全补丁

本仓库跟进：

- v1.12.0 未单独停留，与 v1.13.0 一并跟进（两者均无 breaking change），CLI 一次性升级至 1.13.0
- findings 报告在 v1.13.0 实践 `order-list-query` 中首次使用即发现 3 个真实问题

## v1.11.0 (2026-08-26)

OpenSpec v1.11.0 是一个评审体验升级的迭代，核心变化：

- **`openspec show <change> --diff`** — 查看 change 的精确差异：ADDED 显示全文本，MODIFIED 只显示真正变化的行（colorized unified diff），REMOVED/RENAMED 给出迁移信息，支持 `--json --diff` 供流水线使用
- **`openspec status --all`** — 一条命令查看所有 active changes，JSON 输出稳定排序、单 change 失败不中断扫描
- **explore 写入前确认** — 首个写操作前必须点名 artifacts 并单独征求明确同意，回答澄清问题不再视为同意写入
- **archive 内建 spec 合并** — CLI 不再有独立 `sync` 命令，`openspec archive` 一条命令完成合并 delta + 更新主 spec + 归档，并打印合并统计
- **validate 捕获未写的 Purpose 占位符**（默认 warning，`--strict` 失败）
- **explore 图表纯 ASCII 化**、Fish 补全修正等

本仓库跟进：

- CLI 升级至 1.11.0，通过 `openspec update --force` 刷新全部技能和命令文件
- 7 个文件更新（85 行新增），explore 模板新增写入前确认规则与纯 ASCII 图表约束
- 实践 `cart-query-and-remove` 完整工作流，详见下方

### 完整工作流实践：cart-query-and-remove

用 v1.11.0 工作流（Explore → Propose → Apply → **Archive 内建 sync**）补齐购物车闭环「查询 + 移除」，重点验证了 `show --diff` 新特性：

1. **Explore** — 盘点 spec-code 差距，发现「移除商品」spec 有声明无代码、「查询购物车」代码已有而 spec/HTTP 均缺（双向倒挂）
2. **Propose** — 生成 4 artifacts：ADDED「购物车查询」+ MODIFIED「购物车商品移除」（补不存在商品/多条目隔离场景）；tasks 按 v1.10.0 模板逐条写明验证标准
3. **validate 陷阱** — MODIFIED 中改场景名被拒（场景级无 RENAMED 机制），恢复原名后通过
4. **评审** — `show --diff` 演示两种渲染：ADDED 全文本、MODIFIED 仅显示真正变化的行
5. **Apply** — 双实现新增 `removeItem`/`remove_item` 与 GET/DELETE 路由，Node 14/14、Python 5/5 全绿
6. **Archive** — `openspec archive` 一条命令完成合并（+1 added / ~1 modified）+ 归档，主 spec 保真合并（未提及需求原样保留）

实践产物：`openspec/changes/archive/2026-09-02-cart-query-and-remove/`，主 spec `cart-management` 更新为 4 个 Requirement。详细复盘见 [v1.11.0 工作流实践文档](docs/openspec-v1.11.0-workflow-practice.md)。

## v1.10.0 (2026-08-19)

OpenSpec v1.10.0 是一个小迭代，核心变化：

- **tasks 模板要求验证标准** — 生成的任务必须写明"如何知道完成"（测试/命令/可观察结果），"Implement the thing" 不再合格
- **`openspec init --language`** — 非英语 artifacts 语言声明（SHALL/MUST 保持英文即可校验）
- **Zed Agent 工具支持**、安装脚本清理（不再有 npm allow-scripts 警告）
- **一批修复** — stores specs 指令路径、custom profile 只选 archive 不选 sync 的死角、feedback 标题、telemetry 输出到 stderr 等

本仓库跟进：

- v1.10.0 未单独停留，与 v1.11.0 一并跟进（两者均无 breaking change），CLI 一次性升级至 1.11.0
- v1.10.0 的模板变更（tasks 验证标准）在 v1.11.0 实践 `cart-query-and-remove` 中生效

## v1.9.0 (2026-08-13)

OpenSpec v1.9.0 是一个修复为主的迭代（25 commits），核心变化：

- **`validate --archived`** — 检查归档变更的任务完整性，可作为 CI 钩子
- **Command Code 工具支持** — 新增 `--tools command-code`
- **根解析更严格** — `list`/`validate` 在 OpenSpec 根外运行时明确报错
- **归档保真修复** — sync 时保留 `## Requirements` 周围的空行、EOF 统一为单个换行
- **schema fork 保真** — 保留注释、块标量风格和键顺序

本仓库跟进：

- CLI 升级至 1.9.0，通过 `openspec update --force` 刷新全部技能和命令文件
- 12 个文件更新（256 行新增），模板新增规划边界（planning boundary）声明、能力路径保留、store 标志粘性等改进

## v1.8.0 (2026-08-05)

OpenSpec v1.8.0 是一个中型迭代（34 PRs），核心变化：

- **非英语 spec 验证修复** — SHALL/MUST 在普通模式下改为指导性，中文需求可通过验证（strict 模式仍强制）——**直接影响我们的中文 spec 实践**
- **新工具支持** — 通用 agents 目录、MiniMax Code、Atlassian Rovo Dev CLI、GitHub Copilot 云代理（opt-in）
- **archive 退休能力** — `retire_capabilities: true` 可清理空能力 spec
- **嵌套子任务计数** — tasks.md 的嵌套 checkbox 计入进度
- **validate 提前捕获 scenario 丢失** — MODIFIED 需求会删除 scenario 时在编写期报错
- **遥测配置** — `telemetry.enabled: false` 可关闭

本仓库跟进：

- CLI 升级至 1.8.0（v1.7.0 直接跳级，无 breaking change）

## v1.7.0 (2026-07-28)

OpenSpec v1.7.0 是一个中型迭代（91 commits），核心变化：

- **新增 `/opsx:update` 技能** — 修订既有 change 的规划文档，保持 proposal/specs/design/tasks 之间的一致性，不修改代码
- **模板全面更新** — 移除 Claude 专属工具指令（AskUserQuestion/TodoWrite 改为通用描述），`view` 命令加入 store 支持，spec 描述强调 delta 语义
- **新工具支持** — ZCode、CodeArts Agent、Hermes Agent
- **Skills 发布** — workflow skills 发布至 skills.sh 平台
- **默认 Store** — 每个仓库可设置一个默认 store，简化跨仓库工作流
- **CLI 自动升级提示** — `openspec update` 检测到 CLI 版本过旧时主动提示升级
- **Windsurf 更名** — adapter 跟随更名为 Devin Desktop

本仓库跟进：

- 切换到 core profile（启用官方推荐完整工作流，含 update）
- 通过 `openspec update --force` 刷新全部技能和命令文件
- 新增 `/opsx:update` 命令与 `openspec-update-change` 技能
- 10 个文件更新（479 行新增）+ 2 个新文件

### 完整工作流实践：add-product-search

用 v1.7.0 的完整工作流（Explore → Propose → **Update** → Apply → Sync → Archive）新增「商品搜索与价格排序」功能，重点验证了 `/opsx:update` 新特性：

1. **Explore** — 分析候选需求，选定「按名称搜索」作为最小可验证变更
2. **Propose** — 生成 proposal/specs/design/tasks，声明 Modified Capability（catalog-management）
3. **Update（v1.7.0 新特性）** — 实施前新增「价格排序」需求，4 个 artifacts 一致性修订：
   - 判断排序是 ADDED（新关注点）而非 MODIFIED，避免 archive 时丢失细节
   - specs 新增 4 个 Scenario（升序/降序/组合/无效值）
4. **Apply** — 双实现（Node.js + Python）各改服务层与 HTTP 层，8/8 任务完成，测试全绿（10 + 4 pass）
5. **Sync** — 智能合并到主 spec：MODIFIED 保留未提及内容，ADDED 新增 Requirement
6. **Archive** — 一致性验证后归档至 `changes/archive/2026-07-28-add-product-search/`

实践产物：`openspec/specs/catalog-management/spec.md` 更新为 4 个 Requirement、11 个 Scenario。详细复盘见 [v1.7.0 工作流实践文档](docs/openspec-v1.7.0-workflow-practice.md)。

## v1.6.0 (2026-07-10)

OpenSpec v1.6.0 是一个小型迭代，核心变化：

- **CLI 自动授权** (`allowed-tools: Bash(openspec:*)`) — 所有生成的命令和技能文件新增此声明，AI 执行 `openspec` 命令时不再弹出权限确认，大幅减少操作打断
- **新增 `/opsx:update` 技能** — 支持在 apply 过程中更新规划文档
- **AI 工具扩展** — 新增 Oh My Pi (OMP) 和 Trae 两个 adapter
- **路径解析统一** — `validate`、`view`、`archive` 收敛到统一的 canonical resolution
- **修复** — 空 store 注册失败、archive 校验失败时的退出码错误

本仓库跟进：

- 通过 `openspec update --force` 刷新所有 `.claude/` 技能和命令文件
- 10 个文件更新，15 行新增

## v1.5.0 (2026-06-28)

OpenSpec v1.5.0 是三个版本积累的重大更新。详见 [升级解读文章](docs/openspec-v1.5.0-upgrade.md)。

三大变革：

- **Schema 驱动** — 指令从硬编码 TypeScript 源码抽离为 `schema.yaml`，AI 通过 `openspec instructions --json` 动态获取上下文
- **Stores (Beta)** — 规划成为独立的 Git 仓库，跨仓库统一管理
- **Explore First** — `/opsx:explore` 提升为推荐工作流入口

本仓库跟进：

- AI 工具从 `.qoder/` 迁移至 `.claude/`
- `examples/openspec/` 统一至根级 `openspec/`
- v1-mvp 归档至 `changes/archive/2025-01-27-v1-mvp/`
- 实践 `add-product-get-by-id` 完整 SDD 工作流（Explore→Propose→Apply→Sync→Archive）
- 全量文档升级，中英文对齐

## v1.3.1 (2026-05-07)

初始版本。基于 OpenSpec v1.3.1 的 SDD 实践，包含：

- 电商 MVP 示例（Node.js + Python 双实现）
- OpenSpec 使用手册、实战指南、AI 工作流分析三份文档
- `.qoder/` AI 工具配置
