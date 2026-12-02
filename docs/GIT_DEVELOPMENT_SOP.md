# 🛡️ Git 日常开发与回退 SOP

本文档说明日常开发的分支选择与回归问题的处理方法。

---

## 🌿 1. 日常开发分支

独立版在 `develop` 开发和提交，合并版在 `master` 开发和提交。需要隔离实验或并行工作时，可以从对应开发分支另开临时分支，验证后合回。

---

## 🎯 2. BUG 止损与回退决策矩阵

开发中出现回归时，先评估根因与影响范围，再决定继续修复或回退。

### 选项 A：继续修复 (Fix Forward)
- **适用于**：原本解法正确，只是漏掉了某种边缘 DOM 选择器或样式影响。
- **操作**：提交一个清晰的补充 Commit：
  ```bash
  git commit -m "fix(beautifier): limit stain selector to action buttons"
  # 补充修复:
  git commit -m "fix(beautifier): fix z-index overlay issue caused by selector limit"
  ```

### 选项 B：止损与优雅回退 (Revert / Abandon)
- **适用于**：尝试的机制导致了 React 动态列表卡死、全局样式污染严重或引发了链式崩溃。
- 用 `git revert <提交号>` 撤销对应的已提交改动。未提交的改动按文件或差异块核对后撤回，保留同一工作区的其他修改。

---

## 💬 3. 提交日志规范 (Bilingual Commit Rule)

所有提交必须遵守**中英文双语 Commit 提交格式**：
`<type>(<scope>): <English Description> / <中文说明>`

例如：`fix(scope): resolve issue / 修复特定逻辑问题`

### 3.1 低频合并提交纪律 (Batch Commit Discipline)
- **严禁高频碎片化 Commit**：禁止针对单条文档小修改、单行拼写纠正或临时对话点频繁执行 `git commit`。
- **阶段合并原则**：多项需求录入或相近模块改动，必须在阶段里程碑结束时**合并为单次完整的 Commit**。

---

## 🏁 4. 验证与合并

- 功能和修复在对应开发分支验证并提交。需要隔离时可用临时分支，验证后合回开发分支。
- 独立版按 `develop` → `beta` → `main` 流转，合并版按 `master` → `master-beta` → `main` 流转。每一级都在目标分支封版，线上急修走同一条路径。

> 详细生产线级规范请参阅架构文档：[GIT_FLOW_SPECIFICATION.md](./GIT_FLOW_SPECIFICATION.md)
