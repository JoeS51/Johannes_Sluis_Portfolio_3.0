const post = {
  slug: 'how-good-is-postgres-buffer-pool',
  frontmatter: {
    title: 'How Good Is Postgres’s Buffer Pool?',
    description: 'Putting Postgres’s buffer pool to the test and seeing how it holds up.',
    date: '2026-12-27',
    tags: ['Database internals'],
    readingTime: 1,
    cover: null,
  },
  content: `
First things first, Postgres often uses the term **shared buffers** rather than buffer pool. It is one of those things where everyone chose a different name for the same concept, but from here on out,
I'll use both terms interchangeably.

So is Postgres's buffer pool good? And what makes a buffer pool actually *good*?

### What is a buffer pool?
Before I get too ahead of myself, let me explain what the buffer pool is and what it is for. Databases typically store their data on disk but fetching that data from disk on every read can be expensive. 
To speed up reads, databases take the data pages on disk and bring it into memory (RAM) where data access is much faster. The section of memory that holds those pages is what we call the *buffer pool*. The buffer pool cannot hold
*all* the data pages in memory, so it needs to do a good job of managing the pages in memory and keeping the right pages cached. You can think of the buffer pool as a cache between the database clients and the data pages on disk.

Because the buffer pool is essentially just a cache, the same properties that make a good cache, make a
good buffer pool. For example, it's important for any buffer pool to have a high cache hit ratios, a suitable eviction policy, low latency, and more. This is the criteria which I'll use to determine whether Postgres's buffer pool is good.

### How does Postgres's buffer pool work?


[[BUFFER_POOL_DIAGRAM]]

### Eviction policy

- draw a diagram for how lock eviction works and how it isnt optimal

### Ring buffers

- discuss how postgres has an optimization that ensures we dont fill the whole buffer pool when we do seq scan

### Managing dirty pages

if we only wrote out dirty pages when we needed to free up space in shared buffers then things would get slow. so postgres will preemptively write out dirty pages back to disk to frontload that cost

### Buffered I/O problem

- this makes it so shared buffers cant be that big
- something we do in horizondb and other postgres adjacent databases is use direct io and then make shared buffers much bigger

### So what's the verdict?

- compare it to mysql or sql server

### References
- interdb
- postgres 14 internals
`,
};

export default post;
