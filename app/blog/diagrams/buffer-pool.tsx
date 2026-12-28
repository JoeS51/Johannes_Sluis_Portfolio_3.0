import styles from "./buffer-pool.module.css";

const pageXs = [86, 112, 138, 164, 190, 216];
const cached = [true, true, false, true, false, true];

export function BufferPoolDiagram() {
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 320 400" role="img" aria-labelledby="buffer-pool-title">
        <title id="buffer-pool-title">
          A client reads pages from the buffer pool in Postgres memory. Pages are only loaded from disk into the buffer pool on a cache miss.
        </title>

        {/* Postgres */}
        <rect className={styles.outer} x="20" y="84" width="280" height="308" />
        <text className={styles.eyebrow} x="32" y="102">POSTGRES</text>

        {/* Client → buffer pool */}
        <rect className={styles.box} x="100" y="8" width="120" height="44" />
        <text className={styles.label} x="160" y="35" textAnchor="middle">Client</text>
        <line className={styles.wire} x1="160" y1="52" x2="160" y2="114" />
        <path className={styles.head} d="M155.5 113 160 120 164.5 113Z" />
        <text className={styles.note} x="170" y="76">read</text>

        {/* Buffer pool */}
        <rect className={styles.box} x="60" y="120" width="200" height="100" />
        <text className={styles.label} x="160" y="148" textAnchor="middle">Buffer pool</text>
        <text className={styles.note} x="160" y="166" textAnchor="middle">memory</text>
        {pageXs.map((x, i) => (
          <rect key={x} className={styles.page} data-cached={cached[i]} x={x} y="184" width="18" height="18" />
        ))}

        {/* Disk → buffer pool, only on a miss */}
        <line className={styles.miss} x1="160" y1="276" x2="160" y2="227" />
        <path className={styles.missHead} d="M155.5 228 160 221 164.5 228Z" />
        <text className={styles.note} x="170" y="252">on miss</text>

        {/* Disk */}
        <rect className={styles.box} x="60" y="276" width="200" height="100" />
        <text className={styles.label} x="160" y="304" textAnchor="middle">Disk</text>
        <text className={styles.note} x="160" y="322" textAnchor="middle">data pages</text>
        {pageXs.map((x) => (
          <rect key={x} className={styles.page} x={x} y="340" width="18" height="18" />
        ))}
      </svg>
    </figure>
  );
}
