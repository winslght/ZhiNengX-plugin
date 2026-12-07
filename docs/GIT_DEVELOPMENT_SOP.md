# Git 日常开发与回退

1. 用 `git status --short --branch`、`git diff` 和 `git diff --cached` 确认当前分支、工作区与暂存区。先确定哪些改动属于本次任务。
2. 在 `develop` 开发 Unified。按[调试 SOP](DEVELOPMENT_WORKFLOW.md#本地开发)复现现象，记录基线版本、触发步骤和预期结果。
3. 机制明确且影响可控时继续修复，并复跑受影响流程。若改动引入广泛样式污染、页面卡死或数据回归，先定位对应提交再决定回退。
4. 已提交的改动用 `git revert <提交号>` 保留可审计历史。未提交的改动按已核对的差异块回退，保留工作区其他修改。
5. 验证通过后按[协作规则](../AGENTS.md)集中提交。DEV 保存、渠道流转与发版见[分支规范](GIT_FLOW_SPECIFICATION.md)。
