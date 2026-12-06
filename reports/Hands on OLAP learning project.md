# Build OLAP Intuition Through Taxi Analytics

**Build a local NYC Taxi Analytics Lab: DuckDB first, ClickHouse second, Iceberg optional.** Use the same trip records, business questions, and correctness tests throughout, so each new component answers a specific engineering question rather than becoming another installation tutorial. DuckDB teaches analytical SQL and columnar files; ClickHouse adds sorted native storage, incremental summaries, and concurrent serving; Iceberg adds managed table history and evolution. The useful core needs no paid cloud account, distributed cluster, or streaming infrastructure. Plan approximately **20–30 focused hours for the core, plus 5–10 for local Iceberg**, as estimates rather than promised completion times. Finish with reproducible experiments and an evidence-led decision note—not a claim that one technology universally wins.

## One dataset connects business questions to storage decisions

Use official **NYC TLC yellow-taxi trips and the taxi-zone lookup**. TLC publishes monthly Parquet with timestamps, zones, distance, payment categories, and itemized charges, while warning that provider-submitted data is not guaranteed accurate. Start with January 2024, expand to Q1, and consider the full year only after measuring disk usage and query runtimes. A deterministic 100,000-row fixture accelerates development, but use complete periods for actual demand-pattern analysis. No exact file sizes, row counts, or hardware requirements were verified in this research. ([TLC data](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page))

| Resource | Exact acquisition URL |
|---|---|
| Initial month | https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-01.parquet |
| Q1 extensions | https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-02.parquet and https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-03.parquet |
| Schema-change extension | https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2025-01.parquet |
| Zone dimension | https://d37ci6vzurychx.cloudfront.net/misc/taxi_zone_lookup.csv |
| Field definitions | https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf |

Freeze explicit URLs and downloaded bytes, not “latest.” Record retrieval time, SHA-256, bytes, observed schema, row count, and timestamp range. Keep originals immutable: a stable URL is not an immutable release contract.

