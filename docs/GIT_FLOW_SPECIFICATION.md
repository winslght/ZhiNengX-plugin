# 🏛️ ZhiNengX Git 分支与版本流转规范

本文档规定 ZhiNengX 的开发、公测与正式发布分支。

---

## 🌿 1. 分支流转

| 版本 | 开发 | 公测 | 正式发布 |
| --- | --- | --- | --- |
| 独立美化与导出 | `develop` | `beta` | `main` |
| 合并版 | `master` | `master-beta` | `main` |

功能与修复在对应开发分支提交。验证后合入对应公测分支，在公测分支封版。公测通过后，把已验收的提交合入 `main`，在 `main` 封正式版。线上急修走同一条路径。

---

## 2. 封版范围

发布只合入对应渠道已验收的提交。目标分支上的封版改动包括本次发行的版本号、更新日志和归档等内容。开发分支保留自己的 DEV 标识。

---

## 📌 3. 版本号管理与修改准则

1. **语义化版本号格式**：
   - **正式版 (`main`)**：`v8.2.0` (Major.Minor.Patch)
   - **测试体验版 (`beta`)**：`v8.2.0-beta.1`

2. **修改权限与升级规则 (频道隔离红线)**：
   - ⛔ **`develop` 分支独立性**：`develop` 频道的代码必须**永远保持在 `-dev` 标识下**（例如 `8.2.0-dev.3`）。绝不允许将 `develop` 分支上的文件直接改写为 `-beta` 版本号。
   - 🛠️ **`develop` 碎迭代**：开发与测试对抗多轮微调时，自增四级碎版本号（如 `8.2.0-dev.3.1` ➔ `8.2.0-dev.3.4`）。
   - 公测在 `beta` 或 `master-beta` 封版。将本次发布脚本的 `@version` 更新为 `X.Y.Z-beta.N`，合并版同时将 `DEV_BUILD` 置为 `null`。
   - 正式版在 `main` 封版，整理 `CHANGELOG.md` 并更新本次发布脚本的正式版号（如 `8.2.0`）。

---

## 💬 5. 提交信息规范与中英文双语纪律 (Commit Message Guidelines)

> [!IMPORTANT]
> **【强制】中英文双语 Commit 提交纪律 (Bilingual Commit Rule)**
> 项目所有分支（包括 `feat` / `fix` / `develop` / `beta` / `main`）的每次提交（Commit），必须严格包含**中英文双语提交信息**，以确保国际化团队与本土研发的清晰协作。
> 
> **标准格式 (Standard Format):**
> `<type>(<scope>): <English Description> / <中文说明>`
> 
> **标准示例 (Examples):**
> - `feat(shortcuts): add choice keys 1-5 support / 合并选择题 1-5 快捷键功能`
> - `fix(beautifier): resolve ReferenceError in DOM handler / 修复快捷键处理逻辑中的未定义变量与语法错误`
> - `merge: release v8.2.0-beta.2 - integrate shortcuts / 合并发布 v8.2.0-beta.2 - 集成快捷键功能与稳定性修复`
> - `docs(spec): add bilingual commit message specification / 添加中英文双语 Commit 提交信息规范`

---

## 🚀 4. 分支流转操作示例 (SOP)

### 4.1 日常开发

独立版切到 `develop`，合并版切到 `master`。直接在对应开发分支开发，验证通过后按阶段提交。

### 4.2 公测与正式发布

以下命令用于将已经验收的来源提交合入目标分支。用上表选择分支，将占位符替换为实际值。

```bash
git switch <目标分支>
git merge --no-ff --no-commit <已验收的来源提交>
# 按目标渠道更新脚本头与 CHANGELOG.md，复测后提交和打标签
```

合并到公测分支时使用 Beta 版本号。合并到 `main` 时使用正式版本号。遇到版本、日志或其他产品文件的冲突时，核对本次发布范围并保留其他产品的现行版本。
