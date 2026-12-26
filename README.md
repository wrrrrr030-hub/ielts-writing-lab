<h1 align="center">IELTS Writing Lab</h1>

<p align="center"><strong>See what changed. Write with intention.</strong><br>雅思 Academic Writing Task 1 写作复盘与个人知识库</p>

<p align="center"><a href="https://wrrrrr030-hub.github.io/ielts-writing-lab/"><img src="https://raw.githubusercontent.com/wrrrrr030-hub/wrrrrr030-hub/a3b99755df91f0f584325f9f1570af286d255535/assets/covers/writing-lab-launch.webp" alt="IELTS Writing Lab — illustrative product feature demo" width="100%"></a></p>

<p align="center"><strong><a href="https://wrrrrr030-hub.github.io/ielts-writing-lab/">Open app ↗</a></strong> &nbsp;·&nbsp; <a href="#quick-start--快速上手">Quick start / 使用指南</a> &nbsp;·&nbsp; <a href="https://github.com/wrrrrr030-hub/">Developer profile</a></p>

<p align="center"><sub>V1.5.1 shell / package · Review Workspace 2.0 · Resource Library 4.1 (main) · Free · No account · Local-first · Cover: illustrative feature demo, not a live screenshot.</sub></p>

---

## What it does | 产品定位

Writing Lab is a personal workspace for understanding how an essay can improve, connecting feedback to reusable writing knowledge, and preparing the next independent attempt.

不只是修改作文，而是把原文、评估证据、修改版本和 PDF 资料中的高频表达建立联系，让每次复盘逐步形成自己的写作知识网络。聚焦 Academic Task 1。

## Core experiences | 七大工作区

| Workspace | 解决的问题 |
| --- | --- |
| Dashboard · 学习总览 | 浏览已有练习和下一步学习任务 |
| Essay archive · 写作档案 | Review Workspace 2.0：按题型整理作文与图表，查看复盘证据，比较原文、目标版本和独立重写 |
| Resource library · 学习资料库 | 4.1：题型指南、语料检索、得分表达、我的语料与待整理；按图表类型、逻辑、写作功能和段落筛选，核对来源 |
| Knowledge notebook · 知识笔记本 | 从复盘收集表达及笔记，按用途、掌握状态组织、主动回忆 |
| Spelling notebook · 错词本 | 整理写作中出现的拼写问题 |
| Review centre · 回顾中心 | 复习到期知识、作文笔记及写作目的 |
| Learning statistics · 学习统计 | 回顾学习证据与实际记录，不将 AI 估分等同于官方成绩 |

## Design case study | 设计案例

