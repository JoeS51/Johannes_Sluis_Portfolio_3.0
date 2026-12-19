import Link from "next/link";

export function BackArrow({ href = "/experiments" }: { href?: "/experiments" | "/databases" }) {
  return (
    <Link className="ink-back" href={href} aria-label={`Back to ${href.slice(1)}`}>
      ←
    </Link>
  );
}
