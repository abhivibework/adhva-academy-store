import { Fragment, type ReactNode } from "react";

/**
 * A small, dependency-free Markdown renderer for blog articles.
 *
 * It returns React elements (never raw HTML), so article text cannot inject
 * scripts. Supported syntax:
 *   # / ## / ### / #### headings, paragraphs, blank-line separation
 *   - or * bullet lists, 1. numbered lists, > quotes, --- dividers
 *   ``` fenced code blocks, ![alt](https://image) images on their own line
 *   inline **bold**, *italic*, `code`, [link](https://…)
 */

type Block =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; text: string }
  | { kind: "image"; alt: string; src: string }
  | { kind: "rule" };

const BULLET = /^\s*[-*+]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^(#{1,4})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const IMAGE_LINE = /^\s*!\[([^\]]*)\]\(([^)\s]+)\)\s*$/;

export function safeUrl(raw: string, { image = false } = {}) {
  const url = raw.trim();
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (!image && url.startsWith("#")) return url;
  try {
    const parsed = new URL(url);
    const allowed = image ? ["https:", "http:"] : ["https:", "http:", "mailto:"];
    return allowed.includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  const isBlockStart = (line: string) =>
    HEADING.test(line) ||
    RULE.test(line) ||
    BULLET.test(line) ||
    NUMBERED.test(line) ||
    line.trimStart().startsWith(">") ||
    line.trimStart().startsWith("```") ||
    IMAGE_LINE.test(line);

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.trimStart().startsWith("```")) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence (or end of input)
      blocks.push({ kind: "code", text: code.join("\n") });
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      // A single # inside an article is shown as h2: the page title is the h1.
      const level = Math.min(4, Math.max(2, heading[1].length + (heading[1].length === 1 ? 1 : 0)));
      blocks.push({ kind: "heading", level: level as 2 | 3 | 4, text: heading[2] });
      i += 1;
      continue;
    }

    if (RULE.test(line)) {
      blocks.push({ kind: "rule" });
      i += 1;
      continue;
    }

    const image = line.match(IMAGE_LINE);
    if (image) {
      blocks.push({ kind: "image", alt: image[1], src: image[2] });
      i += 1;
      continue;
    }

    if (line.trimStart().startsWith(">")) {
      const quote: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith(">")) {
        quote.push(lines[i].trimStart().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ kind: "quote", text: quote.join("\n") });
      continue;
    }

    if (BULLET.test(line) || NUMBERED.test(line)) {
      const ordered = !BULLET.test(line);
      const pattern = ordered ? NUMBERED : BULLET;
      const items: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        const match = lines[i].match(pattern);
        if (match) {
          items.push(match[1]);
        } else if (items.length && !isBlockStart(lines[i])) {
          items[items.length - 1] += ` ${lines[i].trim()}`;
        } else {
          break;
        }
        i += 1;
      }
      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ kind: "paragraph", text: paragraph.join("\n") });
  }

  return blocks;
}

const INLINE =
  /(`[^`]+`)|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))/;

function renderInline(text: string, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;

  while (rest) {
    const match = rest.match(INLINE);
    if (!match || match.index === undefined) {
      out.push(...withLineBreaks(rest, `${keyPrefix}-${n}`));
      break;
    }
    if (match.index > 0) {
      out.push(...withLineBreaks(rest.slice(0, match.index), `${keyPrefix}-${n}`));
    }
    const token = match[0];
    const key = `${keyPrefix}-${n}-t`;

    if (match[1]) {
      out.push(
        <code key={key} className="bg-[#f4f1ea] px-1.5 py-0.5 text-[0.9em]">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (match[2]) {
      out.push(<strong key={key}>{renderInline(token.slice(2, -2), key)}</strong>);
    } else if (match[3]) {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    } else if (match[4]) {
      const link = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      const href = link ? safeUrl(link[2]) : null;
      if (link && href) {
        const external = /^https?:/i.test(href);
        out.push(
          <a
            key={key}
            href={href}
            className="text-gold-dark underline underline-offset-2 hover:text-foreground"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {renderInline(link[1], key)}
          </a>,
        );
      } else {
        out.push(link ? link[1] : token);
      }
    }

    rest = rest.slice(match.index + token.length);
    n += 1;
  }

  return out;
}

function withLineBreaks(text: string, key: string): ReactNode[] {
  return text.split("\n").map((part, index) => (
    <Fragment key={`${key}-${index}`}>
      {index > 0 ? <br /> : null}
      {part}
    </Fragment>
  ));
}

export function Markdown({ source }: { source: string }) {
  const blocks = parseMarkdown(source);

  return (
    <div className="space-y-6 text-[1.075rem] leading-relaxed text-foreground/90">
      {blocks.map((block, index) => {
        const key = `b${index}`;
        switch (block.kind) {
          case "heading": {
            const Tag = `h${block.level}` as "h2" | "h3" | "h4";
            const size =
              block.level === 2 ? "text-3xl pt-4" : block.level === 3 ? "text-2xl pt-2" : "text-xl";
            return (
              <Tag key={key} className={`font-serif tracking-tight text-foreground ${size}`}>
                {renderInline(block.text, key)}
              </Tag>
            );
          }
          case "paragraph":
            return <p key={key}>{renderInline(block.text, key)}</p>;
          case "list": {
            const Tag = block.ordered ? "ol" : "ul";
            return (
              <Tag
                key={key}
                className={`space-y-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"} marker:text-gold-dark`}
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </Tag>
            );
          }
          case "quote":
            return (
              <blockquote
                key={key}
                className="border-l-2 border-gold pl-5 font-serif text-xl italic text-foreground/80"
              >
                {renderInline(block.text, key)}
              </blockquote>
            );
          case "code":
            return (
              <pre
                key={key}
                className="overflow-x-auto border border-line bg-[#f4f1ea] p-4 text-sm leading-normal"
              >
                <code>{block.text}</code>
              </pre>
            );
          case "image": {
            const src = safeUrl(block.src, { image: true });
            if (!src) return null;
            return (
              <figure key={key}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={block.alt} loading="lazy" className="w-full border border-line" />
                {block.alt ? (
                  <figcaption className="mt-2 text-center text-sm text-muted">{block.alt}</figcaption>
                ) : null}
              </figure>
            );
          }
          case "rule":
            return <hr key={key} className="mx-auto w-24 border-gold" />;
        }
      })}
    </div>
  );
}

/** Plain-text version of an article, for excerpts and reading time. */
export function markdownToPlainText(source: string) {
  return source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function readingMinutes(source: string) {
  const words = markdownToPlainText(source).split(" ").filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}
