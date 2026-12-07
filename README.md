# ZhiNengX · 知能行考研数学助手

![License: MIT](https://img.shields.io/badge/License-MIT-orange?style=flat-square)
![Userscripts: Tampermonkey and Violentmonkey](https://img.shields.io/badge/Userscripts-Tampermonkey%20%7C%20Violentmonkey-blue?style=flat-square)

> 为[知能行考研数学](https://www.bestzixue.com)提供训练与做题辅助、题目复盘、备考倒计时和学习分析。安装一个脚本即可使用全部功能。

[🖼️ 效果图](#效果图) · [📦 安装](#安装) · [用户使用指南](#用户使用指南) · [项目架构](#项目架构) · [开发速览](#开发速览) · [🤝 开源与贡献](#开源与贡献)

## 效果图

| 浅色模式 | 深色模式（Dark Reader） |
| --- | --- |
| [![浅色训练页：突破口毛玻璃卡片、Live2D 看板娘和考研倒计时](./dev_resources/screenshots/ScreenShot_2026-11-18_180413_152.png)](./dev_resources/screenshots/ScreenShot_2026-11-18_180413_152.png) | [![深色训练页：相同布局切换为深色毛玻璃，壁纸柔化](./dev_resources/screenshots/ScreenShot_2026-11-18_181116_028.png)](./dev_resources/screenshots/ScreenShot_2026-11-18_181116_028.png) |

同一「突破口」训练页实拍，点击可看大图。页面包含毛玻璃卡片、壁纸、看板娘和考研倒计时，顶部提供「导出报告」和「数据图表」。

## 安装

1. 在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/) 或 Violentmonkey。
2. 选择 [安装正式版](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/main/zhinengx-unified/ZhiNengX.user.js) 或 [安装公测版](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/beta/zhinengx-unified/ZhiNengX.user.js)。从旧脚本升级时，停用旧的美化、导出和相关调试条目。
3. 登录并刷新[知能行学习页](https://app.bestzixue.com/)。顶部应出现「美化面板」「导出报告」和「数据图表」。

需要回退时，先停用当前脚本，再启用 [独立美化](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/main/zhinengx-beautifier/zhinengx_beautifier.user.js)和[独立导出](https://raw.githubusercontent.com/winslght/ZhiNengX-plugin/main/zhinengx-exporter/zhinengx_exporter.user.js)。

## 用户使用指南

以下以正式版为准。DEV 与公测状态见[路线图](docs/ROADMAP_AND_ISSUES.md)。

### 训练与做题

| 功能 | 如何使用 |
| --- | --- |
| 毛玻璃界面 | 进入训练、做题或复盘页面，顶部导航、题干、选项、训练卡片、过渡页和弹窗会自动应用样式。启用 Dark Reader 的深色模式后，卡片和倒计时会随页面切换。 |
| 答题快捷键 | 首页「训练」页按 `Enter` 打开当前推荐入口。做题时按 `1`–`5` 按屏幕顺序选择选项，按 `Enter` 提交、继续或关闭当前提示。填空题可直接打字聚焦输入框。 |
| 快捷键提示 | 桌面端在当前可用操作旁显示 `Enter`，在选项右侧显示数字。纯触屏模式隐藏提示。 |
| 判题反馈与提醒 | 判题后，底栏用绿色提示答对、红色提示答错。做题顶部的单题计时使用醒目数字，剩余不足 3 分钟时给出红色高亮。符合条件的答题反馈还会触发提示音和撒花。 |

### 题目复盘

| 功能 | 如何使用 |
| --- | --- |
| 复制题目 | 点击题卡上方的「复制题目」，把题干和选择题选项作为 Markdown 复制，可粘贴到错题笔记或支持 LaTeX 的编辑器。 |
| 复制题目和解析 | 打开「题目解析」，展开「查看原题」并等公式渲染完成，然后点弹窗底部的「复制题目和解析」。复制内容分为题目与解析两节，保留 LaTeX 和题图链接。若浏览器拦截自动复制，按弹窗提示手动复制。 |

复制题目和解析时，题图以原始链接保存。遇到未加载的内容或暂不支持的公式结构，脚本会提示失败。如果此前安装了「知能行题目解析提取」，可停用旧脚本，避免重复的复制按钮。

### 备考辅助

| 功能 | 如何使用 |
| --- | --- |
| 考研倒计时 | 非做题页面显示悬浮卡片，查看距考试及今日、本周、本月剩余时间。鼠标和触屏都可拖动，位置会记住。做题时点题卡顶部的小胶囊展开，点卡片外或闲置约 5 秒收起。 |
| 壁纸与看板娘 | 在顶部「美化面板」独立开关 ACG 壁纸和 Live2D 看板娘。两个开关都会记住。看板娘会显示做题提示，已下载的模型资源可在本机复用。 |

### 学习分析

报表按账号的数学科目和考纲展示。登录后在顶部选择「导出报告」或「数据图表」。

| 入口 | 如何使用 | 能看到什么 |
| --- | --- | --- |
| **导出报告** | 点击后等待提示「复制成功」，再将 Markdown 粘贴到笔记或保存为 `.md`。如果剪贴板写入受限，按照提示手动复制。 | 学习档案与时间、章节熟练度、概念／简单应用／综合技巧、重计算表现、错因、每日刷题和章节进步。 |
| **数据图表** | 点击后在网页中打开「知能行数据全景图」。查看各科数据状态，可点「刷新数据」或「跳转并刷新」。在章节进步图下点「查看明细」可展开表格。 | 章节熟练度矩阵、能力雷达、今日／本周／上周章节变化，以及综合刷题、纯综测的题量与正确率和辅导题量。 |

报告显示数据获取时间。缺少某科明细时，可在同一标签页切换到该科并刷新后再次导出。明细中的「—」表示尚未获取，`0%` 表示实际为零。图表加载失败时可再次点击「数据图表」重试。 [独立导出器历史报告样例](docs/diagnostic_report_sample.md)

## 项目架构

脚本在浏览器的知能行页面运行。各功能在 Unified 的 `src/` 中开发，esbuild 将它们打包成一个可安装的 `ZhiNengX.user.js`。

| 部分 | 从输入到结果 | 代码与资料 |
| --- | --- | --- |
| 界面、快捷键与复制 | 识别训练、做题和弹窗 DOM → 注入主题与交互 → 提取题干、选项和解析 → 输出 Markdown 与 LaTeX。保持 `@grant none`，剪贴板依次使用浏览器 API、兼容复制和手动弹窗。 | [功能入口](zhinengx-unified/src/index.js) · [复制功能设计](docs/FEAT_COPY_PROBLEM_MARKDOWN.md) |
| 学习报告与图表 | 读取登录页面的学习进度响应，必要时主动获取 → 识别考纲并聚合数据 → 生成 Markdown 或在页面绘制 ECharts。 | [实现与回归](zhinengx-unified/README.md) |
| 开发与验证 | 本地调试存根加载即时构建的单文件，工作流定义了发行资产的 GitHub Actions 构建与验证，快照工具保留页面状态用于复现。 | [本地调试与回归](zhinengx-unified/README.md#本地调试与回归) · [快照工具用法](dev_resources/snapshots/README.md) |
| 文档与归档 | `docs/` 存放设计、规约和流程，`archive/` 保留历史脚本与第三方原型。 | [文档索引](docs/README.md) · [归档索引](archive/README.md) |

## 开发速览

1. 克隆仓库，切到 `develop`，在 `zhinengx-unified` 执行 `npm ci`。源码入口是 `src/index.js`。
2. 运行 `npm run watch`，让 Tampermonkey 的 `@require file://` 指向本机的 `dist/ZhiNengX.user.js`。保持 watch 运行，保存源码后刷新页面。
3. 运行 `npm test` 构建并执行 [Chrome 离线回归](zhinengx-unified/README.md#本地调试与回归)。封版使用 [分支构建与发布 SOP](docs/DEVELOPMENT_WORKFLOW.md#封版与发版)。
4. 提交或开 PR 前，按[贡献指南](docs/CONTRIBUTING.md)记录复现步骤、改动效果和验证结果。

详细流程见[本地开发与发版 SOP](docs/DEVELOPMENT_WORKFLOW.md)、[开发与回退 SOP](docs/GIT_DEVELOPMENT_SOP.md)和[分支及版本规范](docs/GIT_FLOW_SPECIFICATION.md)。从架构入手可先读[复制功能设计](docs/FEAT_COPY_PROBLEM_MARKDOWN.md)，再按[项目文档索引](docs/README.md)选择所需资料。

## 发行与更新日志

开发、公测和正式发布依次走 `develop` → `beta` → `main`。发行包含脚本和更新日志。

[最新正式版](https://github.com/winslght/ZhiNengX-plugin/releases/latest) · [全部发行版](https://github.com/winslght/ZhiNengX-plugin/releases) · [更新日志](CHANGELOG.md) · [已知问题与路线图](docs/ROADMAP_AND_ISSUES.md)

## 开源与贡献

项目按 [MIT License](LICENSE) 开源，由 [winslght](https://github.com/winslght) 维护。欢迎通过 [GitHub Issues](https://github.com/winslght/ZhiNengX-plugin/issues) 报告问题或提建议，也欢迎提交修复、文档和回归夹具。

如何提交复现材料、运行验证和提交 PR，见[贡献指南](docs/CONTRIBUTING.md)。反馈样式问题时，欢迎附上脱敏后的前后对比截图和脚本版本。

## 致谢

- 感谢 **玄鸟墨色** 以 MIT 许可分享「知能行题目解析提取」，为美化助手的解析复制与 MathJax SVG 兼容提供参考。 [原型归档](archive/legacy/)
- 感谢 [Live2D Widget](https://github.com/stevenjoezhang/live2d-widget) 和 [Apache ECharts](https://echarts.apache.org/)，分别为看板娘互动和诊断图表提供基础。
- 感谢提供页面快照、实测反馈与改进建议的知能行用户，以及所有[项目贡献者](https://github.com/winslght/ZhiNengX-plugin/graphs/contributors)。
