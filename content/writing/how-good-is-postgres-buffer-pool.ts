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
One of the things I find most confusing about the buffer pool is its naming. Usually when people refer to the "buffer pool", what they are actually talking about is 
the **buffer pool manager** or buffer manager for short. I got confused several times while writing this article myself. It's like when people say "he's behind bars"
when they are really referring to that person being in jail. It's not necessarily wrong, but if you had to explain to somebody what this phrase means then it gets confusing to bring up without mentioning jail.

Anyways, with that being said, is Postgres's buffer manager good? And what actually makes a good buffer manager?

### What is a buffer pool?
Databases typically store their data on disk but fetching that data from disk can be expensive. 
To speed things up, databases will take the data on disk and bring it into memory (RAM) where data access is much faster. The section of memory that holds those data pages is what we call the *buffer pool*. The buffer pool cannot hold
*all* the data pages in memory, so it needs to do a good job of managing the pages in memory and keeping the right pages cached. You can think of the buffer pool as a cache between the database client(s) and the data pages on disk.

Because the buffer pool is essentially just a cache, the same properties that make a good cache, make a
good buffer pool. For example, it's important for any buffer pool to have a high cache hit ratios, a suitable eviction policy, low latency, and more. This is the criteria which I'll use to determine whether Postgres's buffer pool is good.

### How does Postgres's buffer pool work?

Postgres stores all of its data on disk in 8 KB **pages**. A single prod database will likely have many, many pages, and these pages are what we put inside
the buffer pool. Each page can be uniquely identified by a **BufferTag** which is just a struct that has information like ... For the sake of simplicity, it 
isn't super important what exactly the buffer tag is, so I'll just refer to this identifier as the page id from now on.

Postgres's buffer manager has three main components:
1. Buffer pool (shared buffers) - the array that holds the pages
2. Buffer descriptor - an array that holds metadata about each of those pages in the buffer pool
3. Buffer table - a hash table that maps a page id to the index in the buffer pool array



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
