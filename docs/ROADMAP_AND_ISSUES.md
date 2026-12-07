# ZhiNengX 已知问题与路线图

更新于 2026-12-07。当前开发产品是合并版 Unified。独立美化与独立导出保留为回退入口，历史记录见 [CHANGELOG](../CHANGELOG.md)。

## 当前版本

| 渠道 | 版本 | 状态 |
| --- | --- | --- |
| 正式版 | [10.0.0](https://github.com/winslght/ZhiNengX-plugin/releases/tag/v10.0.0) | GitHub 已发布，含安装资产 |
| 公测版 | [10.0.0-beta.4](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/beta/zhinengx-unified/ZhiNengX.user.js) | 公测分支提供此版本，远端有对应标签，GitHub 未找到对应 Release |
| 本地开发 | [10.0.1-dev.1.1](../zhinengx-unified/dev-build.json) | 本地 `develop` 提交 `7a1ed0c`，标签 `v10.0.1-dev.1.1`，待公测 |

## 已知问题

| 编号 | 场景与表现 | 确认范围 | 状态 |
| --- | --- | --- | --- |
| `BUG-U-001` | 做题顶栏的单题倒计时恢复为站点原样，红色加粗和剩余不足 3 分钟时的高亮均未生效。 | 开发记录转述的 `10.0.1-dev.1.1` 本地浏览器反馈。本次未用真实页面复现。 | 待定位 |

- **复制的已知限制**：题解需展开原题。遇到缺失的正文、未加载的题图或暂不支持的公式结构时，脚本会提示提取失败。见 [用户使用指南](../README.md#题目复盘)。

## 待办

- **恢复做题顶栏单题计时高亮**。复现 `BUG-U-001` 后，验收普通状态为红色加粗，剩余不足 3 分钟时叠加红光，并覆盖切题后定时器的样式更新。考研倒计时胶囊另有独立组件。
- **柔和深色模式**。已记录提案，待验证设计。壁纸黑色遮罩拟从 50% 调到约 30%，弹窗遮罩拟从 52% 调到约 38%，用不同炭灰层次区分导航、题卡和解析。用同一张壁纸做对照，再关闭壁纸检查训练首页、题解、设置、公式和答题反馈。
- **模块化版公测验收**。从发布分支和标签验证 GitHub Actions，检查 Tampermonkey 和 Violentmonkey 的原位升级。用真实账号复核进入训练、切科刷新及缓存提示。见 [封版与发版](DEVELOPMENT_WORKFLOW.md#封版与发版)。

## 已实现与暂停

- **统一安装、模块化构建**。正式版已提供单脚本安装。模块化源码与 esbuild 构建在本地 DEV 完成，本次复跑当前 DEV 产物，Chrome 离线回归通过。模块化 GitHub 发布流程和脚本管理器原位升级待验证。见 [Unified 开发记录](../zhinengx-unified/README.md#1001-dev11--功能模块与单文件构建)。
- **训练快捷键、题目与解析复制、学习报告及分科图表**均已进入正式版，近期 DEV 已补充回车关闭题解后继续、独立的彩带与音效开关，以及切科刷新失败时的缓存提示。见 [正式版更新说明](https://github.com/winslght/ZhiNengX-plugin/releases/tag/v10.0.0) 和 [Unified 开发记录](../zhinengx-unified/README.md)。
- **题号诊断**已暂停，待重新明确它应该帮助做出什么复习决策。

旧独立版的问题与提案见[此前路线图](https://github.com/winslght/ZhiNengX-plugin/blob/32f347c06c031e48b6989c409947837dbdb1aab4/docs/ROADMAP_AND_ISSUES.md)，当前状态未逐项复现。
