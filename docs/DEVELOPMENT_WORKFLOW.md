# ZhiNengX 本地调试与发版

此页是 Unified 调试和封版的操作入口。分支、版本和 DEV 保存规则见[分支规范](GIT_FLOW_SPECIFICATION.md)。

## 本地开发

在仓库根目录执行以下命令。Node.js 版本见 [`.node-version`](../zhinengx-unified/.node-version)。

```powershell
cd zhinengx-unified
npm ci
npm run watch
```

在修改 `src/` 或 `dev-build.json` 后，watch 会更新 `dist/ZhiNengX.user.js`。本地存根沿用安装文件的匹配域名与注入时机。把下面的文件 URL 换为实际绝对路径，路径内的空格写成 `%20`。

```javascript
// ==UserScript==
// @name         [DEV] 知能行合并版本地调试
// @namespace    http://tampermonkey.net/
// @version      1
// @match        *://*.bestzixue.com/*
// @match        *://*.zhinengxing.com/*
// @run-at       document-start
// @grant        none
// @require      file:///path/to/ZhiNengX/zhinengx-unified/dist/ZhiNengX.user.js
// ==/UserScript==
```

给 Tampermonkey 开启「允许访问文件网址」，在调试时仅启用当前存根。底栏从构建文件读取 DEV 版本和保存时间。也可以执行 `npm run build` 和 `node serve.cjs`，在 [本机安装入口](http://127.0.0.1:18767/ZhiNengX.user.js) 直接安装。检查首屏注入时机时使用直接安装。

### 验证与保存

从 `zhinengx-unified` 执行 `npm test` 构建 DEV 并运行本机 Chrome 离线回归。记录浏览器直接安装、真实账号或脚本管理器验证的实际结果。满足[DEV 保存规则](GIT_FLOW_SPECIFICATION.md#dev-保存)后再打本地标签。

## 封版与发版

以下步骤对应本地 `develop` 的模块化工作流。当前远端发行和公测状态见[路线图](ROADMAP_AND_ISSUES.md)。

1. 核对工作区和暂存区，确认已验收的来源提交。公测的目标分支为 `beta`，正式发布为 `main`。从仓库根目录合并，替换下方占位符。旧安装文件发生冲突时，用本次封版的构建产物解决。

   ```text
   git switch <目标分支>
   git merge --no-ff --no-commit <已验收的来源提交>
   ```
2. 从 `zhinengx-unified` 执行 `npm ci`，再用对应命令生成候选。默认分支已包含构建工作流后，也可以在 GitHub Actions 的 **Build Unified userscript** 选择对应分支和渠道，填入版本号，下载验收后的 Artifact。

   | 渠道 | 本地构建示例 |
   | --- | --- |
   | `beta` | `npm run build -- --channel beta --version 10.0.1-beta.1` |
   | `main` | `npm run build -- --channel stable --version 10.0.1` |

3. 对候选执行 `node --check dist/ZhiNengX.user.js` 和 `npm run test:built`，并在浏览器验收安装、旧版升级和首屏采集。把验收后的 `dist/ZhiNengX.user.js` 复制到该目录的 `ZhiNengX.user.js`，连同 `CHANGELOG.md` 提交。生成的文件头保留正式安装身份，更新地址指向当前渠道原有的 Raw 路径。发布构建会清除 DEV 元数据。
4. 给封版提交打版本标签，先推送封版分支，再推送标签。**原 Raw 安装地址在分支推送时立即更新，候选须在推送前验收。** [分支构建工作流](../.github/workflows/build-unified.yml)会按其路径过滤条件运行，重新构建并比对封版文件。
5. [发布工作流](../.github/workflows/release-unified.yml)从标签检出，检查分支归属，复建并比对字节，然后跑回归、上传资产。Beta 标记为预发布。发布后分别核对远端标签、Raw 文件脚本头和 GitHub Release 的发布状态及资产。

首次从模块化源码发布 Beta 时，默认分支可能还没有新的手动构建工作流，直接用第 2 步的本地命令即可。具体合并规范见 [Git 分支与版本流转](GIT_FLOW_SPECIFICATION.md)。
