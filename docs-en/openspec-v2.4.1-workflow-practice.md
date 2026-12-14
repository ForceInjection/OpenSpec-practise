# The Router, Lifecycle Actions, and the Last Debt: OpenSpec v2.4.1 Workflow Practice

After 2.1.0 finished the layout migration, OpenSpec shipped five releases over the following months (v2.1.1 through v2.4.1) with a new theme: from "where skills live" to "how workflows get programmed" — the `/openspec` router takes over invocation, lifecycle actions turn team rituals into configuration, and presets make configuration reusable across projects.

This article records the upgrade and the practice: hands-on use of the router (this change itself was started in natural language), configuring the repository's first lifecycle action and watching it fire at archive, and paying off the last on-record debt — `unify-python-error-format`, which makes `error-handling` the seventh fully implemented capability.

## 1. What Changed Across Five Releases

### 1.1 v2.1.1: Offline Installs and a More Careful Archive

- **Skills ship inside the CLI package** — 2.1.0 installed skills by cloning GitHub, which failed offline or behind strict firewalls; skills now travel with the CLI and are identical everywhere.
- **Archive no longer half-finishes** — when the archive folder already exists, archive stops before touching any main spec; previously it could update main specs halfway and then fail, leaving both sides inconsistent.
- **Validation moves earlier** — delta specs may start with YAML frontmatter; a MODIFIED requirement growing past 500 characters now warns while you are still editing, not only under `--strict` or at archive.

### 1.2 v2.2.0: The `/openspec` Router

- **One entry point for everything** — `/openspec` accepts natural-language requests and picks the right skill (`$openspec` in Codex). Not knowing which of the 12 skills to call is no longer a problem.
- **It answers questions** — ask "where does add-auth stand?" and it checks the project before answering with status and next steps.
- **It chains steps** — "verify add-auth, then archive it" runs both skills in order, pausing wherever approval is needed.
- **`references/` folders** — skills can carry on-demand reference docs; the router is the first user (`answers.md`, `project-config.md`, `where-things-stand.md`).
- All 12 existing skills keep their names — the router is an added entry point, not a replacement.

### 1.3 v2.3.0: Lifecycle Actions

Custom actions at checkpoints around `change.create` / `change.apply` / `change.archive`: define `actions` (title + instructions) and `triggers` (which checkpoint, `auto` to run without asking or `suggest` to ask first) in config.yaml. Actions are agent instructions reusing the agent's existing tools and integrations — not background jobs, not enforced CI checks. `openspec lifecycle actions` lists what is configured.

### 1.4 v2.4.0: Presets and Dedicated Store Checkouts

- **Presets** — schema, context, rules, and lifecycle actions bundled into a preset that lives in a git repo or local folder; `preset add` links it, `preset update` upgrades it, `preset extract` turns your own setup into one. This repository's config.yaml (schema + context + rules) is exactly preset material.
- **Dedicated store checkouts** — `checkout: dedicated` gives parallel agent sessions their own store working copy instead of co-writing one planning set. This repo uses no stores, so not applicable yet.
- `update --dry-run --json` gains an `asks` field so scripts can tell which projects would prompt interactively.

### 1.5 v2.4.1: Protecting Local Edits and Pinning Scope

- **Edited global skills are protected** — `init` / `update` ask before replacing them; scripts must pass `--force` to overwrite.
- **`skillsScope: project` saved into project config** — `init --scope project` pins the choice and it travels with the repo, so teammates' updates no longer ask "switch to global?"
- Project guidance clarifies the split: `context` for shared constraints, `rules` for per-artifact rules, `operations` for apply/archive instructions.

## 2. Upgrade Steps and Migration Notes

```bash
npm install -g @fission-ai/openspec@2.4.1
openspec update --dry-run --json
```

The dry-run JSON carried the `asks` field for the first time (added in v2.4.0); this repository returned `asks: true` — an interactive update would prompt about scope. The change list had 11 items: 6 existing skills updated, the router `openspec/SKILL.md` plus 3 `references/` files added, and a `.claude/skills/openspec` link added:

```json
{ "asks": true, "changes": 11, "failures": [], "notes": [] }
```

After applying with a non-interactive `update --force`, the scope was pinned explicitly (the v2.4.1 recommended path):

```bash
OPEN_SPEC_INTERACTIVE=0 openspec init --scope project --tools claude
# Saved "skillsScope: project". Commit openspec/config.yaml to share this choice with your team.
```

`config.yaml` gained a final `skillsScope: project` line, and the CLI rewrapped two long rule lines (semantics unchanged, validate still passes). Committed, this line keeps cloners' updates from being interrupted by the scope question.

Post-upgrade regressions were all green: strict 7/7, findings clean, archived 8/8, Node 22/22, Python 8/8.

## 3. Configuring the First Lifecycle Action

This repository has a fixed pre-archive ritual: `validate --specs --strict` plus `validate --archived`. Lifecycle actions turn that ritual from "someone remembers to do it" into "the configuration asks for it":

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

`openspec lifecycle actions` confirms registration:

```text
change.archive.before
  1. validate-before-archive (suggest): 归档前校验主 spec 与归档
```

`suggest` rather than `auto`: the action "proposes and waits" at the archive checkpoint, keeping a human in the loop. The action actually fired once during this practice's archive step (see 4.4).

