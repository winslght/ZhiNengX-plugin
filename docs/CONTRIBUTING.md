# 贡献指南

欢迎贡献问题复现、功能建议、代码修复、文档和回归夹具。先在 [Issues](https://github.com/winslght/ZhiNengX-plugin/issues) 与[已知问题和路线图](ROADMAP_AND_ISSUES.md)查找相同问题，已有记录可以直接补充新证据。

## 报告问题或提建议

- 写明受影响的插件、脚本头部版本、稳定版或公测版、浏览器及脚本管理器。视觉问题请标明浅色或 Dark Reader 深色模式。
- 写清页面、操作顺序、预期结果和实际结果。比如「提交答案 → 点击想看答案 → 打开确认框后底栏变红」。
- 可附脱敏截图或最小复现。HTML 快照、报告数据可能包含昵称、头像、题目、能力进度和学习记录。公开提交前先清理个人信息，原始快照留在 `dev_resources/snapshots/inbox/`。
- 提新功能时，说明适用场景、希望改善的现有流程和可验收的预期表现。

## 开发与验证

1. Fork 并克隆仓库，在 `develop` 直接开发合并版。分支、版本和回退规则见 [Git 流程规范](GIT_FLOW_SPECIFICATION.md)与[开发与回退 SOP](GIT_DEVELOPMENT_SOP.md)。
2. 按[本地调试 SOP](DEVELOPMENT_WORKFLOW.md)构建 Unified，使用本地存根或本机安装入口验证。保存功能迭代时按[项目协作规范](../AGENTS.md)更新 DEV 标识。
3. Unified 使用[调试 SOP 的验证步骤](DEVELOPMENT_WORKFLOW.md#验证与保存)。视觉改动检查亮暗模式和切题后的状态。快照采集器在仓库根目录执行 `node dev_resources/snapshots/selfcheck.js`。
4. 保持改动集中，提交前核对差异。请勿提交含个人路径的调试存根、账号数据、未脱敏的快照或浏览器会话内容。

## 提交 Pull Request

1. 提交使用双语格式 `<type>(<scope>): <English description> / <中文说明>`。同一阶段的相关改动尽量合成一次有意义的提交。
2. PR 目标选择 `develop`，关联相应 Issue，说明改动前后的行为、如何验证、仍待验证的场景。界面改动可附脱敏的前后截图。
3. 涉及多个脚本时写明各自影响。用户可见变更按[发布模板](RELEASE_TEMPLATE.md)记录。

贡献遵循项目的 [MIT 许可证](../LICENSE)。开发、发布及其他细则见[文档索引](README.md)。
