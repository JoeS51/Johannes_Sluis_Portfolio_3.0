import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "../../content/writing";
import { InkTitle } from "../ink-specs";
import { formatEnglishDate } from "./format";

const description = "Articles by Joe Sluis about databases, software internals, and side projects.";

export const metadata: Metadata = {
  title: "Writing",
  description,
  alternates: { canonical: "/blog" },
  openGraph: { title: "Writing", description, url: "/blog" },
};

export default function Page() {
  const posts = getAllPosts();
  return (
    <div className="ink-sheet">
      <InkTitle ja="ライティング" title="Writing" />
      <ol className="ink-posts ink-articles">
        {posts.map((post) => (
          <li key={post.slug}>
            <p className="ink-post-meta" lang="ja">
              <time dateTime={post.frontmatter.date}>{formatEnglishDate(post.frontmatter.date)}</time>・{post.frontmatter.readingTime} min read
            </p>
            <Link className="ink-post-title" href={`/blog/${post.slug}`}>{post.frontmatter.title}</Link>
            {post.frontmatter.subtitle && <p className="ink-articles-subtitle">{post.frontmatter.subtitle}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
