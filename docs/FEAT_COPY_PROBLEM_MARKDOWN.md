# 题目与解析复制

合并版正式版已提供「复制题目」和「复制题目和解析」。本地开发入口见 [Unified README](../zhinengx-unified/README.md)，对应实现见 [problem-copy.js](../zhinengx-unified/src/features/problem-copy.js)。

## 使用与输出

- 做题页点「复制题目」，输出题干、选项和题图。选项按页面视觉顺序排列。
- 题解弹窗先展开「查看原题」，等公式和图片加载，再点「复制题目和解析」。输出按题目与解析分节。
- 公式使用 Markdown 的行内或块级 LaTeX，题图以原始链接保留。图片访问取决于该链接的可用性及访问权限。
- 缺失正文、必要题图尚未加载或公式无法恢复时，脚本会提示失败。

## 实现与验证

- 题干、选项和解析从各自页面容器读取，回归覆盖并列配图、纯图选项、空占位、视觉顺序及原 DOM 保持不变。
- 公式恢复覆盖 KaTeX TeX 注解、MathJax 源码、受支持的 MathML 和 AsciiMath。
- `@grant none` 下的[共享剪贴板逻辑](../zhinengx-unified/src/shared/clipboard.js)按浏览器 Clipboard API、临时文本框兼容复制、手动复制弹窗依次降级。
- 在 `zhinengx-unified` 执行 `npm test`。2026-12-07 的 DEV 离线回归覆盖上述路径及明暗模式。真实站点中新出现的公式或题图结构仍需对应页面复现。
