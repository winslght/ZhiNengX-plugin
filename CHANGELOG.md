# ZhiNengX 更新日志

此页汇总合并版的公测和正式封版记录。下方保留独立插件的历史发布与开发记录。当前状态见[路线图](docs/ROADMAP_AND_ISSUES.md)，本地开发记录见 [Unified](zhinengx-unified/README.md)。

## [10.0.1-beta.1] - 2026-12-07

汇总自 `10.0.0-beta.4` 以来的改动。通过原公测地址安装或更新 `ZhiNengX.user.js`。

### 修复

- **选项快捷键**　按当前题的屏幕顺序给实际选项编号，「我没有思路」等原生选项也有对应键位。编号 1–9 可直接按数字键。两位及以上编号先按 `0`，输入编号，再按 `Enter`。
- **题解回车**　答题后回车关闭题解，若焦点回到「查看题解」，下一次回车优先触发同题可用的继续动作。题解「关闭」按钮获得焦点时仍有回车提示。
- **单题计时**　实际做题页的计时恢复红色加粗，剩余不足 3 分钟时加红光。
- **切科刷新**　大屏收到目标科目的新数据后才提示刷新成功。未收到新数据且已有缓存时，标明仍在使用缓存及其时间。

### 优化

- **首页启动**　壁纸、彩带和看板娘延后加载。训练首页的看板娘等待训练入口可操作。大屏在打开或恢复切科刷新时加载 ECharts，失败后可重试。学习进度响应在后台处理，导出和图表复用正在采集的数据。
- **备考倒计时**　逐秒更新数值时复用现有卡片节点。单题计时只观察当前计时节点。
- **安装范围**　合并版仅在知能行数学应用 `https://app.bestzixue.com/*` 运行。源码已按功能模块拆分，安装仍使用同一个脚本文件。

### 新增

- **美化设置**　新增独立的「彩带特效」和「操作音效」开关，修改即时生效并保存。设置弹窗按外观和反馈分组，支持深色、窄屏及 Esc 关闭。

### 已知问题

- 暂无新增已知问题。复制题解仍需展开原题，缺失内容或暂不支持的公式结构会触发提示。

### 验证范围

- 同源 DEV 在真实做题页确认了红色加粗计时和五个选项键帽。封版脚本通过语法检查与本机 Chrome 全量回归。
- 用户账户的真实切科刷新，以及 Tampermonkey、Violentmonkey 从旧 Beta 自动升级，待公测验证。

## [10.0.0] - 2026-12-02

本次发行汇总自上次正式版 `v8.4.0-stable` 以来的更新。安装 `ZhiNengX.user.js` 即可使用训练与做题辅助、题目复盘、备考倒计时和学习分析，油猴中的名称为「知能行考研数学-增强插件」。

### 新增

- **训练入口与键位提示 / Training shortcuts**　首页选中「训练」时，按回车可打开当前推荐入口。桌面端在当前可用操作旁标出 `Enter`，在选项旁显示对应的数字键。填空题无输入焦点时可按有效字符直接开始输入。纯触屏模式隐藏键位提示。
- **分科刷新 / Subject refresh**　数据大屏显示各科数据状态，可刷新当前科目或跳转到其他科目刷新。章节变化按今天、本周和上周展示，并可展开明细。
- **刷题统计 / Practice statistics**　报告和图表分别呈现综合刷题、纯综测的题量和正确率，以及辅导题量。

### 修复

- **做题与复习回车 / Enter actions**　回车按当前题卡、弹窗和训练阶段选择有效操作。复习提要可按回车关闭，突破成功提示先消失，再按一次才继续。数字键按屏幕上的选项顺序选择，隐藏、禁用或被遮挡的控件不会抢占操作。
- **题目与解析复制 / Question and solution copying**　复制时保留题干、选项和解析的有效配图及 LaTeX 排版，跳过空占位和无关控件。缺少直接源码时可从 MathJax、MathML 或 AsciiMath 恢复受支持的公式。剪贴板受限时提供手动复制。
- **训练样式 / Training appearance**　恢复指定训练、复习和综合测试的毛玻璃，保留训练进度条和答题反馈的颜色。
- **学习数据 / Learning data**　保留各科有效明细，避免轮流到达的响应相互覆盖。缺失数据用「—」表示，实际零值继续显示为零。数据大屏加载图表失败后，可再次点击入口重试。

### 优化

- **报告与图表 / Reports and charts**　报告标注数据获取时间，章节沿用站点顺序。能力雷达保留对应考纲的章节，章节进步、能力和刷题统计可在大屏核对。
- **备考倒计时 / Countdown**　首页卡片支持鼠标和触屏拖动并记住位置。做题页可点胶囊展开详情，点卡片外或闲置约 5 秒收起。

### 安装与回退

- 在脚本管理器中安装本次发行的 `ZhiNengX.user.js`。启用后停用原来的独立美化、独立导出及调试条目，再刷新知能行。同一浏览器和站点可继续使用已有的美化设置和倒计时位置。
- 需要回退时，停用当前脚本，再启用旧的美化和导出脚本。

### 已知问题

- 暂无新增已知问题。首次未取得某科明细时，可切换到对应科目并刷新后再次导出。
- **验证范围**　Chrome 离线回归、脚本语法检查和快照自检已通过。真实账号上的进入训练、分科刷新和壁纸下的卡片观感仍待实测。

