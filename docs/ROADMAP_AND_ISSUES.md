# ZhiNengX 已知问题与路线图

更新于 2026-12-07。当前开发产品是合并版 Unified。独立美化与独立导出保留为回退入口，历史记录见 [CHANGELOG](../CHANGELOG.md)。

## 当前版本

| 渠道 | 版本 | 状态 |
| --- | --- | --- |
| 正式版 | [10.0.0](https://github.com/winslght/ZhiNengX-plugin/releases/tag/v10.0.0) | GitHub 已发布，含安装资产 |
| 公测版 | [10.0.0-beta.4](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/beta/zhinengx-unified/ZhiNengX.user.js) | 公测分支提供此版本，远端有对应标签，GitHub 未找到对应 Release |
| 开发版 | [10.0.1-dev.1.3](../zhinengx-unified/dev-build.json) | 标签 `v10.0.1-dev.1.3`，待公测 |

## 已知问题

- **复制的已知限制**：题解需展开原题。遇到缺失的正文、未加载的题图或暂不支持的公式结构时，脚本会提示提取失败。见 [用户使用指南](../README.md#题目复盘)。

## 待办

- **柔和深色模式**。已记录提案，待验证设计。壁纸黑色遮罩拟从 50% 调到约 30%，弹窗遮罩拟从 52% 调到约 38%，用不同炭灰层次区分导航、题卡和解析。用同一张壁纸做对照，再关闭壁纸检查训练首页、题解、设置、公式和答题反馈。
- **模块化版公测验收**。从发布分支和标签验证 GitHub Actions，检查 Tampermonkey 和 Violentmonkey 的原位升级。用真实账号复核进入训练、切科刷新及缓存提示。见 [封版与发版](DEVELOPMENT_WORKFLOW.md#封版与发版)。

## 已实现与暂停

- **BUG-U-001 · 单题计时高亮**。真实计时器 `#root #timer` 位于原扫描的 `header` 之外。计时模块已改为直接绑定该节点，切题替换节点时重新绑定。真实页面确认红色加粗。离线回归覆盖 `3:00` 无红光、`2:59` 有红光及定时节点替换。
- **BUG-U-002 · 数字键覆盖当前题全部选项**。真实第五项「我没有思路」是原生单选项，旧文案过滤会排除它，旧映射和键帽另有限制前五项。现在按可见选项的实际顺序共用编号映射。真实页面显示五个键帽。离线验证 4、5、6、9、10 项和换题收缩，含第五项可选及两位数键序。

- **统一安装、模块化构建**。正式版已提供单脚本安装。模块化源码与 esbuild 构建在本地 DEV 完成，本次复跑当前 DEV 产物，Chrome 离线回归通过。模块化 GitHub 发布流程和脚本管理器原位升级待验证。见 [Unified 开发记录](../zhinengx-unified/README.md#1001-dev11--功能模块与单文件构建)。
- **训练快捷键、题目与解析复制、学习报告及分科图表**均已进入正式版，近期 DEV 已补充回车关闭题解后继续、独立的彩带与音效开关，以及切科刷新失败时的缓存提示。见 [正式版更新说明](https://github.com/winslght/ZhiNengX-plugin/releases/tag/v10.0.0) 和 [Unified 开发记录](../zhinengx-unified/README.md)。
- **题号诊断**已暂停，待重新明确它应该帮助做出什么复习决策。

旧独立版的问题与提案见[此前路线图](https://github.com/winslght/ZhiNengX-plugin/blob/32f347c06c031e48b6989c409947837dbdb1aab4/docs/ROADMAP_AND_ISSUES.md)，当前状态未逐项复现。
