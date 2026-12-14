# OpenSpec Practise

🌐 English Version | 🇨🇳 [中文版](./README.md)

This project originated from in-depth discussions on AI programming within the "AI Force Injection" community. In response to the community's vision of "leveraging OpenSpec for Spec-Driven Development," this project demonstrates the practical application of the OpenSpec specification in AI-assisted programming through a complete hands-on example.

As a learning and practice repository for OpenSpec, this project provides systematic documentation analysis, detailed user manuals, and multi-language examples, aimed at helping developers deeply understand and efficiently apply the specification.

---

**Star History**:

## ![Star History Chart](https://star-history.dera.page/svg?repos=ForceInjection/OpenSpec-practise&type=date&legend=top-left)

---

## Project Structure

This project consists of five core modules:

### 1. AI Tool Configuration

AI collaboration commands and skills generated via `openspec init --tools claude`, located in `.claude/`.

- **`.agents/skills/`**: Since OpenSpec 2.x, the single home of the skills (six workflow skills plus the `openspec` router with its `references/` docs).
- **`.claude/skills/`**: Symlinks into `.agents/skills/` for Claude Code. Invocation: the `/openspec` router with natural language (since 2.2.0), or calling skills by name.

### 2. Documentation

Contains theoretical analysis and practical guides for OpenSpec, helping to understand the ideas and workflows behind the specification.

- **[OpenSpec User Manual](docs-en/openspec-user-manual.md)**: The complete user manual for OpenSpec, covering installation, initialization, documentation standards, validation, best practices, and more.

  > "OpenSpec is a **Spec-Driven Development (SDD) framework** designed specifically for AI programming assistants. It ensures that humans and AI reach a shared understanding of requirements by defining specifications before writing code." — _OpenSpec User Manual_

  Companion slides: [Legacy PPT](docs/openspec-user-manual-v1.pptx) · [Current PPT](docs/openspec-user-manual-v2.pptx)

- **[OpenSpec Practical Guide](docs-en/openspec-practical-guide.md)**: A concrete implementation guide for putting OpenSpec into practice.

  > "OpenSpec is not just a documentation format — it is an engineering practice of **Spec-Driven Development**. It advocates 'specification as the source of truth,' ensuring that code and tests always remain consistent with the design." — _OpenSpec Practical Guide_

- **[OpenSpec Practical Guide: A Deep Retrospective on AI-Assisted Software Engineering End-to-End](docs-en/openspec-ai-workflow-analysis.md)**: An in-depth analysis of the role and value of OpenSpec in AI programming workflows.
  > "The traditional development model is **Requirements -> Human -> Code**, while the new paradigm is evolving into **Intent -> Spec (OpenSpec) -> AI -> Code & Verification**." — _OpenSpec AI Workflow Analysis_

---

### 3. Example Code

A minimal multi-language implementation (MVP) based on an e-commerce scenario, demonstrating how the OpenSpec specification drives code delivery.

- **`ecommerce-mini` (Node.js)**
  - `src/domain`: Core business logic, a clean domain layer.
  - `src/http`: API interface implementation.
  - `src/services`: Business service layer.
  - `src/repo`: In-memory data storage.
  - `src/persist`: File-based persistent storage.
  - `__tests__`: Accompanying test cases (unit tests, integration tests, performance tests).

- **`ecommerce-mini-python` (Python)**
  - `src/domain`: Domain models defined with Pydantic.
  - `src/services`: Business service layer.
  - `src/api`: API service implemented with FastAPI.
  - `src/repo`: In-memory data storage.
  - `tests`: Pytest test suite.

### 4. OpenSpec Specifications

Complete specification files demonstrating the SDD workflow, unified under `openspec/`.

