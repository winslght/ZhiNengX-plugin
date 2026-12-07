# ZhiNengX 本地调试与发版

合并版在 `develop` 开发、在 `beta` 公测、在 `main` 发正式版。独立美化、独立导出和快照采集继续各自运行。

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

从 `zhinengx-unified` 执行 `npm test`，以本机 Chrome 验证实际构建文件。保存一次 DEV 迭代时同步递增 `dev-build.json` 中的版本、更新保存时间，按项目规范创建双语提交和同名本地附注标签。

## 封版与发版

1. 把已验收的来源提交合入对应渠道，公测从 `develop` 进入 `beta`，正式版从 `beta` 进入 `main`。在合并提交时处理旧的安装文件冲突，用这次封版的构建结果解决。
2. 从 `zhinengx-unified` 用对应命令生成候选。默认分支已包含构建工作流后，也可以在 GitHub Actions 的 **Build Unified userscript** 选择对应分支和渠道，填入版本号，下载验收后的 Artifact。

   | 渠道 | 本地构建示例 |
   | --- | --- |
   | `beta` | `npm run build -- --channel beta --version 10.0.1-beta.1` |
   | `main` | `npm run build -- --channel stable --version 10.0.1` |

3. 对候选执行 `npm run test:built`，并在浏览器验收安装、旧版升级和首屏采集。把验收后的 `dist/ZhiNengX.user.js` 复制到该目录的 `ZhiNengX.user.js`，连同 `CHANGELOG.md` 提交。生成的文件头保留正式安装身份，更新地址指向当前渠道原有的 Raw 路径。发布构建会清除 DEV 元数据。
4. 给封版提交打版本标签，先推送封版分支，再推送标签。**原 Raw 安装地址在分支推送时立即更新，候选须在推送前验收。** 分支推送触发的 Actions 会再次构建并核对原路径上的文件。
5. **Release Unified userscript** 从标签检出，检查渠道分支、以标签版本复建、比对文件字节并跑回归。通过后上传同一个 `ZhiNengX.user.js`。Beta 标记为预发布，DEV 标签留在本地。

首次从模块化源码发布 Beta 时，默认分支可能还没有新的手动构建工作流，直接用第 2 步的本地命令即可。具体合并规范见 [Git 分支与版本流转](GIT_FLOW_SPECIFICATION.md)。
