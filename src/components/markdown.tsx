import Link from "@/components/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Node = { type: string; value?: string; url?: string; children?: Node[] };
const MENTION = /(^|[^a-z0-9@/])@([a-z0-9][a-z0-9-]{1,28}[a-z0-9])/g;

/** Links @mentions to profiles and keeps single line breaks, as people expect in a forum. */
function forumText() {
  const walk = (node: Node) => {
    if (!node.children || ["link", "linkReference"].includes(node.type)) return;
    node.children = node.children.flatMap((child): Node[] => {
      if (child.type !== "text") { walk(child); return [child]; }
      return child.value!.split("\n").flatMap((line, i): Node[] => {
        const out: Node[] = i ? [{ type: "break" }] : [];
        let at = 0;
        for (const m of line.matchAll(MENTION)) {
          const start = m.index + m[1].length;
          if (start > at) out.push({ type: "text", value: line.slice(at, start) });
          out.push({ type: "link", url: `/uye/${m[2]}/`, children: [{ type: "text", value: `@${m[2]}` }] });
          at = start + m[2].length + 1;
        }
        if (at < line.length) out.push({ type: "text", value: line.slice(at) });
        return out;
      });
    });
  };
  return walk;
}

const OWN_IMAGES = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/images/`;

/** Formatted text. Raw HTML is shown as text and never runs; pictures load only from our own storage. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="post">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, () => forumText() as never]}
        components={{
          a: ({ href = "", children }) => href.startsWith("/") && !href.startsWith("//")
            ? <Link href={href}>{children}</Link>
            : <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc">{children}</a>,
          img: ({ src, alt }) => typeof src === "string" && src.startsWith(OWN_IMAGES)
            ? <img src={src} alt={alt ?? ""} loading="lazy" />
            : <a href={String(src ?? "")} target="_blank" rel="noopener noreferrer nofollow ugc">{alt || String(src ?? "")}</a>,
          input: (p) => <input {...p} aria-label={p.checked ? "✓" : "–"} />,
        }}
      >{children}</ReactMarkdown>
    </div>
  );
}
