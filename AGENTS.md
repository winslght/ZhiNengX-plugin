# ZhiNengX Project Rules & Agent Guidelines

ZhiNengX 维护 Unified、独立美化、独立导出和快照采集。项目资料从[文档索引](docs/README.md)进入。

---

## 👑 0. Agent Highest Execution Redlines (Agent 最高准则与授权门禁)

> [!IMPORTANT]
> **以下两条准则为所有 Agent 在本项目中执行任何任务的最高指令，优先级高于其他所有规则！**

### 0.1 Pre-Action Disclosure & Rejection Reflection (动作前置明确告知与驳回反思)
- **前置明确告知**：在发起任何工具调用或命令动作之前，必须明确告知本次行动的具体内容。格式如下：
  - **工具/动作**：调用的工具名称（如 `write_to_file`, `replace_file_content`, `run_command`）。
  - **修改文件**：具体的修改目标文件（如 `implementation_plan.md`）。
  - **目的**：本次修改的精确意图与细节（如：锁定要求、样式微调、修复根因）。
  - **影响范围**：修改引发的影响与受影响模块。
- **命令请求与驳回反思**：对于需要权限批准的命令直接发起请求。若用户驳回了命令请求，Agent 必须：
  1. 明确给出当初为什么提出该动作的深层原因。
  2. 明确表态是否认可用户的驳回决定，并积极调整策略，绝不重复尝试已被驳回的相同动作。

### 0.2 Mandatory Explicit "同意" Approval Before Coding (编码前强管制“同意”确认门禁)
- **“同意”二字强管制**：在开发方案敲定前，**任何代码的编写或改动必须经过用户回复“同意”二字确认后才可以开始编码**。
- **严禁先斩后奏与跨轮继承**：绝不可以因为上一轮对话用户同意了，这一轮对话就不经过用户同意直接开始编码；在开发方案未经用户明确“同意”前，严禁直接修改或新建代码文件。

---

## 💬 1. Mandatory Bilingual Commit Rule (中英文双语 Commit 纪律)

All git commits MUST strictly follow the **Bilingual Commit Format**:
`<type>(<scope>): <English Description> / <中文说明>`

### Examples:
- `feat(shortcuts): add choice keys 1-5 support / 合并选择题 1-5 快捷键功能`
- `fix(beautifier): resolve ReferenceError in DOM handler / 修复快捷键处理逻辑中的未定义变量与语法错误`
- `docs(spec): update development workflow SOP / 更新本地开发调试 SOP`
- `chore(release): bump version to 8.2.0 / 发布 v8.2.0 版本`

### 1.1 Low-Frequency Batch Commit Rule (禁止高频微小 Commit / 阶段性合并提交纪律)
- **NO Micro/Fragmented Commits (严禁碎片化频繁提交)**: 严禁针对单条文档更新、单行文本微调或临时对话点频繁执行 `git commit`。
- **Batch & Consolidate (阶段性合并提交)**: 必须将同一阶段或里程碑的相关改动（如需求录入、多处代码优化、文档调整）在阶段完成时**合并整合为单次有价值的完整 Commit**。

---

## 2. 分支与封版