[查看自上次正式版以来的提交](https://github.com/winslght/ZhiNengX-plugin/compare/v8.4.0-stable...v10.0.0)

## [10.0.0-beta.4] - 2026-12-02

这是「知能行考研数学-增强插件」合并版的第四个公测版本。

### 修复

- **训练与做题回车 / Training and question Enter actions**　回车按当前弹窗、题卡和训练阶段执行有效操作。成功提示先关闭，再次按键才继续。禁用或被遮挡的按钮不触发。
- **训练题与解析配图 / Question and solution figures**　复制时保留题干、选项和解析旁的有效配图，跳过空占位，保留原有公式格式和选项顺序。
- **过渡界面与能力雷达 / Transition cards and radar chart**　恢复指定训练、复习和综测卡片的毛玻璃。能力雷达保留考纲章节，区分数据缺失和真实零值。

### 优化

- **桌面快捷键提示 / Desktop shortcut hints**　回车提示跟随当前动作，数字键提示按选项的视觉顺序显示。纯触屏模式隐藏提示。

### 新增

- **首页训练快捷入口 / Home training shortcut**　首页选中「训练」时，回车可打开当前推荐入口。
- **分科刷新 / Subject refresh**　数据大屏可查看各科数据是否已获取，并切换到选定科目刷新。

### 已知问题

- 暂无新增已知问题。真实账号上的进入训练、切科刷新和壁纸下的卡片观感仍待实测。

## [10.0.0-beta.3] - 2026-11-21

这是「知能行考研数学-增强插件」合并版的第三个公测版本，包含 `10.0.0-beta.2` 以来的训练题复制修复。

### 修复

- **训练题正文 / Training content**　「复制题目」优先提取题干正文，收藏星标不再混入 Markdown。选项只读取正文，未加载或已加载的选项状态图标均不参与题图导出，避免整题复制因空图标报错。
- **公式保留 / Formula preservation**　题目源码节点缺失时，从 MathJax 渲染实例保留原始 TeX。只有 MathML 时正确保留命名算子和下标位置，继续支持 AsciiMath 转换、块公式与真实题图。

### 优化

- **复制回归 / Copy regression**　加入真实选项结构，覆盖状态图标、正文题图、正文缺图或缺失时拒绝复制、视觉顺序及原 DOM 不变。四张训练页快照回放通过，最新故障快照的四个有效选项和 12 条正文 TeX 均保留。
- **报告核对 / Report verification**　真实网页重新导出后，系统 Unicode 剪贴板中的报告中文及 emoji 正常。报告生成和共享复制函数未因本轮训练题修复改变。

### 已知问题

- 暂无新增已知问题。首次只收到一科响应时，仍可在同一标签切换科目并刷新，补齐另一科明细。
- 此前报告乱码样本呈 GBK 被按西文读取的特征，具体中转环节尚未定位。重新导出正常，用户反馈基本正常，本轮未把它标记为已修复问题。

### 验证范围

- DEV 与 Beta.3 封版脚本的完整浏览器回归均已通过，覆盖题目与解析复制、明暗模式、剪贴板降级、快捷键、音效、拖动、报告、图表和跨科缓存。

## [10.0.0-beta.2] - 2026-11-20

这是「知能行考研数学-增强插件」合并版的第二个公测版本，包含从 `10.0.0-beta.1` 以来的修复。

### 修复

- **公测底栏**　修复公测安装误显示 DEV 水印、本地直加载字样和源码修改时间的问题。水印只在开发源码通过 `[DEV]` 调试头加载时显示。
- **版本显示**　公测脚本以 Userscript `@version` 为唯一版本来源，启动日志显示当前安装版本。发布文件不包含开发碎版本号或开发保存时间。

### 已知问题

- 暂无新增已知问题。首次只收到一科响应时，仍可在同一标签切换科目并刷新，补齐另一科明细。

### 验证范围

- Chrome 回放覆盖本地 DEV 调试头、公测安装元数据、无油猴元数据和已封版脚本。合并版完整回归通过。

## [10.0.0-beta.1] - 2026-11-20

本次是**知能行考研数学-增强插件**的首个合并版预发布。一个油猴脚本同时提供页面美化、做题辅助、题目复制、诊断报告和数据图表。以下为上次双脚本预发布（美化 `8.4.1-beta.1`、导出 `11.1.0-beta.1`）以来的更新。

### 安装与回退

- 使用 Tampermonkey 安装 [zhinengx_unified.user.js](https://github.com/winslght/ZhiNengX-plugin/releases/download/v10.0.0-beta.1/zhinengx_unified.user.js)。新版以独立条目安装。启用合并版后，停用独立美化、独立导出及相关本地调试脚本，再刷新知能行。
- 在同一浏览器和站点下沿用已有美化设置与倒计时卡片位置。回退时停用合并版，重新启用原来的两个脚本即可。

### 修复

- **做题快捷键**　恢复数字键及数字小键盘按选项的屏幕顺序选择。回车只触发当前题目的有效操作，隐藏弹窗和无关按钮不会抢走快捷键。
- **复制题目**　纯题目复制复用题目解析的公式转换，把网页的 AsciiMath 转成 LaTeX，保留分式、上下标、块公式和题图。只有可读文本的 KaTeX 节点也可复制。解析按钮继续校验公式完整性，并修复了兼容复制时临时文本框可能残留的问题。
- **倒计时**　首页悬浮卡片支持触屏拖动。做题页倒计时展开后，点击或轻触卡片外立即收起，同时保留手动与闲置收起。
- **章节进步**　「今天」汇总标记为无进步、章节明细却有实际变化时，大屏和报告会显示增量。明确返回空明细时清理旧值，同一周期内继续补齐不同科目的有效数据，换日换周时清理旧周期数据。
- **数据图表**　ECharts 初次加载失败后，再点「数据图表」可以重试。重复点击共用同一次加载。
- **能力明细**　「12月20日」列恢复进度条，真实零值保留空条轮廓，尚未获取的值显示「—」。

### 优化

- **首页入口**　移除「导出报告」和「数据图表」悬停时旧导出器的版本提示。
- **本地回归**　用仓库内的脱敏题卡和合成数据验证快捷键、复制、图表、导出和跨科缓存，跑完整回归无需私人快照或账号 JSON。

### 新增

- **合并版安装入口**　一次安装即可使用美化面板、壁纸、看板娘、倒计时、题目及解析复制、导出报告和数据图表。
- **填空题快速输入**　页面没有输入焦点时，可直接按字母、数字或适用的数学键，将焦点移到答题框并保留首字符。

### 已知问题

- 首次只收到一科响应时，报告可能提示另一科明细尚未获取。可在同一标签切换科目并刷新补齐。
- 题目及解析复制遇到缺少可用源码、且无法从网页渲染结构恢复的公式时，会提示提取失败。

### 验证范围

- Chrome 隔离回归覆盖键盘、复制、图表失败后重试、跨科与跨周期缓存，以及双脚本切换到合并版后的设置保留。真实账号的导出数值尚未逐项核对，其他浏览器与设备的覆盖仍有限。

## [导出器 11.1.0-beta.1 · 美化助手 8.4.1-beta.1] - 2026-11-20

### 修复 / Fixed

- **美化助手**：公测编号提升至 8.4.1-beta.1，从 8.4.0 正式版安装时油猴会按升级处理。Raised the beta version above the 8.4.0 stable release so Tampermonkey treats it as an upgrade.
- **美化助手**：修复答案解析里部分 MathJax SVG / AsciiMath 公式复制后结构丢失的问题。从辅助 MathML 和序列化 MathML 恢复公式，保留显示公式的独立 Markdown 段落、公式内空格和可识别的彩色强调。Restored formula structure, display blocks, TeX spacing and color emphasis in copied solutions.
- **导出器**：修复高数、线代响应轮流到达时互相覆盖，以及缺失值被误显示为 0% 的问题。同一标签页保留各自有效字段，显式 0% 照常显示，从未取得的值显示「—」。Preserved valid per-subject data across partial responses and distinguished missing values from zero.
- **导出器**：区分每日综合刷题与纯综测的题量和正确率，同时单列辅导题量。当天无综测时保留零题量与空正确率。Separated overall practice, mock exams and tutoring statistics.

### 优化 / Improved

- **美化助手**：答案弹窗入口统一为「复制题目及解析」。按钮沿用原生悬停和按压反馈，采用浅橙配色，提示框跟随相邻原生提示的外观和渐入渐出动画。Matched the copy control and animated help tooltip to the solution dialog.
- **导出器**：报告和图表按页面顺序排高数，再排线代。线代依次为行列式与矩阵、秩与向量、线性方程组、特征值、二次型。Markdown 使用章节名称，隐藏内部代号。Aligned topic order with the site and removed internal topic IDs from reports.
- **导出器**：宽窗口的雷达图和每日统计图并排撑满整行，窄窗口上下排列。图高增加至 560px，放大雷达图和标签。章节图加大组间距与分隔线，悬停数值右对齐，白色指标圆点加描边。Improved responsive chart sizing, labels, grouping and tooltip readability.
- **开发维护**：原始 JSON、下载的网页资源、HAR 与本地快照保留在本机。Ignored local captures and downloaded site resources.

### 新增 / Added

- **导出器**：直接从刷新时捕获的 JSON 读取「12月20日」能力值。报告记录响应获取时间，标明沿用缓存的科目，导出时在顶部提示缺失科目。无需逐章展开。Added dated exam ability, capture timestamps, cache indicators and immediate missing-subject notices.
- **导出器**：按实际报告内容判断重复。成功刷新后内容相同会说明已重新获取，连续刷新仍相同时提示可在新的练习或测试后再查看。Added copy freshness and unchanged-data feedback.
- **导出器**：今天、本周、上周各一张章节进步图，按统一横轴展示等级 1–5 和「12月20日」的百分点变化。六种颜色区分指标，图例可交互，数字明细可展开。Added three grouped progress charts with a shared scale, interactive legends and expandable tables.

### 已知问题与验证 / Known issues and verification

- 首次在标签页仅收到一科响应时，其他科目明细可能需要切换科目并刷新才能补齐。未获取的科目会在导出时提示。A first capture may require visiting another subject to complete the report.
- 已用本地响应样本和 Chrome 验证报告、图表及缺失值，并以答案页快照检查公式导出。其他数学科目和不同浏览器的在线表现仍待扩大验证。Verified representative samples in Chrome. Broader subject and browser coverage is pending.

## [8.4.0] - 2026-11-18

### 修复 / Fixed
- 保留能力进度条原生渐变与考研倒计时配色。查看答案确认框不再让做题底栏误变红，答对和答错仍按底栏反馈显示。Preserved native progress and countdown colors and fixed false wrong-answer feedback.
- 恢复训练与复盘弹窗里的题解复制入口，保留 MathJax SVG 中的辅助 MathML，避免公式丢失或重复。Fixed solution copying in training and review, including missing or duplicated MathJax formulas.
- 数字键按屏幕视觉顺序选择选项，回车可提交答案或继续。Number keys follow the visible choice order, and Enter submits or continues.

### 优化 / Improved
- 统一题干和普通选项卡片的毛玻璃效果。训练成功页、「温故知新」「突破口」、账号设置页及「完成测试」弹窗调整了底色和通透度。Aligned glass styling across question cards, transitions, settings and the completion dialog.
- 「复制题目和解析」移到「关闭」左侧，采用同规格的淡橙色按钮。Moved the pale amber copy button to the left of Close.

### 新增 / Added
- 支持将题目与解析一并复制为 Markdown，保留 LaTeX 及题图链接。原题折叠时提示先展开。Added Markdown copying for questions and solutions, with LaTeX and image links.
- 新增本地快照收集器，支持自动连拍、导出离线合集和切换原版及插件视图。Added automatic local capture, offline bundles and original/enhanced views.

### 已知问题 / Known issues
- 解析缺少 TeX 源码且包含暂不支持的 MathML 结构时，复制会提示失败。Unsupported MathML without TeX source still produces a copy error.
- 已通过本地 Chrome 夹具和真实快照提取检查。真实网页上的完整复制流程与复杂题图访问仍待验证。Live end-to-end copying and access to complex question images remain to be tested.

---

## [8.4.0-beta.2] - 2026-11-18

### 修复 / Fixed
- 保留能力进度条的原生渐变和考研倒计时的原有配色。Preserved native ability-bar gradients and countdown colors.
- 打开「想看答案」确认框时，做题底栏不再误变红。答对、答错仍按底栏反馈分别显示绿色、红色。Stopped the reveal-answer dialog from triggering incorrect feedback colors.
- 「题目解析」弹窗在训练和复盘时均可复制题目及解析。保留 MathJax SVG 中的辅助 MathML，原题折叠时提示先展开。Fixed copying from solution dialogs during training and review, including MathJax SVG formula extraction.

### 优化 / Improved
- 未选中的选项卡片与题干共用毛玻璃样式，判题后不再额外变淡。Matched the glass treatment of unselected options and the question card before and after grading.
- 改善训练成功页、「温故知新」、「突破口」、账号设置及「完成测试」弹窗的毛玻璃层次。Refined glass surfaces across training, review and account screens.
- 「复制题目和解析」移至「关闭」左侧，采用同规格的淡橙色按钮。Moved the copy button next to Close and used the same sizing with a pale amber color.

### 新增 / Added
- 新增本地页面快照收集器，支持自动连拍、离线合集及原版和插件效果对照。Added a local snapshot tool for automatic capture, offline bundles and switching between original and enhanced views.

### 已知问题 / Known issues
- 解析中缺少 TeX 源码且使用暂不支持的 MathML 结构时，复制仍会提示失败。Unsupported MathML without TeX source still produces a copy error.
- 已通过本地 Chrome 夹具和真实快照提取检查。真实网页的展开原题及复制全流程、复杂题图访问仍待实测。Live end-to-end copying and access to complex question images remain to be tested.

---

## [10.0.0-beta.4] - 2026-12-02

这是「知能行考研数学-增强插件」合并版的第四个公测版本。

### 修复

- **训练与做题回车 / Training and question Enter actions**　回车按当前弹窗、题卡和训练阶段执行有效操作。成功提示先关闭，再次按键才继续。禁用或被遮挡的按钮不触发。
- **训练题与解析配图 / Question and solution figures**　复制时保留题干、选项和解析旁的有效配图，跳过空占位，保留原有公式格式和选项顺序。
- **过渡界面与能力雷达 / Transition cards and radar chart**　恢复指定训练、复习和综测卡片的毛玻璃。能力雷达保留考纲章节，区分数据缺失和真实零值。

### 优化

- **桌面快捷键提示 / Desktop shortcut hints**　回车提示跟随当前动作，数字键提示按选项的视觉顺序显示。纯触屏模式隐藏提示。

### 新增

- **首页训练快捷入口 / Home training shortcut**　首页选中「训练」时，回车可打开当前推荐入口。
- **分科刷新 / Subject refresh**　数据大屏可查看各科数据是否已获取，并切换到选定科目刷新。

### 已知问题

- 暂无新增已知问题。真实账号上的进入训练、切科刷新和壁纸下的卡片观感仍待实测。

## [10.0.0-beta.3] - 2026-11-21

这是「知能行考研数学-增强插件」合并版的第三个公测版本，包含 `10.0.0-beta.2` 以来的训练题复制修复。

### 修复

- **训练题正文 / Training content**　「复制题目」优先提取题干正文，收藏星标不再混入 Markdown。选项只读取正文，未加载或已加载的选项状态图标均不参与题图导出，避免整题复制因空图标报错。
- **公式保留 / Formula preservation**　题目源码节点缺失时，从 MathJax 渲染实例保留原始 TeX。只有 MathML 时正确保留命名算子和下标位置，继续支持 AsciiMath 转换、块公式与真实题图。

### 优化

- **复制回归 / Copy regression**　加入真实选项结构，覆盖状态图标、正文题图、正文缺图或缺失时拒绝复制、视觉顺序及原 DOM 不变。四张训练页快照回放通过，最新故障快照的四个有效选项和 12 条正文 TeX 均保留。
- **报告核对 / Report verification**　真实网页重新导出后，系统 Unicode 剪贴板中的报告中文及 emoji 正常。报告生成和共享复制函数未因本轮训练题修复改变。

### 已知问题

- 暂无新增已知问题。首次只收到一科响应时，仍可在同一标签切换科目并刷新，补齐另一科明细。
- 此前报告乱码样本呈 GBK 被按西文读取的特征，具体中转环节尚未定位。重新导出正常，用户反馈基本正常，本轮未把它标记为已修复问题。

### 验证范围

- DEV 与 Beta.3 封版脚本的完整浏览器回归均已通过，覆盖题目与解析复制、明暗模式、剪贴板降级、快捷键、音效、拖动、报告、图表和跨科缓存。

## [10.0.0-beta.2] - 2026-11-20

这是「知能行考研数学-增强插件」合并版的第二个公测版本，包含从 `10.0.0-beta.1` 以来的修复。

### 修复

- **公测底栏**　修复公测安装误显示 DEV 水印、本地直加载字样和源码修改时间的问题。水印只在开发源码通过 `[DEV]` 调试头加载时显示。
- **版本显示**　公测脚本以 Userscript `@version` 为唯一版本来源，启动日志显示当前安装版本。发布文件不包含开发碎版本号或开发保存时间。

### 已知问题

- 暂无新增已知问题。首次只收到一科响应时，仍可在同一标签切换科目并刷新，补齐另一科明细。

### 验证范围

- Chrome 回放覆盖本地 DEV 调试头、公测安装元数据、无油猴元数据和已封版脚本。合并版完整回归通过。

## [10.0.0-beta.1] - 2026-11-20

本次是**知能行考研数学-增强插件**的首个合并版预发布。一个油猴脚本同时提供页面美化、做题辅助、题目复制、诊断报告和数据图表。以下为上次双脚本预发布（美化 `8.4.1-beta.1`、导出 `11.1.0-beta.1`）以来的更新。

### 安装与回退

- 使用 Tampermonkey 安装 [zhinengx_unified.user.js](https://github.com/winslght/ZhiNengX-plugin/releases/download/v10.0.0-beta.1/zhinengx_unified.user.js)。新版以独立条目安装。启用合并版后，停用独立美化、独立导出及相关本地调试脚本，再刷新知能行。
- 在同一浏览器和站点下沿用已有美化设置与倒计时卡片位置。回退时停用合并版，重新启用原来的两个脚本即可。

### 修复

- **做题快捷键**　恢复数字键及数字小键盘按选项的屏幕顺序选择。回车只触发当前题目的有效操作，隐藏弹窗和无关按钮不会抢走快捷键。
- **复制题目**　纯题目复制复用题目解析的公式转换，把网页的 AsciiMath 转成 LaTeX，保留分式、上下标、块公式和题图。只有可读文本的 KaTeX 节点也可复制。解析按钮继续校验公式完整性，并修复了兼容复制时临时文本框可能残留的问题。
- **倒计时**　首页悬浮卡片支持触屏拖动。做题页倒计时展开后，点击或轻触卡片外立即收起，同时保留手动与闲置收起。
- **章节进步**　「今天」汇总标记为无进步、章节明细却有实际变化时，大屏和报告会显示增量。明确返回空明细时清理旧值，同一周期内继续补齐不同科目的有效数据，换日换周时清理旧周期数据。
- **数据图表**　ECharts 初次加载失败后，再点「数据图表」可以重试。重复点击共用同一次加载。
- **能力明细**　「12月20日」列恢复进度条，真实零值保留空条轮廓，尚未获取的值显示「—」。

### 优化

- **首页入口**　移除「导出报告」和「数据图表」悬停时旧导出器的版本提示。
- **本地回归**　用仓库内的脱敏题卡和合成数据验证快捷键、复制、图表、导出和跨科缓存，跑完整回归无需私人快照或账号 JSON。

### 新增

- **合并版安装入口**　一次安装即可使用美化面板、壁纸、看板娘、倒计时、题目及解析复制、导出报告和数据图表。
- **填空题快速输入**　页面没有输入焦点时，可直接按字母、数字或适用的数学键，将焦点移到答题框并保留首字符。

### 已知问题

- 首次只收到一科响应时，报告可能提示另一科明细尚未获取。可在同一标签切换科目并刷新补齐。
- 题目及解析复制遇到缺少可用源码、且无法从网页渲染结构恢复的公式时，会提示提取失败。

### 验证范围

- Chrome 隔离回归覆盖键盘、复制、图表失败后重试、跨科与跨周期缓存，以及双脚本切换到合并版后的设置保留。真实账号的导出数值尚未逐项核对，其他浏览器与设备的覆盖仍有限。

## [导出器 11.1.0-beta.1 · 美化助手 8.4.1-beta.1] - 2026-11-20

### 修复 / Fixed

- **美化助手**：公测编号提升至 8.4.1-beta.1，从 8.4.0 正式版安装时油猴会按升级处理。Raised the beta version above the 8.4.0 stable release so Tampermonkey treats it as an upgrade.
- **美化助手**：修复答案解析里部分 MathJax SVG / AsciiMath 公式复制后结构丢失的问题。从辅助 MathML 和序列化 MathML 恢复公式，保留显示公式的独立 Markdown 段落、公式内空格和可识别的彩色强调。Restored formula structure, display blocks, TeX spacing and color emphasis in copied solutions.
- **导出器**：修复高数、线代响应轮流到达时互相覆盖，以及缺失值被误显示为 0% 的问题。同一标签页保留各自有效字段，显式 0% 照常显示，从未取得的值显示「—」。Preserved valid per-subject data across partial responses and distinguished missing values from zero.
- **导出器**：区分每日综合刷题与纯综测的题量和正确率，同时单列辅导题量。当天无综测时保留零题量与空正确率。Separated overall practice, mock exams and tutoring statistics.

### 优化 / Improved

- **美化助手**：答案弹窗入口统一为「复制题目及解析」。按钮沿用原生悬停和按压反馈，采用浅橙配色，提示框跟随相邻原生提示的外观和渐入渐出动画。Matched the copy control and animated help tooltip to the solution dialog.
- **导出器**：报告和图表按页面顺序排高数，再排线代。线代依次为行列式与矩阵、秩与向量、线性方程组、特征值、二次型。Markdown 使用章节名称，隐藏内部代号。Aligned topic order with the site and removed internal topic IDs from reports.
- **导出器**：宽窗口的雷达图和每日统计图并排撑满整行，窄窗口上下排列。图高增加至 560px，放大雷达图和标签。章节图加大组间距与分隔线，悬停数值右对齐，白色指标圆点加描边。Improved responsive chart sizing, labels, grouping and tooltip readability.
- **开发维护**：原始 JSON、下载的网页资源、HAR 与本地快照保留在本机。Ignored local captures and downloaded site resources.

### 新增 / Added

- **导出器**：直接从刷新时捕获的 JSON 读取「12月20日」能力值。报告记录响应获取时间，标明沿用缓存的科目，导出时在顶部提示缺失科目。无需逐章展开。Added dated exam ability, capture timestamps, cache indicators and immediate missing-subject notices.
- **导出器**：按实际报告内容判断重复。成功刷新后内容相同会说明已重新获取，连续刷新仍相同时提示可在新的练习或测试后再查看。Added copy freshness and unchanged-data feedback.
- **导出器**：今天、本周、上周各一张章节进步图，按统一横轴展示等级 1–5 和「12月20日」的百分点变化。六种颜色区分指标，图例可交互，数字明细可展开。Added three grouped progress charts with a shared scale, interactive legends and expandable tables.

### 已知问题与验证 / Known issues and verification

- 首次在标签页仅收到一科响应时，其他科目明细可能需要切换科目并刷新才能补齐。未获取的科目会在导出时提示。A first capture may require visiting another subject to complete the report.
- 已用本地响应样本和 Chrome 验证报告、图表及缺失值，并以答案页快照检查公式导出。其他数学科目和不同浏览器的在线表现仍待扩大验证。Verified representative samples in Chrome. Broader subject and browser coverage is pending.

---

## [8.4.0-beta.2] - 2026-11-18

### 修复 / Fixed
- 保留能力进度条的原生渐变和考研倒计时的原有配色。Preserved native ability-bar gradients and countdown colors.
- 打开「想看答案」确认框时，做题底栏不再误变红。答对、答错仍按底栏反馈分别显示绿色、红色。Stopped the reveal-answer dialog from triggering incorrect feedback colors.
- 「题目解析」弹窗在训练和复盘时均可复制题目及解析。保留 MathJax SVG 中的辅助 MathML，原题折叠时提示先展开。Fixed copying from solution dialogs during training and review, including MathJax SVG formula extraction.

### 优化 / Improved
- 未选中的选项卡片与题干共用毛玻璃样式，判题后不再额外变淡。Matched the glass treatment of unselected options and the question card before and after grading.
- 改善训练成功页、「温故知新」、「突破口」、账号设置及「完成测试」弹窗的毛玻璃层次。Refined glass surfaces across training, review and account screens.
- 「复制题目和解析」移至「关闭」左侧，采用同规格的淡橙色按钮。Moved the copy button next to Close and used the same sizing with a pale amber color.

### 新增 / Added
- 新增本地页面快照收集器，支持自动连拍、离线合集及原版和插件效果对照。Added a local snapshot tool for automatic capture, offline bundles and switching between original and enhanced views.

### 已知问题 / Known issues
- 解析中缺少 TeX 源码且使用暂不支持的 MathML 结构时，复制仍会提示失败。Unsupported MathML without TeX source still produces a copy error.
- 已通过本地 Chrome 夹具和真实快照提取检查。真实网页的展开原题及复制全流程、复杂题图访问仍待实测。Live end-to-end copying and access to complex question images remain to be tested.

---

## [8.4.0-beta.1] - 2026-11-16

### 知能行 UI 视觉美化与考研助手 (Beautifier)
- **Feat / 新增**：训练页“查看原题”弹窗增加“复制题目和解析”，按 Markdown 章节输出，并复用三级剪贴板降级机制。
- **Feat / 新增**：新入口支持 TeX 源码、基础 MathML 结构、解析换行及 Markdown 题图链接；不支持的公式结构或缺失内容会提示失败。
- **Compatibility / 兼容**：基于 8.3.0-beta.2，保留原“复制题目”算法、快捷键及视觉修复；Exporter 版本不变。
- **Credits / 致谢**：解析提取功能参考玄鸟墨色提供的 MIT 许可组件，集成时重新组织了弹窗定位与复制流程。
- **Validation / 验证**：提供本地浏览器模拟夹具；真实知能行页面、图片访问权限及复杂公式仍需实机回归，本记录不代表已公开发布。

---

## 🚀 [8.3.0-beta.2] - 2026-11-16

### 🎨 知能行 UI 视觉美化与考研助手 (Beautifier)
- 恢复选择题按视觉顺序使用数字键选择，以及回车提交和继续流程。
- 调整训练进度条和阶段过渡卡片的毛玻璃呈现。
- 这是独立美化的历史记录。合并版现状见[路线图](docs/ROADMAP_AND_ISSUES.md)。

---

## 🚀 [8.3.0-beta.1] - 2026-07-29

### 🎨 知能行 UI 视觉美化与考研助手 (Beautifier)
- **Feat (新增功能)**:
  - **题目一键纯净复制**：做题页面新增 `📋 复制题目` 按钮，一键快速提取题干与选项，方便整理错题与复习笔记。
  - **做题端倒计时胶囊与自由拖拽**：做题顶栏新增极简倒计时胶囊，悬浮不占地方；支持随时点击展开大卡片、屏幕自由拖拽，并能自动记住您习惯停放的位置。
  - **萌系看板娘秒级加载与个性化控制**：优化看板娘加载速度，支持复用本地缓存；新增设置面板，壁纸和看板娘开关一键随心掌控。
- **Fix (修复内容)**:
  - **快捷键体验修复**：修复了部分题型下数字键 `1`~`5` 选不上答案的问题，并解决了在弹窗或非做题页面下误触快捷键的隐患。
  - **答案反馈与卡顿修复**：修复了提交答案后题目内部分代码块颜色被误擦除的问题；消除了后台重复刷新的隐患，长时间做题更流畅不卡顿。
- **Perf (优化内容)**:
  - **全站毛玻璃质感升级**：全面提升界面通透度与层次感，无论是复习提要还是大屏面板都更加晶莹好看，同时完美展现您的自定义背景壁纸。
  - **顶栏细节美化**：重新对齐了做题顶栏倒计时胶囊内的文字与数字排版，视觉呈现更加精细美观。

---

## 独立版历史开发记录与当时的规划

### 🧪 本地开发碎版本履历 (Dev History)
- **Beautifier v8.4.0-dev.1.7 至 v8.4.0-dev.1.12** (2026-11-18)
  - **修复**：判题后普通选项不再额外变淡，与题干保持同样的毛玻璃叠加效果。点击「想看答案」时，确认框的「再试一次」不再让做题底栏误变红。
  - **修复**：识别真实「题目解析」弹窗，训练结束后的复盘也能复制题目和解析。MathJax SVG 内的辅助 MathML 不再随视觉节点被删掉，原题折叠时提示先展开。
  - **优化**：「复制题目和解析」移到「关闭」左边，使用同规格的淡橙色按钮。账号设置页加半透明底板，「温故知新」和「突破口」的正文与操作栏共用各自外层的毛玻璃。
  - **已知问题**：解析中没有 TeX 源码且包含暂不支持的 MathML 结构时，复制会提示失败。真实网页中展开原题后的完整复制流程仍待实测。
- **Beautifier v8.4.0-dev.1.1 至 v8.4.0-dev.1.6** (2026-11-18):
  - 限定训练进度条识别范围，保留能力条的原生渐变和倒计时组件的配色。
  - 恢复训练成功页毛玻璃，让“休息一下 / 继续”横栏与上方面板共用一层背景。
  - 提高“完成测试”提示卡片的通透度，让未选中的选择题选项与题干使用同款毛玻璃。
  - 本地直加载底栏显示 DEV 碎版本和源码修改时间，便于核对当前测试版本。
  - 新增页面快照收集器，支持自动连拍、离线合集及原版和插件效果对照。实际采集的快照留在本地。
- **Beautifier v8.3.0-dev.5** (2026-07-29):
  - **Refactored**: 单题倒计时视觉重构：保持顶栏原有背景，不给数字追加新背景盒；字号对齐旁边的“反馈”、“退出”按钮；数字采用高亮红色 `#ef4444` 加粗，并注入 `tabular-nums` 及 `ui-monospace` 代码等宽字体（秒数跳动零抖动）；倒计时少于 3 分钟（< 180 秒）时自动开启平稳常亮式字体边缘红光高亮 (`text-shadow`)，彻底取消闪烁/呼吸脉冲动画。
- **Beautifier v8.3.0-dev.4** (2026-07-29):
  - **Refactored**: 选择题 1-5 快捷键重构：重构 `getSortedChoiceOptions` 增加做题卡片作用域限定 (Card Scoping)，过滤非题目假选项，基于 `getBoundingClientRect()` 实现 `top` 升序与 `left` 辅助双轴空间排序算法，数字键按当前屏幕上的选项顺序映射。
  - **Refactored**: 做题端倒计时胶囊 UI 排版重构：收缩态上层采用单水平线展示 `🔥 N天` 与 `今日剩余 XhYm` 明确文本，彻底消除像钟表时刻的认知歧义；底端全面恢复 3px 柔光蓝调晶莹进度条，与 `📋 复制题目` 按钮 176px 完美同框并列对齐。
  - **Refactored**: 工具栏响应式布局和切题后的加载逻辑调整。解绑死板 `135px` 硬编码限制为自适应 flex 容器，注入 `@media (max-width: 600px)` 手机端和平板竖屏适配规则（按钮 5:5 弹性等分、响应式字号），废弃 `requestIdleCallback` 全面换用 16ms `requestAnimationFrame` + React 异步补打锁。
- **Beautifier v8.3.0-dev.3** (2026-07-29):
  - **Refactored**: 看板娘 `waifu-toggle` 原版底层机制：彻底废弃 CSS 遮罩代码，使用 `MutationObserver` 结合 `element.remove()` 从 DOM 树中物理彻底销毁节点；退场与进场沿用原版 `waifu.css` 内置的 `bottom: -1000px` 与 `bottom: 0` 0.5s 平滑动画。
  - **Added**: 看板娘 IndexedDB 离线 Blob 缓存引擎 (`ZnxIndexedDBCache`)：首次下载自动存入 `znx_waifu_cache`，后续可从 IndexedDB 读取已缓存的资源。彻底删除了旧版 8 秒定时器与频繁网络轮询重试。
  - **Refactored**: 题目一键复制模块：贯彻 Clean Architecture 原则 #7，彻底废弃长串字符串黑名单正则，升级为正向 DOM 节点靶向提取 (`ProblemItemElement` 题干 + `choiceButton` 选项)，缩小提取范围，避免混入倒计时胶囊和辅助按钮。
- **Beautifier v8.3.0-dev.2** (2026-07-29):
  - **Added**: 恢复主导航栏【美化面板】Tab 入口（`modulePageTabs美化`），提供 Glassmorphism 控制面板统一管理 Live2D 看板娘与 ACG 壁纸开关。
- **Beautifier v8.2.0-dev.1** (2026-07-27):
  - **Fixed**: 修复 `setupKeyboardShortcutsHandler` 中的致命 `ReferenceError: targetOption is not defined` 异常与缺失 `}` 导致的 `SyntaxError` 阻断级 Bug。
  - **Fixed**: 提前 `isCurrentlyInInput` 输入框判定顺序，防止主观题 `TEXTAREA` 多行换行与富文本框 `role="textbox"` 按回车被错误劫持为“提交答案”。
  - **Added**: 解析知能行真实 DOM (`#choiceButtonA~E`)，精准绑定数字键 `1~5` 到选择题选项 A-E。
  - **Reverted**: 彻底撤回 ESC/Space 快捷键与输入框虚空索敌对焦逻辑，仅保留极速 1~5 数字键秒选与 Enter 回车提交。

### 当时的架构计划
- **Beautifier 回车键 Primary Action 智能代理**：由文本白名单检索升级为基于 Material-UI 主色类 (`containedPrimary`) 与卡片右下角物理位置识别，确保盲操覆盖阶段过渡界面。
- **Beautifier 选择题 1-5 快捷键映射重构**：由字母 ID 硬编码绑定升级为 DOM 屏幕物理纵向坐标 (`getBoundingClientRect().top`) 动态排序绑定，彻底解决知能行打乱选项顺序导致的 1-5 键位错位痛点。
- **Beautifier 题目复制引擎重构**：将题目复制从“全量卡片克隆+正则洗涤”升级为“题干与选项源头靶向提取”架构，彻底解决倒计时胶囊文本泄露与空行多余问题。
- **Beautifier 暗色过渡卡片毛玻璃覆盖**：扩充 CSS 匹配选择器，覆盖 `#212529` 等暗色行内背景节点，赋予全流程通透视觉。
- **ZhiNengX Unified Engine v8.3.0 / v11.1.0 目标**：全量合并 Beautifier 与 Exporter 两个脚本，去除冗余共享组件并实现轻量化模块架构。

---

## 🧪 专版公测 (Beta Branches)

### 📌 [v8.2.0-beta.4.1] - 2026-07-28 (Beta 公测版)
> **本版主要动机**：在 8.2.0-beta.4 基础上新增右下角轻量级 ACG 壁纸显隐开关与状态记忆。

#### 🎨 知能行 UI 视觉美化与考研助手 (ZhiNengX Beautifier)
- **Added**: 新增右下角浮动开关 `🖼️ 壁纸 [ON/OFF]`，支持随时一键开启/关闭 ACG 背景壁纸。
- **Added**: 壁纸显隐状态自动持久化至 `localStorage` (`znx_wallpaper_enabled`)。
- **Added**: 开关面板适配 Glassmorphism 2.0 及 Dark Reader 浅色/深色主题。

### 📌 [v8.2.0-beta.4] - 2026-07-27 (Beta 公测版)
> **本版主要动机**：全量发布做题端倒计时晶莹收纳胶囊、Glassmorphism 2.0 材质统一下沉、Live2D 动态金句与进度条全防护。

#### 🎨 知能行 UI 视觉美化与考研助手 (ZhiNengX Beautifier)
- **Refactored**: 重构考研倒计时布局：主页展开 260px 经典卡片；做题界面（`znx-doing-questions`）收纳为题目顶部与复制按钮协排的 `🔥 距考研 145天 · 今日 05:22` 晶莹胶囊，5 秒无操作自动收回。
- **Style**: 统一 Glassmorphism 2.0 材质：高透光渐变、高斯模糊 (`blur(12px)`)、`20px` 圆角胶囊形态与顶边内光，与 `📋 复制题目` 按钮并列居左对齐。
- **Added**: 看板娘考研精炼金句与做题交互提示（鼠标悬停提交/查看题解/输入框时触发提示）。
- **Fixed**: 修复对话框/成就卡片内的等级进度条 (`MuiLinearProgress`) 被毛玻璃图层误覆盖消隐问题，设置最高优先级保真防护。
- **Fixed**: 强化 Live2D 看板娘 Canvas 实体画面双重校验与破损节点自动擦除轮换。

### 📌 [v8.2.0-beta.3] - 2026-07-27 (Beta 公测版)
> **本版主要动机**：全量发布**`📋 一键复制原排版题目 (Markdown + LaTeX)`** 核心功能。

#### 🎨 知能行 UI 视觉美化与考研助手 (ZhiNengX Beautifier)
- **Added**: 新增 `📋 复制题目` 按钮组件，纯粹提取当前题目全文与格式。
- **Added**: 提纯 KaTeX 与 MathJax v2.7 (SVG/TeX/MathML) 源码，行内公式输出为 `$ ... $`，块级公式输出为 `$$ ... $$`。
- **Added**: 三级降级剪贴板架构 (`navigator.clipboard` ➔ `execCommand` ➔ `Glassmorphism Modal` 弹框)，严格遵循 `@grant none` 沙盒安全机制。
- **Added**: 针对无标号选项自动补充 `A. `, `B. `, `C. `, `D. `, `E. ` 标号前缀，剔除假选项与做题提示，纯正则二次强洗擦除 UI 杂质。

### 📌 [v8.2.0-beta.1 / v11.0.1-beta.1] - 2026-07-26 (Beta 公测版)
> **本版主要动机**：全量修复三大已知 BUG（Live2D 容灾重试、导出报告卡死、倒计时精度）并发布公测。

#### ✨ 变更明细 (Changes)
- **Fixed (Beautifier)**: 修复由于 CDN 网络波动/超时导致 Live2D 看板娘加载失败后彻底消失的问题，引入多 CDN 容灾轮询（Fastly / Primary / TestingCF）与 8s DOM 健康重试 Guard。
- **Fixed (Beautifier)**: 优化考研倒计时面板，“本周剩余”与“本月剩余”全面升级为 1 位小数精准动态天数（如周日显示 `0.1 天`），消除原本周日显示 `0 天` 的断层尴尬感。
- **Fixed (Exporter)**: 彻底修复点击“导出报告”时因 `rates[0]` 等空指针异常与 `MATH2_EXCLUDE_KEYS` 变量未定义导致按钮卡死在“生成中...”的 Major BUG。
- **Added (Exporter)**: 增加全链路 `try-catch-finally` 防线与三级剪贴板降级机制 (`GM_setClipboard` -> `navigator.clipboard` -> 原生 `prompt()` 弹框）。

---

### 🔮 计划新增功能 (Planned Features)
- [ ] **【Beautifier】** 新增自定义背景图片 URL 替换输入框与模糊度独立微调。
- [ ] **【Exporter】** 增加各章节“做对/做错/重做”详细题目列表折叠树。

### 🛠️ 计划修复问题 (Planned Fixes)
- [ ] **【Beautifier】** 修复小分辨率屏幕下，顶部侧边栏折叠按钮偶发被毛玻璃边框遮挡的问题。
- [ ] **【Exporter】** 修复在极少数数三账户下，极值计算子模块得分百分比显示为 NaN 的边界异常。

---

## 🎨 知能行 UI 视觉美化与考研助手 (ZhiNengX Beautifier)

### 📌 [v8.2.1] - 2026-07-25
> **本版解决的前版 (v8.2.0) 痛点与修复动机**：
> v8.2.0 在引入毛玻璃染色的同时，由于样式选择器作用域过宽，导致做题卡片与弹窗对话框（Dialogs）偶发出现非预期的红绿背景染色（染色误伤），且突破口等级进度条存在被误填充满的情况。v8.2.1 旨在精确隔离作用域，将反馈颜色限制在底栏，并测试 Webhook 自动推送。

#### ✨ 变更明细 (Changes)
- **Fixed**: 修复突破口等级进度条（Progress Fill）在弹窗与卡片中被背景颜色填满的问题。
- **Fixed**: 优化感应染色 Selector，防止翡翠绿/红宝石毛玻璃染色误伤题目卡片与对话框 Popups。
- **Changed**: 优化 Webhook 推送元数据以支持 GreasyFork 自动同步。

#### ⚠️ 当前版本已知 BUG & 规避方案 (Known Issues in v8.2.1)
| BUG ID | 问题描述 | 影响组件 | 严重程度 | 临时规避方案 (Workaround) | 预计修复版本 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ISSUE-B01` | 小屏幕分辨率（<1280px）下，悬浮倒计时字体可能略微拥挤 | 考研倒计时 | 低 (P2) | 在控制面板中稍微调大透明度，提高文字辨识度 | v8.3.0 |
| `ISSUE-B02` | 开启某些极端第三方 Dark Reader 自定义 CSS 时，背景透明度可能偶发偏高 | 暗色模式联动 | 低 (P2) | 建议将 Dark Reader 保持为默认“动态”模式 | v8.3.0 |

---

### 📌 [v8.2.0] - 2026-07-25
> **本版修复动机**：解决高分屏下底栏交互反馈不明显的问题，并对三段式进度条施加硬性样式防护。

#### ✨ 变更明细 (Changes)
- **Added**: 引入做对/做错动态水波纹毛玻璃感应反馈（绿宝石/红宝石特效）。
- **Fixed**: 恢复弹窗中进度条的显示填充度。

---

### 📌 [v8.1.0] - 2026-07-25
> **本版修复动机**：用户反映手动点击“下一题/提交”效率较低，且自动点击功能容易在做错时误触发。

#### ✨ 变更明细 (Changes)
- **Added**: 新增键盘 `Enter` 快捷键，可直接触发“提交答案”、“继续”及“下一题”。
- **Removed**: 移除容易造成误操作的 `autoClickNextButton` 自动点击机制。

---

### 📌 [v8.0.0] - 2026-07-25
> **本版修复动机**：里程碑重构版本，全面升级毛玻璃架构与参数调节面板。

#### ✨ 变更明细 (Changes)
- **Refactored**: 彻底重构 UI 样式层，推出全新可调悬浮参数面板。
- **Added**: 支持 6 组参数（毛玻璃透明度、模糊度、遮光倍率等）实时本地存储。

---

## 📊 知能行通用诊断报告与数据大屏导出器 (ZhiNengX Exporter)

### 📌 [v11.0.1] - 2026-07-25
> **本版解决的前版 (v10.x) 痛点与修复动机**：
> 旧版本导出器仅针对数学一考纲，导致数学二与数学三考生的考纲模块匹配错位或数据缺失。v11.0.1 彻底重构了数据过滤器，实现自动感应数一/数二/数三全模块。

#### ✨ 变更明细 (Changes)
- **Added**: 自动感应并识别数学一、数学二、数学三考纲分类。
- **Added**: ECharts 3D 能力雷达图与做题趋势全景数据大屏。
- **Added**: 一键复制纯净 Markdown 诊断报告（含 L1~L5 五级熟练度矩阵与重计算错误归因）。

#### ⚠️ 当前版本已知 BUG & 规避方案 (Known Issues in v11.0.1)
| BUG ID | 问题描述 | 影响组件 | 严重程度 | 临时规避方案 (Workaround) | 预计修复版本 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ISSUE-E01` | 在未生成任何做题数据的新注册账号上，雷达图可能呈现空白 | ECharts 大屏 | 低 (P2) | 至少完成 10 道题目练习后再点击导出诊断报告 | v11.1.0 |

---
