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

So is Postgres's buffer pool good? And what makes a buffer pool *good*?

### What is a buffer pool?
Before I get too ahead of myself, let me explain what the buffer pool is and what it is for. (Most) databases store their data on disk but fetching that data from disk on every read can be expensive. 
To speed up reads, databases take the data pages on disk and bring it into memory(RAM) where data access is much faster. The section of memory that holds those pages from disk is what we call the *buffer pool*.
So essentially, you can think of the buffer pool as a cache between the client and the data pages on disk. And because the buffer pool is essentially just a cache, the same properties that make a good cache, make a
buffer pool like....

`,
};

export default post;
