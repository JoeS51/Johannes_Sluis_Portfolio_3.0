# Practical OLAP project curriculum and rigorous experiments

## What project and milestones teach the important OLAP concepts?

### Takeaway

Build one laptop-local **analytics performance lab**, not three disconnected tutorials: the same fact dataset, dimensions, business questions, and correctness tests, first in DuckDB over Parquet, then in native DuckDB/ClickHouse storage, finally as an evolving Iceberg table. Suggested scope is 25–40 focused hours across 4–6 weeks; this is a planning estimate, not a documented completion time.

### Cited Findings

- DuckDB can push projections and filters into Parquet scans; Parquet statistics support skipping data, while native DuckDB has additional statistics useful for join planning. These are reasons to teach external files and native storage separately. — [DuckDB file formats](https://duckdb.org/docs/2.0/guides/performance/file_formats.html)
- DuckDB parallelizes scans over row groups; its guide recommends roughly 100K–1M rows per Parquet row group and sufficient row groups for available threads. Treat those as a starting hypothesis, not a universally optimal size. — [DuckDB file formats](https://duckdb.org/docs/2.0/guides/performance/file_formats.html)
- DuckDB's `EXPLAIN` shows the physical plan; `EXPLAIN ANALYZE` runs the query and adds profiling. Operator CPU times can sum to more than wall time because of multithreading. Grouping, joining, sorting and windowing are blocking, memory-intensive operators; DuckDB supports disk spilling with documented limitations. — [DuckDB workload tuning](https://duckdb.org/docs/2.0/guides/performance/how_to_tune_workloads.html)
- ClickHouse MergeTree sorts each inserted part by its ordering key, uses sparse primary-key indexing over granules, and merges parts in the background. A ClickHouse primary key does **not** enforce uniqueness. Its documentation says partitioning is primarily for management; choose `ORDER BY` first for query speed and avoid excessively granular partitions. — [MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree)
- ClickHouse incremental materialized views process newly inserted blocks and write into a target table. Correct incremental aggregation requires mergeable states; averaging averages is wrong. Dimension-table updates do not independently retrigger a joined incremental view. — [Incremental materialized views](https://clickhouse.com/docs/materialized-view/incremental-materialized-view)
- Iceberg schema evolution uses column IDs and metadata changes, including add/drop/rename/reorder and supported type widening. Partition evolution leaves existing files in their previous layout while new writes can use the new partition specification. — [Iceberg evolution](https://iceberg.apache.org/docs/latest/evolution/)
- Iceberg tracks files in snapshots, provides atomic metadata commits and consistent snapshot reads, and retains history for rollback. Snapshots can serve time-travel queries; expiration removes access to expired history. — [Reliability](https://iceberg.apache.org/docs/latest/reliability/); [Maintenance](https://iceberg.apache.org/docs/latest/maintenance/)

### Inferences

All numbers, schedules and pass criteria below are **proposed learning targets**, not vendor performance claims. Dataset sourcing and the precise supported Iceberg writer/catalog/reader combination are intentionally left to the other researchers.

#### Project contract

Use one append-oriented fact table, e.g. trips or events, plus two or three small dimensions. Specify the grain in a sentence: “one row represents one completed trip/event,” not “one row per customer” when rows are actually transactions. Example fields: stable event ID, timestamp, date, location/customer/product IDs, integer-cent amount, duration, category. Keep original raw files immutable and record their hashes and selection boundaries.

Create a compact workload of eight questions:

1. Full-range sum of one measure, forcing real data reading rather than relying only on metadata-friendly `count(*)`.
2. Daily counts and revenue.
3. Selective day/week filter with sum.
4. Category/location plus date filter.
5. Top 20 dimension members by measure, deterministic tie-breaker.
6. Fact-to-dimension join followed by grouping.
7. Higher-cardinality grouping, with small final output or a consistent result sink.
8. Window calculation over daily aggregates, such as a seven-day moving average.

Use explicit null rules, time zones, timestamp precision and exact-versus-approximate aggregation semantics. Freeze query intent before engine-specific tuning.

#### Milestone 0 — Reproducible baseline (2–3 hours)

- Start with a smoke slice around 1M rows; scale to roughly 10M–30M only after all steps work. Row count is not a resource guarantee: measure bytes and free disk.
- Use Python, SQL files, a small task runner and local storage. Pin package versions/container image digests.
- Produce a manifest of files, row counts, min/max timestamps, null rates, rejected records and duplicate policy.
- **Done:** a fresh directory can recreate the smoke dataset and eight reference answers; errors/rejected rows are accounted for, not silently filtered.
- **Learn:** grain, reproducibility, input contracts, fact versus dimension.

#### Milestone 1 — DuckDB and analytical modeling (4–5 hours)

- Query Parquet directly; then build a persistent native DuckDB database.
- Create a star schema and one denormalized alternative holding equivalent dimension attributes. Compare matching semantics and include duplicated storage/build cost.
- Validate dimension-key uniqueness and missing-key handling before the join: otherwise fanout can change totals and masquerade as a performance result.
- Save annotated scan, join, aggregation and sort plans for representative queries.
- **Done:** all eight queries agree across equivalent models; explain at least one join strategy, cardinality estimate and blocking operator.
- **Learn:** analytical grouping, star schemas, denormalization tradeoffs, query profiles.

#### Milestone 2 — Columnar layout laboratory (4–6 hours)

- Build identical-row variants, one variable at a time: shuffled versus time-sorted Parquet; unpartitioned versus monthly directories; two compression choices (e.g. Snappy and ZSTD); two or three row-group sizes (e.g. ~32K, ~128K and ~512K).
- Do not produce the full Cartesian product. Run the sort comparison first, then codec comparison at fixed sort order, then row-group comparison at fixed codec.
- Measure file bytes, write time, full-scan latency, selective latency and pruning evidence from metadata/plan/profile where actually exposed.
- Compare a query reading one measure with one reading multiple measures; do not benchmark `SELECT *` by printing millions of rows.
- **Done:** same rows and answers in every variant; one chart for compression/write/read tradeoffs and one plan-backed pruning explanation. A null or negative result is acceptable.
- **Learn:** columnar projection, compression/decompression, min/max statistics, row-group pruning versus partition pruning, parallel scan units.

#### Milestone 3 — ClickHouse serving/storage (5–7 hours)

- Load the same canonical rows into MergeTree. Compare two plausible keys: `(date, category)` versus `(category, date)` or equivalent workload-specific fields; optionally `ORDER BY tuple()` as an untuned control.
- Keep schema, ingestion batches and partition expression constant while testing ordering. Use no partitioning initially, or the same coarse monthly partitioning throughout.
- Record active part count and background merge state; compare like-for-like settled states for read-only trials. Do not make forced single-part optimization an invisible prerequisite.
- Build one daily/category materialized summary using counts and sums, then a weighted average derived from sum/count. Query the target with the correct final aggregation, without assuming background merging has already collapsed every row.
- Create the view before loading the experiment dataset, or explicitly demonstrate and validate historical backfill without overlap.
- **Done:** raw and summary answers match after at least three batches, including late-arriving data for an older day; measure insertion overhead and extra storage, not just faster reads. Show which key helps which predicate and explain the tradeoff.
- **Learn:** sorted parts, sparse indexes, granule skipping, background merges, preaggregation, freshness and write amplification.

#### Milestone 4 — Iceberg table lifecycle (5–7 hours)

- Use the separately verified minimal local writer/catalog setup; do not assume all readers implement every format feature.
- Commit batch A, capture snapshot S1 and its count/sum. Commit batch B, capture S2. Confirm latest state reflects A+B while querying S1 still returns A.
- Add a nullable column without a default, rename an existing field, append batch C with values for the new field. Verify prior values survive the rename, older rows read null for the new field, and column IDs remain consistent.
- If supported by the selected writer, change month partitioning to day partitioning and append another batch. Inspect partition-spec IDs and confirm a date-filtered query reads old/new layouts correctly without manually combining directories.
- Optional: deliberately create small files, compact them through a supported operation, then compare logical results, file counts and planning/read time. Keep old snapshots long enough to observe retained historical files.
- **Done:** a snapshot ledger records commit → schema/spec IDs → files → row count → measure sum; S1 is reproducible after later commits. Demonstrate that snapshot expiration is a retention decision, not a free cleanup operation.
- **Learn:** a table is more than a glob of Parquet files; metadata, manifests, snapshots, schema IDs, evolution, compaction and retention.

#### Milestone 5 — Controlled concurrency and conclusions (3–5 hours)

- Run one selected workload at concurrency 1, 2, 4 and optionally 8; use the same query mix and parameters at each level.
- For DuckDB, prefer one process with a separate connection per worker; for ClickHouse, one local server and equivalent client workers. Label the different deployment models.
- Hold the aggregate machine/container resource budget constant. Record whether thread controls are per instance or per query; multiplying workers must not silently multiply the allowed CPU budget.
- Keep read-only comparisons separate from an optional concurrent-ingestion trial.
- **Done:** latency and throughput curves plus errors/timeouts, and a short explanation of where throughput plateaus or tail latency increases. Do not promise ClickHouse will win or DuckDB will fail.
- **Learn:** query parallelism versus workload concurrency, saturation, throughput/latency tradeoffs, resource contention.

### Gaps

- Hardware, available disk, SQL experience and selected dataset are unknown. The proposed schedule and scales need calibration on the smoke slice.
- Writer/catalog/reader capabilities must be checked against pinned versions by the compatibility researcher; this curriculum does not imply universal Iceberg time-travel, evolution or maintenance support.
- This is a single-machine educational lab, not evidence about distributed scaling or production operating cost.

## How should benchmarking be fair, reproducible and statistically honest?

### Takeaway

Publish several explicitly labeled experiments rather than one “fastest OLAP technology” number. Correct answers, controlled resources, cache-state honesty and raw per-run measurements matter more than impressive speedups.

### Cited Findings

- Parquet access and native DuckDB differ in compression, statistics and join planning, so storage path changes can change both I/O and execution decisions. — [DuckDB file formats](https://duckdb.org/docs/2.0/guides/performance/file_formats.html)
- DuckDB documents in-memory data/metadata caching that is lost when the last connection closes and recommends reusing connections; it also supports external file caching. — [DuckDB workload tuning](https://duckdb.org/docs/2.0/guides/performance/how_to_tune_workloads.html)
- ClickHouse query logs provide query IDs, durations, read rows/bytes, memory and ProfileEvents. Successful queries produce start/finish rows; filtering `type = 'QueryFinish' AND is_initial_query = 1` avoids counting starts and child work as separate completed requests. — [system.query_log](https://clickhouse.com/docs/operations/system-tables/query_log)
- ClickHouse's `read_rows` and `read_bytes` are query processing counters unaffected by cache volumes; they must not automatically be presented as physical device I/O. Its log also exposes result-cache usage. — [system.query_log](https://clickhouse.com/docs/operations/system-tables/query_log)
- MergeTree ingestion creates parts that merge in the background, so physical state can evolve independently of the submitted read query. — [MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree)

### Inferences

The following is a proposed protocol, not an official benchmark standard:

1. **Separate comparison lanes.**
   - Shared-Parquet lane: same exact local files, same projection/predicates and no precomputed answers. Compare query stacks on a common interchange layout, not “pure engines.”
   - Native-storage lane: persistent DuckDB versus ClickHouse MergeTree loaded from the same canonical dataset. This is an end-to-end storage/execution comparison, including each format's statistics, codecs and indexes.
   - Tuned-serving lane: native layouts and materialized aggregates, prominently labeling extra storage, build time, ingestion cost and maintenance.
   - Iceberg lifecycle lane: correctness and metadata/lifecycle experiments. Optional performance comparison against plain Parquet should match data files and predicates as closely as possible and disclose metadata/catalog differences.
   - **Never** put a ClickHouse preaggregate against DuckDB scanning raw Parquet and conclude that it measures engine speed.

2. **Freeze environment.** Record CPU/chip architecture, RAM, OS, local disk, power mode, versions/builds, extension versions, container limits and client versions. Pin data hash, SQL, DDL, codec, layout, resource settings and benchmark harness commit. If one engine runs in Docker Desktop and the other natively, report the asymmetry or run both in comparable environments; do not pretend VM/file-sharing overhead is an engine property.

3. **Control resources honestly.** Set threads explicitly (start with 1 and a fixed multicore value), memory budgets and temporary disk locations. Record limits and observed process RSS separately: engine memory limits are not automatically equivalent total-process caps. Ensure free disk for copies, builds and spills. Do not execute both engines' timed workloads simultaneously on the same laptop.

4. **Correctness before timing.** Compare full small aggregate outputs after canonical sorting and normalized types. Counts and integer/decimal money sums must match exactly; define and disclose tolerances for floating point. Align distinct/quantile implementations or label approximate queries separately. Normalize nulls, timestamp/time-zone treatment, grouping semantics and top-k tie order. Row counts and hashes alone are smoke tests, not proof of semantic equivalence.

5. **Two timing scopes, not mixed numbers.** Measure client wall time from submission to complete result consumption as the user-visible metric. Also record engine-reported execution duration where available. Use the same client process/connection-reuse policy and bounded result sizes; keep query startup, data download and ingestion out of steady-state read timing and report them separately. Run deep profiling separately from latency measurements so instrumentation does not selectively penalize one variant.

6. **Cache labels must describe actions actually taken.**
   - “Warm repeated run”: same long-lived engine after untimed warmups.
   - “Fresh-process first query, OS cache uncontrolled”: restart/reset the process, but acknowledge filesystem pages may remain cached.
   - Engine cache invalidation is not OS page-cache eviction; restarting a container or reopening DuckDB does not prove cold disk.
   - Do not claim true cold-cache results unless the relevant layers were controlled and verified. For this laptop project, omit true-cold claims instead of requiring privileged/destructive cache clearing.
   - Disable result caches for scan/execution comparisons and record the setting/observed usage. A separately labeled result-cache experiment is fine.

7. **Enough samples for the claim.** For pilot iterations use 3–5 untimed warmups and 10–20 measured repetitions, publishing median and range only. For final selected configurations use about 100 measured executions per query/configuration/cache regime, preferably as five randomized blocks of 20. Report p50, empirical p95, sample count and quantile convention; p95 from 100 runs is still an exploratory tail estimate, not a production SLO guarantee. If slow queries make that impractical, publish median/range with the small n and omit authoritative tail claims. Retain all raw timings and record failures rather than quietly discarding them.

8. **Interleave to reduce drift.** Randomize query order with a fixed seed and alternate configuration blocks so one engine does not always run first on a cool laptop. Record background workloads and thermal/power anomalies. Repeat an unchanged baseline to estimate local noise; a tiny measured delta should be called inconclusive when comparable to that variation.

9. **Concurrency is its own experiment.** Specify closed-loop fixed workers versus fixed-arrival-rate load. A simple closed-loop laptop test measures each worker submitting the next request after completion; report completed queries / elapsed wall time, request-latency p50/p95, sample counts and failures per concurrency level. It does not capture all queuing/overload effects of an open-loop production arrival process. Gather enough completions per level (target at least 100, ideally several hundred) and repeat independent windows.

10. **Explain mechanisms, not only timings.** Link each optimization to plan differences or scan/part/row-group evidence. Do not assume counters with similar names have identical semantics across engines, or label logical bytes as physical disk bytes. Include build/ingestion duration and stored bytes for every layout or summary; do not require a fixed speedup as the acceptance criterion.

Suggested raw record: `run_id, timestamp, engine/version, storage_lane, dataset_hash, query_id, parameter_set, layout_id, cache_regime, threads, memory_setting, concurrency, client_ms, engine_ms, rows_read, logical_bytes_read, result_rows, process_rss, status, error, plan_reference`.

### Gaps

- No source establishes a universal “sufficient” repetition count for all laptop OLAP workloads. The 100-run target is an educational design choice; statistical confidence depends on dependence, variance and the desired precision.
- True OS-cache control and comparable physical I/O metrics are platform-specific and are deliberately not promised here.
- Identical numeric thread/memory settings across systems do not prove identical effective resource use. Disclose measured usage and deployment differences.

## What is realistic scope, and what should not be built?

### Takeaway

The deliverable should be a repeatable experiment repository and a short evidence-led engineering comparison, with an optional tiny dashboard only at the end. Infrastructure breadth would crowd out the actual OLAP learning.

### Cited Findings

- DuckDB explicitly prioritizes larger, less frequent queries over many concurrent small ones, and recommends workload-specific measurement instead of magic tuning constants. — [DuckDB workload tuning](https://duckdb.org/docs/2.0/guides/performance/how_to_tune_workloads.html)
- Iceberg maintenance includes snapshot expiration, compaction and manifest rewriting; many small files increase metadata and file-open costs, and deleting “orphan” files with too-short retention can corrupt in-progress writes. — [Iceberg maintenance](https://iceberg.apache.org/docs/latest/maintenance/)
- ClickHouse incremental summaries shift computation to insertion and require correct aggregate-state handling. This makes read speed only one axis of the design. — [Incremental materialized views](https://clickhouse.com/docs/materialized-view/incremental-materialized-view)

### Inferences

- **MVP:** one dataset, one machine, eight analytical queries, one star schema, one denormalized variant, two ClickHouse ordering keys, one materialized summary, three Iceberg commits and one schema evolution. Stage the Iceberg phase after a completed DuckDB/ClickHouse baseline, but retain it as part of the full project.
- **Scale budget:** start small enough to recreate in minutes, then grow only until scans/aggregations have measurable runtimes. Keep only the variants currently being tested rather than duplicating every layout concurrently. Reserve substantial free disk for native copies, sorted rewrites, retained snapshots and temporary spills; measure actual space rather than asserting a universal minimum.
- **Do not build:** Kubernetes, a distributed ClickHouse cluster, Kafka, Airflow, CDC, authentication, custom catalog service, production REST API, elaborate frontend, multiple BI tools, or comparisons with five additional engines.
- **Do not require:** paid cloud accounts, object storage, terabyte-scale data, streaming infrastructure, or all engines reading/writing every Iceberg feature. Add remote/object-store experiments only later as a separate project because network and caching add confounders.
- **Optional stretch, choose one:** controlled memory-pressure/spilling trial; small-file compaction; changed-dimension behavior of an incremental materialized view; partition evolution; or latency under batch ingestion. Do not add all of them to the initial scope.
- **Final artifact checklist:** architecture diagram distinguishing engine/storage-format/catalog roles; reproducible smoke command; pinned manifest; SQL workload and correctness tests; raw timing data; annotated profiles; three charts (layout tradeoffs, raw versus preaggregate including write/storage overhead, concurrency throughput versus p95); Iceberg snapshot ledger; short decision note stating when direct Parquet, native analytical storage or managed snapshots earn their complexity.
- **Final success criterion:** explain at least three observed mechanisms and one failed optimization with evidence. “No measurable improvement at this scale” is an honest, useful conclusion.

### Gaps

- No benchmark has been executed as part of this research. There are no measured speedups, hardware requirements or engine rankings to report.
- Exact setup instructions, dataset selection and compatibility matrix are intentionally outside this assignment.
