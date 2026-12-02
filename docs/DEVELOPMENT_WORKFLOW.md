# 🛠️ ZhiNengX 本地开发调试与规范化发版 SOP

本文档详细介绍了如何使用 **Tampermonkey 本地 `file://` 直加载机制** 实现 **0 次 Git Push 免频繁提交秒级调试**，以及如何规范地进行语义化版本发布。

---

## ⚡ 1. 油猴本地 `file://` 免 Push 秒级调试 (极速开发配置)

通过此机制，在 IDE (如 VSCode) 中修改脚本代码并按 `Ctrl + S` 保存后，无需运行任何 Git 操作，直接刷新浏览器页面即可实时预览最新代码效果。

### 步骤 A：开启 Tampermonkey 权限
1. 打开 Chrome / Edge / Firefox 的扩展程序管理页面 (`chrome://extensions/`)。
2. 找到 **Tampermonkey (油猴)** 插件，点击 **“详细信息” (Details)**。
3. 勾选 **“允许访问文件网址” (Allow access to file URLs)**。

### 步骤 B：在 Tampermonkey 中安装本地开发存根脚本
1. 点击油猴图标 -> **添加新脚本**。
2. 将以下 5 行存根代码复制并保存：

```javascript
// ==UserScript==
// @name         [DEV] 知能行美化助手 (本地开发调试)
// @namespace    http://tampermonkey.net/
// @version      8.1.0.dev
// @description  本地秒级调试存根脚本 - 无需 Push，IDE 保存即刷新生效
// @match        *://*.bestzixue.com/*
// @match        *://*.zhinengxing.com/*
// @require      file:///path/to/your/ZhiNengX/zhinengx-beautifier/zhinengx_beautifier.user.js
// ==/UserScript==
```

> 💡 **提示**：如果在关闭生产版插件的同时开启此 `[DEV]` 存根脚本，你对 `zhinengx-beautifier/zhinengx_beautifier.user.js` 的任何代码修改，在浏览器刷新后均能秒级生效！

---

## 🌿 2. 分支流转

| 版本 | 开发 | 公测 | 正式发布 |
| --- | --- | --- | --- |
| 独立美化与导出 | `develop` | `beta` | `main` |
| 合并版 | `master` | `master-beta` | `main` |

功能与修复在对应开发分支提交。验证后合入对应公测分支，在公测分支封版。公测通过后，把已验收的提交合入 `main`，在 `main` 封正式版。线上急修走同一条路径。

---

## 🚀 3. 发版步骤

1. 确认本次发布范围和已经验收的来源提交。公测来源是对应开发分支，正式版来源是对应公测分支。
2. 切到目标分支并合入该提交。只更新本次发布涉及的脚本 `@version` 与 `CHANGELOG.md`。合并版发布时将 `DEV_BUILD` 置为 `null`。
3. 在目标分支复测，用双语信息提交封版改动，为封版提交打对应版本标签。正式版如需归档，在发布前从 `main` 保存快照。
4. 发布目标分支、对应标签和本次发行资产。发版分支上的版本号与封版改动留在对应发布渠道，DEV 版本和调试配置留在开发分支。

具体合并示例见 [Git 分支与版本流转规范](GIT_FLOW_SPECIFICATION.md)。