- **`openspec/config.yaml`**: Project context configuration (tech stack, conventions, store/references support), automatically injected into each AI planning request.
- **`openspec/specs/`**: Archived master specifications (cart-management, catalog-management, order-management, payment, domain-model, error-handling).
- **`openspec/changes/archive/2025-01-27-v1-mvp/`**: Complete change specifications for the MVP version (archived).
  - `proposal.md`: Change proposal (Why / What Changes / Capabilities).
  - `design.md`: System architecture design.
  - `tasks.md`: Implementation task checklist.
  - `specs/domain-model/spec.md`: Core domain model specification.
  - `specs/catalog-management/spec.md`: Product catalog management specification.
  - `specs/cart-management/spec.md`: Shopping cart management specification.
  - `specs/order-management/spec.md`: Order management specification.
  - `specs/payment/spec.md`: Payment specification.
  - `specs/error-handling/spec.md`: Error handling specification.

### 5. Test Data

Test data files used by the example projects.

- **`examples/ecommerce-mini/data/`**: Test data for the Node.js version.
  - `products.json`: Product data.
  - `carts.json`: Cart data.
  - `orders.json`: Order data.

---

## Core Features

This project is based on **OpenSpec v2.4.1** and demonstrates the following core features:

- **Explore First**: the `openspec-explore` skill acts as a thinking partner — investigate the codebase, weigh options, and clarify requirements before writing any specs or code. Zero-cost, low-risk exploration.
- **Spec-Driven Development**: Define specifications first, then write code, ensuring AI and humans reach a shared understanding of requirements.
- **Fluid Workflow**: Propose → Apply → Archive phases are no longer locked. You can go back and revise specs at any time, and explore can be interleaved at any stage.
- **Focused Review (Show --diff)**: `openspec show <change> --diff` lets delta review look only at lines that actually changed — although a MODIFIED requirement must restate every scenario it keeps, the diff renders just the real changes.
- **Quality Guards (Findings Report)**: `openspec validate --report findings` produces a focused warnings/errors report; combined with the delta-parser anti-silent-failure fixes, spec drift is discovered earlier.
- **Tighter Boundaries and the 2.x Migration (v1.13.1–v2.4.1)**: protections against configuration injection, path escapes, and symlink escapes, skills unified in `.agents/skills/`, the `/openspec` router and lifecycle actions, and practices that use `skip_specs` for pure implementation alignment and error-contract closure.
- **Order Lifecycle and a Unified Error Contract**: "order → query → pay" covered in both implementations, with the PENDING_PAYMENT → PAID state machine and idempotent repeat payment; business errors share the `{code, message}` shape and status mapping across both implementations.
- **Dual-Language Implementation**: Using the same specification to drive both Node.js (zero dependencies) and Python (FastAPI + Pydantic) implementations.
- **Comprehensive Test Coverage**: Unit tests, integration tests, and performance tests.
- **Stores (Beta)**: Cross-repository planning support. Centralize planning in a standalone store repo, with multiple code repos referencing read-only context via `references`.

---

## DDD to OpenSpec Mapping