[IELTS Learning Ecosystem — Writing Lab](https://github.com/wrrrrr030-hub/wrrrrr030-hub/blob/main/ielts-learning-ecosystem.md#writing-lab--feedback-into-reusable-knowledge) · [Verified release snapshot](https://github.com/wrrrrr030-hub/wrrrrr030-hub/blob/main/docs/release-audit-2026-12-26.md) — real review-import preview, information architecture, version iteration and source-aware knowledge rationale. The app's V1.5.1 shell label coexists with newer feature-specific versions; the online release inspected on 2026-12-26 used the `752657097a473be5` script stamp. [Release CI / Pages](https://github.com/wrrrrr030-hub/ielts-writing-lab/actions/runs/50731877455).

## Quick start | 快速上手

1. 打开 [Writing Lab](https://wrrrrr030-hub.github.io/ielts-writing-lab/)。先下载 [原创演示 ZIP](resources/examples/demo-import.zip) 或 [示例 JSON](resources/examples/demo-review.json)，在「导入作文」预览并验证。
2. 提供自己的题目图表、作文原文和 [AI 复盘提示词](resources/prompts/AI-prompt.txt)，请外部 AI 生成符合 [复盘 Schema](resources/schemas/schema.json) 的 JSON；也可手动录入。对照原题核查数字、趋势与修改建议。
3. 比较版本、标注句段、保存知识；候选表达由你确认后应用到个人草稿，原作文不覆盖。
4. 将知识用于下一次独立练习并回顾；在设置中定期导出 ZIP 备份。

首次使用（全新浏览器资料库）自动加载 333 条公开原创 Task 1 语料，无需导入。现有资料库（含空库）不会被自动补充或替换。可逐条、批量、按分类/来源删除至回收站，或使用「清空资料库」永久移除本机全部资料及归档；作文、笔记、错词及个人复习状态不受影响。只在主动选择「内置语料 → 恢复缺失内置语料」后补充公开语料。

### Knowledge toolkit | 资料库与迭代协议

| Task | Resources |
| --- | --- |
| Review import / 作文复盘 | [Prompt](resources/prompts/AI-prompt.txt) · [Schema](resources/schemas/schema.json) · [Demo](resources/examples/demo-review.json) |
| Corpus / 语料整理 | [Corpus V2 prompt](resources/prompts/corpus-prompt-v2.txt) · [Schema](resources/schemas/corpus-schema-v2.json) · [Taxonomy](resources/schemas/taxonomy-v2.json) |
| Legacy corpus / 旧版语料 | [Prompt](resources/prompts/corpus-prompt.txt) · [Schema](resources/schemas/corpus-schema.json) |
| Iteration / 作文迭代 | [Prompt](resources/prompts/iteration-prompt.txt) · [Schema](resources/schemas/iteration-schema.json) |

PDF 本地解析仅生成待核对候选，不保证 OCR、页结构、语义或数据识别准确。校对原文、页码和适用条件后再使用。AI 评估是学习参考，非官方评分；网站本身不调用 AI。

## Design & engineering | 设计与实现

- **Architecture:** native HTML / CSS / JavaScript (ES modules), feature-owned actions, shared UI components and explicit context dependencies.
- **Knowledge & review:** source-linked candidates, verified text anchors where available, immutable original essays and separate draft/rewrite records.
- **Local-first data:** IndexedDB; existing storage names, IDs, schemas and backup contracts preserved in the modular architecture.
- **Delivery:** GitHub Pages, allowlisted static package and versioned assets; no runtime paid dependencies.

[Architecture](docs/ARCHITECTURE.md) · [Feature ownership](src/feature-manifest.json) · [Maintenance rules](AGENTS.md) · [Detailed release history and prior acceptance boundaries](https://github.com/wrrrrr030-hub/ielts-writing-lab/blob/93247498ef4837c867b721f102b5345468c6cac4/README.md)

<details>
<summary><strong>Local development & testing · 本地开发与测试</strong></summary>

在仓库根目录使用 Node 22+。先运行单元测试；浏览器只访问构建产物，不直接从源码根目录提供服务：

```sh
npm test
node tests/test-feature-contracts.mjs
node tests/test-ui.mjs
node tests/test-resource-library.mjs
node tests/test-library-release.mjs
```

独立发布包（输出目录需为新目录）：

```sh
node scripts/build-pages.mjs dist
node scripts/verify-pages.mjs dist
node tests/test-public-paths.mjs dist
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

[CI / Pages release](.github/workflows/resource-library-rc.yml) 构建同一静态产物并运行隔离的 legacy 和 library Chromium 套件。浏览器测试依赖仅用于开发。源码中的 `src/site/`、`styles/` 和 `resources/` 由构建脚本映射到原有的公开路径；旧版网页和应用内下载链接保持不变。普通提交或 PR 不会开启该工作流的手动 publish；需要完整验收和备份后，按原发布流程执行。真实设备、人工语料校对及完整用户验收不因 CI 通过而自动通过。

</details>

## Data & privacy | 数据安全

不上传个人作文、图表、PDF 和笔记到 GitHub；数据只属于当前浏览器。清除网站数据可能丢失记录，备份文件含私人作文且非加密，妥善保管。替换资料源、迁移、恢复或正式发布前应先完整备份；大备份需保留并选择同一批次所有分卷。代码回滚不会回滚个人学习数据。外部 AI 使用由本人选择。

## Feedback | 反馈

欢迎通过 [Issues](https://github.com/wrrrrr030-hub/ielts-writing-lab/issues) 提交功能建议、界面问题和可复现的错误（不要附私人资料）。

---

<p align="center"><sub>Designed &amp; built by Vera Wan · <a href="https://github.com/wrrrrr030-hub/">IELTS Learning Tools</a> · <a href="https://github.com/wrrrrr030-hub/ielts-writing-lab/issues">Feedback</a></sub></p>