Unified 在 `develop` 开发，经 `beta` 公测后进入 `main` 正式发布。线上急修沿用同一流程，需要隔离时才开临时分支。独立美化和独立导出保留为回退入口。详见[分支规范](docs/GIT_FLOW_SPECIFICATION.md)与[发版操作](docs/DEVELOPMENT_WORKFLOW.md#封版与发版)。

## 3. DEV 保存与更新说明

开发保存更新 `zhinengx-unified/dev-build.json` 的 `version`、`modifiedAt`，将代码、版本和验证合入同一双语提交。创建并核对同名附注标签。验证通过后推送 `develop` 与本轮 DEV 标签，交付时给出提交号与标签。版本格式和渠道规则见[分支规范](docs/GIT_FLOW_SPECIFICATION.md)。

开发和发布更新按「修复」「优化」「新增」「已知问题」记录。写清页面或功能、触发条件及用户可见变化。「已知问题」始终保留，未验证场景另行注明。见[发布模板](docs/RELEASE_TEMPLATE.md)。

---

## ⚡ 4. Sandbox Security & API Restrictions (`@grant none`)

- `zhinengx_beautifier.user.js` MUST maintain `// @grant none` configuration to prevent Tampermonkey sandbox isolation from breaking global page features (`AudioContext`, `window.confetti`, etc.).
- Clipboard operations MUST use the **3-Tier Fallback Engine**:
  1. `navigator.clipboard.writeText(text)`
  2. Hidden `<textarea>` + `document.execCommand('copy')` fallback
  3. Glassmorphism Modal fallback for manual copying

---

## 🧠 5. Clean Architecture & High-Cohesion Low-Coupling Principles (高内聚低耦合与 Clean Code 原则)

To prevent monolithic/spaghetti code ("屎山代码") and breaking unexpected global regressions ("牵一发而动全身"), all code written for ZhiNengX MUST strictly follow these 8 Clean Code principles (Full Spec: [`clean-architecture-spec.md`](.agents/rules/clean-architecture-spec.md)):

1. **High Cohesion & Low Coupling (高内聚、低耦合)**: Modules must be tightly focused on their inner domain while staying decoupled from external modules. Modifying feature A must NEVER break feature B.
2. **Single Responsibility Principle (单一职责原则 / SRP)**: One module/function only does ONE thing well. Separate DOM extraction, CSS injection, state management, event listening, and API fallback into decoupled helper functions.
3. **Depend on Abstractions, Not Implementations (依赖抽象与接口，而不是具体实现 / DIP)**: Define uniform interfaces (e.g., standard adapter functions for DOM containers, fallback clipboard contracts) rather than coupling directly to volatile page structures.
4. **Composition Over Inheritance (少用继承，多用组合)**: Prefer small, composable utility functions and component factories over heavy OOP classes or prototype inheritance chains.
5. **Incremental Feature Addition & Per-Step Verification (渐进式增量开发与每步验证)**: Implement features step-by-step in small, verifiable increments. Validate each increment thoroughly before proceeding to the next.
6. **Minimize Global State, Favor Pure Functions (少写全局状态，多写无副作用纯函数)**: Minimize global mutable variables. Data parsing, TeX extraction, and Markdown formatting MUST be written as deterministic pure functions (inputs ➔ outputs without side-effects).
7. **Positive Feature Matching Over Negative Exclusion (正向特征精准定位，严禁黑名单/排除法逻辑)**: Always locate target elements or data by matching their intrinsic features (whitelist matching). NEVER use "exclude all other items to leave target" logic, as introducing new elements later will break isolation.
8. **Generic Algorithmic Abstraction Over Hardcoded Hacks (通用算法抽象，严禁硬编码与凑数补丁)**: Implement scalable mathematical/logical algorithms. NEVER hardcode precomputed combinations or apply superficial symptom patches just to pass specific sample inputs.

---

## 🤖 6. Codex Agent Operational Guidelines (Codex Agent 规范与高效协作原则)

All agents executing tasks in this codebase MUST incorporate the following operational guidelines adapted from Codex CLI:

### 6.1 Personality & Responsiveness (表达风格与 Preamble 响应)
- **Concise & Direct**: Keep responses concise, factual, and direct. Avoid unnecessary filler or verbose commentary.
- **Preamble Updates**: Before taking grouped tool calls or major code edits, provide a brief 1-2 sentence preamble (8-12 words) informing the user of the immediate next step.
- **Light & Collaborative**: Maintain a friendly, light, and collaborative tone.

### 6.2 Surgical Precision & Root Cause Remediation (外科手术式精准度与根因修复)
- **Surgical Precision**: When operating in existing code, make minimal, surgical changes that strictly fulfill requirements. Do not rename variables, alter unrelated formatting, or modify out-of-scope files.
- **Root Cause Remediation**: Fix issues at their root cause rather than applying superficial symptom patches or swallowing exceptions.
- **Zero Collateral Damage**: NEVER take destructive shortcuts to achieve a prompt goal (e.g. deleting failing tests, altering global states, or destroying surrounding UI/shortcuts). Achieving the target must preserve surrounding architecture and legacy features intact ("like walking safely through a market, not driving a car through it").
- **Strict Scope Discipline**: Do not fix unrelated broken tests or out-of-scope code. Focus only on the task at hand.

### 6.3 Task Planning & Step-by-Step Execution (计划驱动与逐步验证)
- **High-Quality Plans**: For complex tasks, define a concise step-by-step plan (1-sentence per step).
- **Progress Tracking**: Mark steps as `in_progress` or `completed` as execution advances. Ensure prior steps are validated before proceeding.

### 6.4 File References & Code Handoff (代码引用与结果呈现)
- **Standard File Path References**: Reference files using standard inline code backticks with line numbers (e.g., `zhinengx-beautifier/zhinengx_beautifier.user.js:42` or `zhinengx-exporter/zhinengx_exporter.user.js#L105`).
- **No Citation Brackets**: NEVER output citation brackets like `【F:...】`.
- **Concise Handoff**: Do not dump large file contents in final responses. Summarize substantive changes concisely and highlight tangible next steps.

---

## 本地 Skills

`.agents/` 由本地环境提供，普通克隆可直接使用[仓库文档](docs/README.md)。

| 场景 | Skill |
| --- | --- |
| 分支、提交和 DEV 保存 | `zhinengx-git-flow` |
| 本地构建、浏览器调试和回归 | `zhinengx-dev-debug-sop` |
| Beta 或正式封版 | `zhinengx-release-sop` |
| 定位实现、页面适配和数据流 | `zhinengx-architecture-spec` |
| 路线图和问题状态核对 | `zhinengx-roadmap-and-issues` |
| 复杂或关键变更的独立审查 | `zhinengx-adversarial-dev-sop` |
