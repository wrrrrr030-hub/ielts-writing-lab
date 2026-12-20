# IELTS Task 1 Knowledge System 4.0 — Taxonomy

## Product decision
Rebuild the learning corpus around the decisions a candidate makes while completing Academic Writing Task 1. This replaces the old content model; it does not authorize deleting essays, personal notebook notes, spelling records, or review progress.

## Eight modules
1. 审题与图表识别 — chart_identification, axis_and_unit, time_scope, subject_scope, data_extraction, question_constraints
2. 数据分析与比较逻辑 — key_feature_selection, grouping, ranking, gap_analysis, proportion_analysis, time_comparison, outlier_and_turning_point
3. Overview构建 — dynamic_overview, static_overview, mixed_overview, process_overview, map_overview, overview_quality_check
4. 正文组织与段落逻辑 — body_grouping, chronological_order, category_order, comparison_order, detail_selection, cohesion
5. 趋势与数据表达 — increase, decrease, fluctuation, stability, peak_trough, reversal, value_and_change, proportion, approximation
6. 词汇、句式与语法 — collocation, sentence_patterns, tense, comparison_grammar, articles_prepositions, complex_sentences, accuracy
7. 题型专项知识 — line, bar, pie, table, mixed, process, map, static_dynamic
8. 范文与错误案例 — model_essay, model_paragraph, band_comparison, error_diagnosis, rewrite_examples, self_check

## Independent classification dimensions
- Module / submodule: where the knowledge belongs.
- Knowledge type: what kind of knowledge it is.
- Chart type: which visual formats it applies to.
- Logic type: dynamic, static, mixed, process or spatial.
- Writing stage: planning, introduction, overview, body paragraphs or checking.
- Writing function: the operation it helps perform.
- Difficulty: learning attribute, not a taxonomy dimension.

A record can have multiple chart types and functions. Do not duplicate records to make them appear in multiple categories; use tags and stable IDs.

## Content acceptance
Every record must explain when to use it, when not to use it, the underlying data logic, a correct example and a common misuse. Trend and comparison entries must distinguish exact values from changes, percentage from percentage points, and absolute from relative change. Overview entries must teach selection of salient features rather than provide generic memorized sentences.

## Runtime compatibility warning
The current V1.5.1 importer uses Corpus-2 with schemaVersion 2.0 and taxonomyVersion 2.0.0. Its parser persists existing chart/logic/paragraph/function dimensions and source references. The 4.0 schema is a target model, not proof that every 4.0 dimension is already filterable. A runtime adapter and round-trip/browser tests are release requirements before claiming full integration.

## Data deletion boundary
The purge action is scoped to knowledge, resources, knowledgeLinks, knowledgeGroups, knowledgeRelations, libraryEvents, and importBatches. It must not clear essays, notes, spelling records, settings, essay assets, revisions or learning progress.