Define the fact grain as **one published yellow-taxi source record**, not one customer, vehicle, or zone-day. `fact_yellow_trip` retains pickup/drop-off timestamps, `PULocationID`, `DOLocationID`, `VendorID`, `payment_type`, `RatecodeID`, passenger count, distance, every charge component, and source lineage. Add derived duration, ingestion batch, quality flags, and validated fixed-point monetary values with documented rounding. Use `dim_date`, a compact `dim_time`, and `dim_zone`; date and zone each play pickup and drop-off roles. Small payment/rate/vendor mappings can remain lookup tables. Preserve unknown zones separately from missing dimension matches, and validate zone-key uniqueness before joining. ([Field dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf), [zone lookup](https://d37ci6vzurychx.cloudfront.net/misc/taxi_zone_lookup.csv))

There is **no documented stable trip, driver, customer, or vehicle identifier** in this schema. A file-hash-plus-reproducible-row-ordinal ID identifies ingestion lineage, not a business trip across corrected releases. Do not silently deduplicate identical-valued rows. Preserve nulls and investigate negative charges rather than declaring them refunds. Credit-card tips are recorded, cash tips are not; `total_amount` excludes cash tips, and `VendorID` identifies a technology provider. Preserve timestamps as supplied, explicitly label any NYC-wall-time assumption, and flag daylight-saving ambiguity rather than calling naïve timestamps UTC. ([Field dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf))

Freeze eight analytical questions: daily recorded trips and charges; borough-to-zone-to-hour pickup drill-down; a selective day's charge sum; monthly top-20 origin–destination routes; airport versus non-airport pickup patterns; credit-card tip-to-fare ratio; seven-day rolling trip counts; and valid-duration median/P95 by route with minimum sample counts. Give rankings deterministic tie-breakers and each metric explicit eligibility rules. These teach scans, selective filters, joins, high-cardinality grouping, windows, and non-additive measures. Recorded trips do not measure unmet demand, and passenger charges are not driver profit.

## Keep engines, table formats, and catalogs separate

**DuckDB and ClickHouse execute SQL; Iceberg describes tables.** DuckDB is an embedded analytical engine that can query Parquet or its native database. ClickHouse is a separate analytical server whose MergeTree storage maintains sorted parts and sparse indexes. Iceberg is an open table format organizing data files through metadata, manifests, schemas, and snapshots; it is not a third SQL server. A catalog tracks table discovery and committed metadata pointers, while storage holds the actual files. ([DuckDB](https://duckdb.org/why_duckdb), [MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree), [Iceberg](https://iceberg.apache.org/docs/latest/))

```text
Immutable TLC Parquet + zone CSV
             |
      Python + DuckDB transformations and tests
             |
       Canonical curated Parquet
         /                 \
DuckDB native DB     ClickHouse MergeTree
                     + daily-zone summary

Optional separate lifecycle branch:
Canonical batches -> PyIceberg sole writer
                     | SQLite catalog + local Iceberg warehouse
                     -> pinned-snapshot reader compatibility tests
```

Use Python, SQL, a task runner, local disk, and one ClickHouse instance. Docker is convenient, but native DuckDB versus Docker Desktop ClickHouse introduces deployment asymmetry that must appear in results. Measure free space before creating native copies, sorted rewrites, retained snapshots, and spill files. Do not add Kafka, Spark, Airflow, Kubernetes, or an elaborate frontend: none is necessary for the learning goals.

## Six milestones turn concepts into observable results

### Milestone 1: Freeze inputs and metric contracts

**Estimate: 2–3 hours.** Download January and the lookup, create the fixture, profile fields, and define all eight queries. Track timestamp anomalies, missing zones, unknown codes, null passenger counts, charge reconciliation, and file-month versus pickup-month differences. Reprocessing the same file hash should be a no-op. **Acceptance:** raw rows reconcile to retained plus explicitly quarantined rows; joins preserve fact counts; the fixture produces saved reference outputs; a repeated load changes neither counts nor monetary sums. Keep exclusion counts visible rather than silently manufacturing clean data.

### Milestone 2: Explain DuckDB plans before optimizing

**Estimate: 3–5 hours.** Query Parquet directly, then build persistent native DuckDB tables, the star schema, and an equivalent denormalized variant. Compare identical metrics and include denormalization's build time and duplicated storage. Save annotated `EXPLAIN` and `EXPLAIN ANALYZE` outputs showing scan, join, aggregation, and sorting behavior. **Acceptance:** all eight answers agree across representations, and you can explain one join choice, one cardinality estimate, and one memory-intensive operator. Profiling executes the query; parallel operator times need not sum to elapsed wall time. ([DuckDB tuning](https://duckdb.org/docs/2.0/guides/performance/how_to_tune_workloads.html))

### Milestone 3: Make columnar layout measurable

**Estimate: 4–5 hours.** Rewrite identical rows into shuffled versus pickup-time-sorted Parquet, then compare unpartitioned versus monthly directories at multi-month scale. Separately compare Snappy/ZSTD and roughly 32K/128K/512K row groups, holding other variables fixed rather than building every combination. Measure bytes, write time, full-range monetary sums, selective-day queries, and narrow versus wider projections. DuckDB pushes projections/filters into Parquet, and row-group statistics can enable skipping; row groups also affect scan parallelism. **Acceptance:** every variant returns the same answers, with one chart connecting read/write/storage tradeoffs and plan-backed evidence distinguishing partition pruning from row-group pruning. No speedup is required. ([Parquet performance](https://duckdb.org/docs/2.0/guides/performance/file_formats.html))

### Milestone 4: Tune ClickHouse for the actual workload

**Estimate: 5–7 hours.** Load the same canonical rows into two MergeTree tables ordered by `(pickup_date, pickup_zone_id)` and `(pickup_zone_id, pickup_date)`. Keep schema, batch sizes, and partitioning identical; either omit partitioning or use the same coarse monthly expression. Compare date-only, zone-only, and combined predicates. A primary key does not enforce uniqueness, and partitioning is primarily a management choice rather than a substitute for a useful ordering key. Record active parts and background merge state. ([MergeTree](https://clickhouse.com/docs/engines/table-engines/mergetree-family/mergetree))

Build one daily-zone incremental materialized summary containing counts, charge sums, and eligible-duration sums/counts. Derive averages from summed numerators/denominators, not averages of averages. Create the view before loading or explicitly validate nonoverlapping backfill; query its target with final aggregation rather than assuming merges already collapsed all rows. Withhold a deterministic subset, then insert it later with original event times: this is **simulated late arrival**, not a TLC stream. **Acceptance:** raw and summary answers agree after three batches, including an older-day batch; report ingestion overhead, storage, and read performance. Joined dimension changes do not independently retrigger an incremental view. ([Materialized views](https://clickhouse.com/docs/materialized-view/incremental-materialized-view))

### Milestone 5: Test concurrency and publish the core result

**Estimate: 3–5 hours.** Run a fixed closed-loop query mix at 1, 2, and 4 workers, optionally 8. Use one DuckDB process with separate connections and one ClickHouse server with equivalent clients. Hold the aggregate machine budget constant: more workers must not invisibly multiply available CPU. Keep concurrent ingestion out of the initial read-only test. **Acceptance:** publish throughput, latency, failures, and sample counts, explaining saturation without predicting which engine wins. The core project is complete here.

### Milestone 6: Add Iceberg only for lifecycle learning

**Estimate: 5–10 additional hours; integration debugging can exceed this.** Start with PyIceberg as the sole writer, a persistent SQLite catalog, and local filesystem storage. SQLite is a development/playground catalog, not a production concurrency recommendation. Use Iceberg v2, Parquet, primitive types, and append-only batches first. DuckDB's direct metadata-based read path is read-only; do not assume either engine attaches to PyIceberg's SQLite catalog. Obtain the authoritative metadata location from the writer/catalog and test consumers against that committed state. ([PyIceberg configuration](https://py.iceberg.apache.org/configuration/), [DuckDB Iceberg reads](https://duckdb.org/docs/2.0/core_extensions/iceberg/overview.html))

Commit A as S1, append B as S2, then add a nullable field and append C. January 2025 provides a real schema-extension case: TLC introduces `cbd_congestion_fee` from 2025; keep earlier absence distinguishable from reported zero. Separately test a column rename and inspect field IDs. **Acceptance:** a ledger links commits, snapshot/schema IDs, files, counts, and charge sums; S1 remains reproducible after later commits. Test each reader independently for latest/historical parity. ClickHouse documents local Iceberg reads, but **no pinned PyIceberg–DuckDB–ClickHouse combination was executed for this report**. Container paths must resolve metadata-referenced files correctly. ([TLC schema change](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page), [Iceberg evolution](https://iceberg.apache.org/docs/latest/evolution/), [ClickHouse Iceberg](https://clickhouse.com/docs/sql-reference/table-functions/iceberg))

## Benchmark controls matter more than impressive speedups

Keep separate lanes for shared Parquet, native DuckDB versus MergeTree, and tuned summaries. A ClickHouse preaggregate versus a DuckDB raw scan measures an architectural tradeoff, not pure engine speed. Iceberg is initially a correctness/lifecycle lane. Freeze hardware, versions, image digests, SQL, data hashes, codecs, settings, and resource limits; record the DuckDB Iceberg extension build separately. Do not run competing timed workloads simultaneously.

Validate sorted complete aggregate outputs first: exact counts and fixed-point sums, documented floating tolerances, matching null/timestamp rules, and compatible exact/approximate quantiles. Record both client submission-to-complete-consumption time and engine time without mixing them. Keep output bounded, reuse connections consistently, and profile separately. Report ingestion/build costs and extra bytes beside read improvements.

Use 3–5 warmups and 10–20 measured repetitions for exploration, reporting median/range. For selected final comparisons, target about 100 executions in randomized blocks, publishing p50, empirical p95, sample count, failures, and raw runs; these are proposed educational targets, not statistical guarantees. If runs are expensive, retain smaller samples and avoid strong tail-latency claims. Disable result caching for execution comparisons. Label a restarted engine honestly as **“fresh process, OS cache uncontrolled”**, not cold disk.

Retain plans and ClickHouse `system.query_log` records, including duration, processed rows/bytes, memory, and cache usage; select completed initial queries rather than double-counting start events. Its read counters are not automatically physical device I/O. Repeat an unchanged baseline to estimate laptop noise, and call small differences inconclusive when comparable to that noise. ([Query log](https://clickhouse.com/docs/operations/system-tables/query_log))

## Reproducible artifacts should outlast the experiment

Use this proposed layout; it is a deliverable design, not an implementation included here.

```text
taxi-olap-lab/
  README.md                  # setup, smoke run, metric contracts
  pyproject.toml             # paired with dependency lockfile
  compose.yaml               # one pinned ClickHouse service
  manifests/                 # sources, hashes, versions, environment
  data/{raw,curated}/         # generated; excluded from git
  sql/{duckdb,clickhouse,workload}/
  scripts/                   # acquire, transform, validate, benchmark
  tests/                     # reconciliation and semantic parity
  iceberg/                   # optional writer config, snapshot ledger
  results/{raw,plans,charts}/
  reports/decision-note.md
```

Require a documented smoke command, eight query definitions, correctness tests, raw measurements, annotated plans, and three charts: layout tradeoffs, summary read/write/storage costs, and concurrency behavior. Explain three observed mechanisms and one ineffective optimization. An optional small dashboard comes afterward.

For a fuller lakehouse extension, add **one REST catalog and S3-compatible storage** as a separate topology. DuckDB's documented Iceberg writes require an attached REST catalog; ClickHouse offers DataLakeCatalog for catalog access. Those interfaces do not establish turnkey interoperability across arbitrary versions or catalogs. Prove discovery, load, read, and one append before testing another writer, deletes, or partition evolution. Avoid making Beta ClickHouse Iceberg writes foundational. ([DuckDB writing](https://duckdb.org/docs/2.0/core_extensions/iceberg/writing_to_iceberg.html), [catalog interfaces](https://clickhouse.com/docs/engines/database-engines/datalakecatalog), [ClickHouse write status](https://clickhouse.com/docs/sql-reference/table-functions/iceberg#writes-into-iceberg-table))

Never glob all Parquet beneath an Iceberg warehouse as a substitute for snapshot-aware reads. Retained files can belong to historical states, and snapshot expiration changes available history. Delay compaction and cleanup until correctness is established. If taxi semantics are distracting, Citi Bike offers ride IDs and station/member analysis; BTS on-time data offers delay/cancellation analysis but more timing complexity. ([Iceberg maintenance](https://iceberg.apache.org/docs/latest/maintenance/), [Citi Bike](https://citibikenyc.com/system-data), [BTS](https://www.transtats.bts.gov/ONTIME/))

## Conclusion

The strongest outcome is knowing which additional mechanism earns its complexity for your workload. If sorted Parquet already answers the questions comfortably, that is a defensible design result; if preaggregation helps, quantify the maintenance bargain. Add Iceberg when reproducible table history and evolution become the lesson—not merely to collect another tool.