## 4. The Practice Change: unify-python-error-format

### 4.1 Starting a Change Through the Router

This time the natural-language request went to the router instead of calling `openspec-propose` directly:

> 为「统一 Python 实现的错误响应格式」发起新的 change：Python 全部业务端点目前用 FastAPI 的 {detail} 返回错误，error-handling 规范要求统一 {code, message} 结构，Node 端已符合。这是清偿仓库最后一笔在册的 spec-code 差异债务。

The router ran the project check (`openspec list --json` to confirm the root) and dispatched to the propose flow — the entry point changed, everything downstream is identical to 1.x: `new change` → artifacts generated in the dependency order from `status --json`. The key facts in the request (`{detail}` vs `{code, message}`, Node already compliant) became the proposal's Why directly.

### 4.2 Restructuring the Error Channel

The `error-handling` spec requires `{ "code": "ERROR_CODE", "message": "Human readable message" }`. Python's previous state: services raised `ValueError("CODE")` and every endpoint ran its own try/except translating to `HTTPException` — the same mapping logic copied six times. After the restructure:

- **Centralized tables**: one `ERROR_STATUS` (code → status) and one `ERROR_MESSAGES` (code → text) covering 7 codes, each matching Node's catch mapping exactly;
- **A global exception handler**: `app.exception_handler(ValueError)` returns `{code, message}` for codes in the table and re-raises unknown ones (programming errors) toward a 500;
- **Endpoints back to being thin**: all 10 `HTTPException` raises and 6 try/except blocks deleted; `get_product` now raises `PRODUCT_NOT_FOUND`, and the order/payment 404s raise `NOT_FOUND`, all through the same channel.

The centralized message for `NOT_FOUND` is the generic "Not found" — Node uses the same code with different messages (Product/Order not found), with context expressed at the raise site; the Python tests were adjusted to assert "Not found" exactly.

### 4.3 The Cross-Check Found a Missing Node Mapping

Task 2.1 required comparing both implementations' code → status mappings item by item. The comparison caught an unplanned issue: **Node's catch block has no `MAX_QUANTITY_EXCEEDED` branch** — the cart service throws that code, but without an HTTP mapping the response would be a 500, while the `error-handling` spec's scenario requires 400. Python's previous HTTPException channel had always mapped it correctly.

This is what "a plan built on an unverified premise" looks like: the proposal originally said "Node: no changes (already compliant)"; item-by-item checking showed otherwise. The artifacts were revised through the update flow (Impact in the proposal, a new D6 in design, a new task 2.2), and Node gained one mapping line plus an over-limit integration test. The value of SDD is not that "plans never err" but that "verification steps surface errors before archive."

### 4.4 Archive and the Lifecycle Trigger

With every task checked, the archive ran. At the archive checkpoint the lifecycle action fired in suggest mode: `validate --specs --strict` (7/7) and `validate --archived` (8/8) executed first, and the archive proceeded after reporting all green. All 9 archived changes pass.

### 4.5 Results

| Check | Result |
| --- | --- |
| Python `pytest` | 8/8 (6 assertions rewritten) |
| Node `npm test` | **23/23** (1 over-limit integration test added) |
| `openspec validate --specs --strict` | 7/7 |
| Dual-implementation error-code mapping | 7 codes × statuses, all matching |
| Archive | 9/9 (lifecycle action triggered and executed) |

## 5. Takeaways and Open Observations

### 5.1 Three Generations of Invocation

`/opsx:propose` (commands) → `openspec-propose` (skills) → `/openspec <natural language>` (router). Each generation layered rather than replaced: commands are gone but skills remain, direct skill calls still work, and the router is simply less effort. The clearest win is for newcomers — a correct workflow can be started without knowing what each of the 12 skills does.

### 5.2 Rituals Move Into Configuration

A lifecycle action moves "team memory" from brains into config.yaml. `suggest` keeps the confirmation step; if the ritual ever fully matures (say CI enforces an equivalent check), `auto` is the next step. Mind the boundary: actions are agent instructions — running the `openspec archive` CLI directly does not fire them. It is a guardrail for the collaboration flow, not an enforcement gate.

### 5.3 All Seven Capabilities Are Fully Implemented

With `unify-python-error-format` landed, the `error-handling` spec's scenarios hold in both implementations: unified structure, 409/400/404 statuses, and a matching error-code set (with Node's missing mapping fixed along the way). On-record debt is now zero. The only documented boundary: FastAPI's framework-level 422 (request validation failures) still uses the `{detail}` shape — that is input validation, not a business error; the spec does not govern it, and the two implementations never aligned there (Node parses by hand), so it is recorded as a known boundary, not debt.

### 5.4 Open Observations

- **A use for presets**: this repo's schema + rules config is typical preset material; if a second OpenSpec repository appears, `preset extract` then `preset add` beats hand-copying.
- **Node prod route coverage** and **the dev server's fixed `user_dev`**: unchanged from earlier articles.
- **The router's multi-step chaining**: the "verify then archive" chain has not been exercised yet — worth trying if the expanded profile gets enabled.

---

_This article is based on the `unify-python-error-format` practice in the [OpenSpec Practise](https://github.com/ForceInjection/OpenSpec-practise) repository (2026-12-14); full artifacts live under `openspec/changes/archive/2026-12-14-unify-python-error-format/`._