The strategic insights of Domain-Driven Design (DDD) combined with the structured specifications of OpenSpec build a highly reliable connection system from domain models to engineering code. The standard mapping paths for converting DDD deliverables into the OpenSpec workflow described below are distilled from the open-source skill repository project [domain-driven-design-skills](https://github.com/ForceInjection/domain-driven-design-skills) (see the `ddd-openspec-mapping.md` document for details).

### 1. Strategic Alignment and Directory Mapping

At the strategic level, by introducing DDD's spatial partitioning methodology into OpenSpec's directory structure, a natural correspondence between design and specification can be achieved.

The "Bounded Context" in DDD corresponds to the sub-domain directories under the `specs/` directory in OpenSpec. This alignment ensures that every business boundary identified by DDD has a clear attribution in the engineering specifications. Meanwhile, declaring this mapping relationship in `openspec/config.yaml` provides the AI Agent with a global architectural context.

```yaml
# openspec/config.yaml example: Domain and Bounded Context mapping configuration
context: |
  ## Project Domain Mapping
  This system follows DDD design, and core bounded contexts include:
  - User Management Context
  - Order Management Context
  - Payment Context
```

### 2. Tactical Implementation and Structure Mapping

Tactical design determines the quality of code implementation. OpenSpec provides a structured expression method to transform DDD building blocks into verifiable and executable task sequences.

The table below shows the specific mapping relationship between OpenSpec core components and DDD deliverables:

| OpenSpec Specification Structure | Corresponding DDD Deliverable    | Description and Explanation                                                                  |
| :------------------------------- | :------------------------------- | :------------------------------------------------------------------------------------------- |
| **Domain**                       | **Bounded Context**              | A domain directory corresponds to a bounded context.                                         |
| **Requirement**                  | **Domain Service** / **Command** | Describes a core business function or operation.                                             |
| **Scenario**                     | **Aggregate Behavior**           | Uses Given/When/Then format to precisely describe aggregate behavior.                        |
| **Design**                       | **Application Service**          | Coordinates multiple domain services, manages transactions and security.                     |
| **Tasks**                        | **Tactical Design Backlog**      | Tasks for concrete implementations like entities, value objects, repository interfaces, etc. |

### 3. Workflow-Driven Lifecycle

OpenSpec v1.5.0's workflow highly aligns with DDD's iterative modeling, with special emphasis on explore-first and brownfield-first refactoring capabilities.

- **Explore**: Use the `openspec-explore` skill to investigate the codebase, compare options, and clarify requirements at zero cost. DDD's strategic storming can unfold naturally during exploration.
- **Propose**: Use the `openspec-propose` skill to initialize changes, dynamically fetching templates and context via `openspec instructions` to consolidate domain modeling conclusions.
- **Apply**: Utilize AI to implement code and perform automated verification based on the specifications. Specifications can be revised at any time — phases are not locked.
- **Sync**: Merge incremental spec changes into the master specification directory before archiving.
- **Archive**: Move the change to `changes/archive/` via `openspec archive`, ensuring a single source of truth for domain knowledge.

---

## Quick Start

### Node.js Example

Navigate to the `examples/ecommerce-mini` directory:

```bash
# Install dependencies (no external dependencies in this project, but good practice)
npm install

# Run tests (using Node.js built-in test runner)
npm test

# Start development server (in-memory storage, listening on port 3000 by default)
npm start

# Start production server (file persistence, authentication, listening on port 3002 by default)
npm run start:prod
```

### Python Example

Navigate to the `examples/ecommerce-mini-python` directory:

```bash
# Install dependencies
pip install -r requirements.txt

# Run tests
pytest

# Start server (listening on port 8000 by default)
python -m uvicorn src.api.server:app --reload
```

---

## Learning Path

Recommended learning order:

1. **Getting Started**: Read the [OpenSpec User Manual](docs-en/openspec-user-manual.md) to understand the basic concepts and usage of OpenSpec.
2. **Practice**: Read the [OpenSpec Practical Guide](docs-en/openspec-practical-guide.md) to understand how to apply it in real projects.
3. **Deep Dive**: Read the [OpenSpec Practical Guide: A Deep Retrospective on AI-Assisted Software Engineering End-to-End](docs-en/openspec-ai-workflow-analysis.md) to learn best practices for AI collaboration.
4. **Hands-On**: Run `examples/ecommerce-mini` and `examples/ecommerce-mini-python` to experience spec-driven development firsthand. Both implementations are products of the same set of OpenSpec specifications.
5. **Practice v1.5.0 Workflow**: Browse `openspec/changes/archive/2026-07-08-add-product-get-by-id/`, a "query product by ID" feature added using the complete v1.5.0 workflow (Explore → Propose → Apply → Sync → Archive). Compare the proposal/design/specs/tasks in this change with the final code changes (`server.js`, `server.py`) to understand the complete SDD chain from specification to implementation.
6. **Practice v1.7.0 Workflow**: Read the [v1.7.0 Workflow Practice](docs-en/openspec-v1.7.0-workflow-practice.md), a "product search and price sort" feature added using the complete workflow (Explore → Propose → **Update** → Apply → Sync → Archive), demonstrating how `/opsx:update` revises planning artifacts mid-implementation while keeping them coherent. Artifacts in `openspec/changes/archive/2026-07-28-add-product-search/`.
7. **Practice v1.11.0 Workflow**: Read the [v1.11.0 Workflow Practice](docs-en/openspec-v1.11.0-workflow-practice.md), a change closing a spec–code gap with "cart query and item removal", demonstrating how `openspec show --diff` narrows MODIFIED delta review to genuinely changed lines, and how archive embeds the spec merge. Artifacts in `openspec/changes/archive/2026-09-02-cart-query-and-remove/`.
8. **Practice v1.13.0 Workflow**: Read the [v1.13.0 Workflow Practice](docs-en/openspec-v1.13.0-workflow-practice.md), a change adding "order list query" that exercises the upgraded templates (explore spec inventory, propose context loading) and verifies `validate --report findings` catching 3 real spec issues on its first run. Artifacts in `openspec/changes/archive/2026-09-10-order-list-query/`.
9. **Practice v1.14.3 Workflow**: Read the [v1.14.3 Workflow Practice](docs-en/openspec-v1.14.3-workflow-practice.md), which upgrades through v1.13.1–v1.14.3 and uses a "Python order detail lookup" change to verify `skip_specs: true`, `list --archived`, and the security hardening. Artifacts in `openspec/changes/archive/2026-10-19-python-order-get-by-id/`.
10. **Practice v1.16.0 Workflow**: Read the [v1.16.0 Workflow Practice](docs-en/openspec-v1.16.0-workflow-practice.md), where the v1.15.0–v1.16.0 upgrade's scenario-step check exposed legacy Gherkin formatting debt, and a `skip_specs` change migrated 6 main specs / 195 step lines to the canonical list format. Artifacts in `openspec/changes/archive/2026-11-02-scenario-step-format-migration/`.
11. **Practice v2.1.0 Workflow**: Read the [v2.1.0 Workflow Practice](docs-en/openspec-v2.1.0-workflow-practice.md), a cross-major-version upgrade (skills unified in `.agents/skills/`, `/opsx` commands removed) followed by implementing the payment capability via the skill workflow, closing the spec-code loop for all seven capabilities. Artifacts in `openspec/changes/archive/2026-11-18-payment-implementation/`.
12. **Practice v2.4.1 Workflow**: Read the [v2.4.1 Workflow Practice](docs-en/openspec-v2.4.1-workflow-practice.md), starting the "unify Python error responses" change via the `/openspec` router, configuring the first lifecycle action and watching it fire at archive, and completing full spec implementation for all seven capabilities. Artifacts in `openspec/changes/archive/2026-12-14-unify-python-error-format/`.
11. **Research**: Browse the specification files under `openspec/changes/archive/2025-01-27-v1-mvp/` to learn how a complete system's specifications are built from scratch.

---

## Companion AI Skills

To more efficiently implement OpenSpec specifications in real-world development, this project recommends pairing with a dedicated AI assistant skill.

- **[OpenSpec Assistant](https://github.com/ForceInjection/awesome-skills/tree/main/skills/openspec-assistant)**: An AI skill designed specifically for executing OpenSpec Spec-Driven Development (SDD). It covers the complete lifecycle of intent alignment, specification generation, code implementation, and automated verification. It also supports multi-role collaboration among architects (writing and reviewing specs), developers (writing code), and QA engineers (writing tests), and natively supports the OpenSpec skill system.

---

## Related Links

- [OpenSpec Official Repository](https://github.com/Fission-AI/OpenSpec)
- [OpenSpec Official Documentation](https://openspec.dev/docs)
- [npm Package](https://www.npmjs.com/package/@fission-ai/openspec)
- [DDD Skills Repository Online Project](https://github.com/ForceInjection/domain-driven-design-skills)
