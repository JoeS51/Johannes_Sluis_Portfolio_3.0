# Dataset and analytical domain for a local OLAP learning project

Research date: 2026-12-05. Scope: dataset selection, dimensional modeling, analytical semantics, data quality, and reproducible data-change exercises; not engine compatibility. “Proposal” and “Inference” below identify project design choices, not claims about source behavior.

## 1. Which dataset and reproducible download scope should the project use?

### Takeaway

Recommend **NYC TLC yellow taxi trips plus the official taxi-zone lookup**, with a frozen 2024 baseline and a 2025 schema-evolution extension. This is a strong fit for trip-level facts, temporal and geographical dimensions, monetary measures, dirty-data handling, and progressively larger scans without inventing synthetic business data.

### Cited Findings

- TLC publishes yellow/green trip timestamps, locations, distances, itemized fares, rate/payment types, and driver-reported passenger counts. The data comes from authorized technology providers, not TLC itself, and TLC explicitly does not represent its accuracy. — [Official landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- Trip files are now monthly Parquet, typically published with a two-month delay for full vendor submissions. TLC warns that schemas may change to standardize years/datasets. The same landing page explicitly introduces `cbd_congestion_fee` for yellow, green, and high-volume FHV from 2025 onward. — [Official landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- Official exact resources:
  - [Yellow January 2024 Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-01.parquet)
  - [Yellow February 2024 Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-02.parquet)
  - [Yellow March 2024 Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-03.parquet)
  - [Yellow December 2024 Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2024-12.parquet)
  - [Yellow January 2025 Parquet](https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_2025-01.parquet)
  - [Taxi-zone lookup CSV](https://d37ci6vzurychx.cloudfront.net/misc/taxi_zone_lookup.csv)
  - [Taxi-zone geometry ZIP](https://d37ci6vzurychx.cloudfront.net/misc/taxi_zones.zip)
  - [Yellow dictionary, dated March 18, 2025](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf)
  - [Trip record user guide, dated September 23, 2019](https://www.nyc.gov/assets/tlc/downloads/pdf/trip_record_user_guide.pdf)
  - [Official Parquet guidance](https://www.nyc.gov/assets/tlc/downloads/pdf/working_parquet_format.pdf)
  - The landing page links the monthly files and ancillary resources. Some 2024 links on that page contain trailing encoded whitespace; use the clean URLs above, not a copied trailing `%20`. — [Official landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- The 2019 user guide says a month may contain millions of rows. Its CSV/six-month-publication instructions are historical and conflict with the current monthly-Parquet landing page; use it for domain/grain explanations, not current download scheduling. — [2019 guide](https://www.nyc.gov/assets/tlc/downloads/pdf/trip_record_user_guide.pdf); superseded operationally by [current landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- **Alternative: Citi Bike.** The operator publishes trip-history files with ride ID, ride type, start/end times, station IDs/names, coordinates, and member/casual status. The documented historical schema differs. Files are compressed CSV, and a month can contain multiple CSVs, all of which must be counted. The operator removes service/test-station trips and trips below 60 seconds. Public use is subject to its data-use policy. — [Operator documentation](https://citibikenyc.com/system-data); [official download index](https://s3.amazonaws.com/tripdata/index.html); [use policy](https://www.citibikenyc.com/data-sharing-policy)
- **Alternative: BTS airline on-time performance.** Official data supports scheduled/actual times, delays, airborne/taxi time, cancellations and diversions, with airport/airline breakdowns. Times are local, and reporting changes from airline mergers are documented. — [BTS on-time statistics](https://www.transtats.bts.gov/ONTIME/)

### Inferences

- **Proposal: “NYC Taxi Operations and Fare Analytics”** as the project domain. Prefer yellow trips first: richer monetary measures than the listed Citi Bike fields, simple public monthly files, and a readily available role-playing geography dimension. Citi Bike is an excellent fallback if a source ride ID is more important than fare analysis; BTS is compelling for operational reliability but adds aviation-specific timing/reporting semantics.
- **Proposed scaling ladder, not measured sizes or performance guarantees:**
  1. Tiny development fixture: deterministic 100,000-row sample from January 2024 after landing that file; separately use a contiguous week for date-pattern tests. Do not interpret a row sample as full-month demand.
  2. Small: all January 2024 trips plus the zone lookup.
  3. Medium: all 12 yellow months of 2024, or Q1 first if laptop resources are constrained.
  4. Stretch: 2024 plus 2025 yellow months; consider high-volume FHV only as a separately modeled fact, not a naïve schema union.
- Monthly URL template: `https://d37ci6vzurychx.cloudfront.net/trip-data/yellow_tripdata_{YYYY}-{MM}.parquet`. Pin an explicit file list rather than “latest” or remote wildcard discovery. The chosen baseline avoids making initial progress depend on an incomplete current year.
- Reproducibility contract: retain an acquisition manifest with full URL, retrieval timestamp, HTTP metadata if available, downloaded byte count, SHA-256, observed Parquet schema, footer row count, and observed min/max pickup time. Pin the zone CSV and dictionary too. Preserve the original bytes; do not assume a stable URL means immutable content.
- Measure actual downloaded bytes and total rows before setting laptop budgets. Report compressed source bytes, local table/index bytes, working memory, and peak temporary storage separately; do not infer RAM requirements from Parquet download size.

### Gaps

- Monthly files were identified from the official index, but their Parquet footers and object byte sizes were not inspected in this research. Do not claim an exact monthly/yearly row count, GB total, or runtime.
- The landing page does not provide an immutable versioned release contract or per-record correction feed. Local checksums freeze what the project acquired, not all future versions served from those URLs.
- The yellow dictionary is a semantic dictionary, not a guaranteed physical Parquet type contract for every historical file.

## 2. What fact grain, dimensions, and analytical questions make this a useful OLAP project?

### Takeaway

Use an atomic fact at **one published yellow-taxi trip record**, not one vehicle, customer, payment component, or zone-day. Retain that fact and build explicit day/hour-zone aggregates so the project teaches both drill-down and correct measure aggregation.

### Cited Findings

- TLC explicitly describes one row as one trip made by a licensed vehicle. Yellow data includes pickup/drop-off information, distance, and itemized fare information. — [User guide](https://www.nyc.gov/assets/tlc/downloads/pdf/trip_record_user_guide.pdf)
- The current yellow dictionary defines these semantic fields:
  - `VendorID`: TPEP technology provider; currently codes 1, 2, 6, 7, not a driver or taxi company identity.
  - `tpep_pickup_datetime`, `tpep_dropoff_datetime`: meter engaged/disengaged.
  - `passenger_count`; `trip_distance`, in taximeter-reported miles.
  - `RatecodeID`: final rate code, including standard, JFK, Newark, Nassau/Westchester, negotiated, group, and 99 null/unknown.
  - `store_and_fwd_flag`: record held in vehicle memory because no server connection; Y/N.
  - `PULocationID`, `DOLocationID`: TLC zone when meter engaged/disengaged.
  - `payment_type`: 0 Flex Fare, 1 credit card, 2 cash, 3 no charge, 4 dispute, 5 unknown, 6 voided.
  - Monetary fields: `fare_amount`, `extra`, `mta_tax`, `tip_amount`, `tolls_amount`, `improvement_surcharge`, `total_amount`, `congestion_surcharge`, `airport_fee`, `cbd_congestion_fee`.
  — [Yellow dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf)
- `tip_amount` contains credit-card tips, not cash tips; `total_amount` also excludes cash tips. `airport_fee` is defined for pickup at LaGuardia/JFK. The CBD charge starts January 5, 2025, distinct from the NYS `congestion_surcharge`. — [Yellow dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf)
- The downloaded lookup has columns `LocationID`, `Borough`, `Zone`, `service_zone`; it includes 264 “Unknown” and 265 “Outside of NYC.” Zone names are not unique: IDs 56/57 both use “Corona,” and IDs 103/104/105 share an island-zone name. — [Official lookup CSV](https://d37ci6vzurychx.cloudfront.net/misc/taxi_zone_lookup.csv)
- Taxi zones approximate neighborhoods and can be joined to trip location IDs; they are not precise trip coordinates. — [User guide](https://www.nyc.gov/assets/tlc/downloads/pdf/trip_record_user_guide.pdf)

### Inferences

All modeling and analytical tasks below are **project proposals based on the cited field definitions**, not TLC-provided warehouse tables.

- **`fact_yellow_trip` grain:** one retained source row. Keys: generated source-record ID; pickup/drop-off date and time keys; pickup/drop-off zone keys; vendor, payment, and rate keys. Preserve raw pickup/drop-off timestamps, all fare components, distance, passenger count, and store-and-forward flag. Add derived duration, quality flags, source file hash/name/month, batch ID, and ingestion timestamp.
- There is no trip/customer/driver/vehicle ID in the documented yellow schema. Generate an ingestion identity from source-file content hash plus reproducible row ordinal; it identifies a row in a particular file version, **not a durable business trip identity across corrected source files**. A content fingerprint is useful for duplicate profiling but is not proof that identical-value records are the same trip.
- Dimensions:
  - `dim_date`: day, week, ISO week/year, month, quarter, year, weekday/weekend; role-play for pickup and drop-off. Treat holiday enrichment as a separate sourced extension.
  - `dim_time`: hour/minute or minute-of-day, optionally named time bands; avoid a huge dimension with every possible timestamp.
  - `dim_zone`: `LocationID` as the source key, borough, zone, service zone; role-play as pickup and drop-off. Retain 264 and 265 as distinct source categories and a separate project “missing/unmapped” member.
  - `dim_vendor`, `dim_payment_type`, `dim_rate_code`: controlled mappings with “unrecognized code,” preserving original codes for drift detection. Do not silently reject newly seen valid vendor codes.
  - Start with a snapshotted zone dimension. Add effective-dated/SCD2 history only if real historical reference snapshots exist; any invented borough/zone renaming exercise must be explicitly synthetic.
- Monetary representation: retain source values unchanged in raw storage, normalize validated curated values to an explicit fixed-point money type, and document rounding/overflow rules. Keep missing values distinct from zero, especially for fields absent in older schemas.
- Additive measures: trip-record count, sums of eligible fare components, distance, and positive valid duration. Means/rates must retain numerators and denominators. P95/median are non-additive: do not average per-day P95s to derive a month’s P95. Report eligible-record counts for every filtered metric.
- Recommended derived marts:
  - `agg_hourly_pickups`: pickup date × hour × pickup zone × payment type (define exact included dimensions).
  - `agg_daily_routes`: pickup date × pickup zone × drop-off zone, with counts, distance/duration sums, fare sums, and eligible counts.
  - Avoid joining these marts to each other in ways that multiply records; compare separately against the atomic fact.
- Ten useful analytical questions, with explicit semantics:
  1. Which boroughs/zones dominate **recorded pickups** by hour, weekday, and month? Drill down year → month → day → hour.
  2. Which origin–destination pairs have the most trips and recorded total charges? Rank within each borough/month.
  3. How do median/P95 valid trip duration and distance vary by route/time? Require minimum sample counts.
  4. How do JFK/LaGuardia pickup patterns and recorded fare components differ from other zones? Use explicit zone IDs rather than a name substring.
  5. What is the credit-card recorded tip ratio by pickup zone/rate? Define `sum(tip_amount)/sum(fare_amount)` on an eligible credit-card/positive-fare population, not all-payment “tipping behavior.”
  6. How much of recorded total charges is metered fare, tips, tolls, and other charges? Reconcile rather than assume all component formulas are stable.
  7. What are month-over-month changes and rolling seven-day trip counts? Keep calendar gaps explicit and distinguish complete from incomplete periods.
  8. Which zone-hour combinations show unusually high/low recorded trip counts relative to comparable weekdays? This is anomaly detection, not proof of unmet passenger demand.
  9. What fraction of records has missing passenger counts, unknown zones, invalid durations, or anomalous charges, by month/vendor?
  10. How do aggregate totals change after a simulated late batch or corrected file, and do full recomputation and incremental maintenance agree?
- Guardrails: completed recorded trips do not reveal unmet demand, taxi availability, driver shifts, fuel costs, or profit. Recorded total passenger charges are not driver net income. Cross-year fare changes and pre/post-2025 comparisons are descriptive, not evidence that congestion pricing caused a change.

### Gaps

- Exact timestamp timezone/DST encoding is not specified in the dictionary text inspected here. Preserve timestamps as supplied; explicitly document any project assumption of NYC wall time, avoid calling naïve values UTC, and flag DST ambiguity in duration analysis.
- There is no documented basis here for customer cohorts, driver productivity, unique taxi counts, or causal congestion-pricing claims.
- Exact physical types, null rates, outlier rates, and component reconciliation behavior require profiling the selected actual files.

## 3. How should quality, late arrivals, corrections, and schema evolution be handled?

### Takeaway

Keep immutable source snapshots, make quality visible rather than silently deleting “bad trips,” and implement idempotent file-level reconciliation. Treat late/corrected record events as **explicitly simulated project scenarios** unless an actual new source snapshot is observed and compared.

### Cited Findings

- TLC does not guarantee yellow-trip accuracy; publication typically lags the trip month by two months to allow full vendor submissions, and physical schema standardization changes are possible. — [Official landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- `store_and_fwd_flag` describes delayed vehicle-to-vendor transmission, not a published record’s warehouse arrival time or a public revision sequence. — [Yellow dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf)
- TLC’s 2020 section documents submission extensions for smaller bases during COVID and says their trip/trip-related data will be updated as available. This is a historical, qualified example; it does not establish a current yellow-trip CDC contract. — [Official landing page, 2020 note](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page)
- 2025 adds a CBD fee field, while the dictionary distinguishes unknown codes, voided/no-charge/disputed payments, cash-tip omission, and special airport charges. Those meanings make indiscriminate “remove all zeros/negative values” cleaning unsafe. — [Official landing page](https://www.nyc.gov/site/tlc/about/tlc-trip-record-data.page); [Yellow dictionary](https://www.nyc.gov/assets/tlc/downloads/pdf/data_dictionary_trip_records_yellow.pdf)

### Inferences

The following are **proposed engineering policies and experiments**, not verified frequencies or a claim that every anomaly exists in the selected files.

- Raw layer: immutable original files and manifest; preserve every row and source code. Curated layer: typed normalized fields, generated lineage identifiers, and an auditable set of quality flags. Mart layer: metric-specific eligibility filters, prominently labeled.
- Profile/test: timestamp parseability and range; drop-off before pickup; zero/implausible durations and speeds; null/zero/negative distance; missing/implausible passenger counts; missing/unmapped zone keys; new vendor/payment/rate codes; negative/zero/extreme monetary values; exact-value duplicate groups; source file month versus pickup month; missing/new columns and physical-type changes.
- Flag out-of-file-month pickup times before deciding whether to quarantine them. A published monthly filename and event-time partition are different concepts; do not assume their equality as a source guarantee.
- Unknown zones 264/265 are source-defined categories, not automatically invalid records. Null passenger count is not zero passengers; unknown rate 99 is not the standard rate.
- Negative amounts are candidates for investigation, not automatically “refunds”: no inspected source explains every negative record. Preserve them; report signed totals separately from positive-trip operational metrics and quantify exclusions.
- Validate `total_amount` against component sums with an explicit rounding tolerance and version-aware rules. Never add `total_amount` to its components (double counting), or add a new fee twice by assuming old/new formulas without profiling.
- Absent pre-2025 `cbd_congestion_fee`: normalize to nullable field plus a schema-availability indicator. An analysis may coalesce absent fees to zero under a stated business convention; raw absence must remain distinguishable from a reported zero.
- No blind deduplication: repeat loading of the same file hash should be a no-op; identical-valued rows inside one official snapshot should be counted/profiled and retained unless there is independent evidence for removal.
- **Simulated arrival exercise:** select and withhold a deterministic subset of baseline records, publish the rest in batch A, then release the withheld subset in batch B with a later generated `ingested_at`. Keep original event timestamps. This teaches event time versus processing time and revisiting old aggregates; it is not TLC streaming data and not evidence those records arrived late at TLC.
- **Simulated correction exercise:** make a clearly separate scenario copy; alter selected monetary/location fields using stable project-owned record IDs, emit an update/version, and optionally simulate a deletion. Compare before/after counts, signed charge sums, affected date/zone aggregates, and time-travel snapshots if added. Neither generated record IDs nor update/delete timestamps originate in the public yellow dataset.
- **Real source-file replacement:** if the same URL later yields a different checksum, retain both versions and profile their differences. Without a stable trip business key, do not pretend a hash-based diff identifies authoritative row-level updates. Replace that source contribution as a unit and rebuild all affected event-date partitions/aggregates, including out-of-file-month events.
- Maintain source-to-target membership so removing an old snapshot’s rows does not accidentally remove overlapping records contributed by other files. Publish a manifest of which file versions are currently authoritative.
- **Idempotence and reconciliation acceptance criteria:**
  1. Reprocessing identical file hashes changes no row counts or charge totals.
  2. Raw rows equal retained curated rows plus explicitly quarantined rows under a clearly documented policy.
  3. Dimension joins do not multiply facts; missing matches are measured.
  4. Full recomputation and incremental marts agree on count and fixed-point sums after the late batch and correction exercise.
  5. A source-version replacement can be rerun and rolled back to the prior manifest.
  6. The 2024→2025 schema transition loads without inventing old source values or conflating CBD fee and congestion surcharge.
- Optional Iceberg learning value: snapshot the baseline and the explicitly labeled scenario revisions, demonstrate reproducible “as-of” analysis, and show which aggregates must change. This is an educational snapshot/change-management exercise, not a statement about official TLC Iceberg publication.

### Gaps

- No authoritative per-trip stable ID, modification timestamp, deletion log, CDC stream, correction SLA, or universally correct deduplication rule was found in the inspected yellow dictionary/landing page.
- Publication lag is documented; the frequency and extent of later yellow-file replacement or late trip revisions were not established.
- No actual file revision or anomaly prevalence was measured. Research provides quality tests and experiments, not fabricated data-quality findings.
