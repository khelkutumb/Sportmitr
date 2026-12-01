import { Fragment, type ReactNode } from "react";

function inlineParts(text: string): ReactNode[] {
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  return text.split(pattern).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

/**
 * Small, dependency-free Markdown subset for published editorial copy.
 * React renders all content as text; raw HTML and embedded scripts are never interpreted.
 */
export function SafeMarkdown({ source }: { source: string }) {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(<p key={blocks.length}>{inlineParts(paragraph.join(" "))}</p>);
    paragraph = [];
  };
  const flushList = () => {
    if (!listItems.length) return;
    blocks.push(
      <ul key={blocks.length}>
        {listItems.map((item, index) => <li key={index}>{inlineParts(item)}</li>)}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((line) => {
    const value = line.trim();
    if (!value) {
      flushParagraph();
      flushList();
      return;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(value);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      const children = inlineParts(heading[2]);
      if (level === 1) blocks.push(<h2 key={blocks.length}>{children}</h2>);
      else if (level === 2) blocks.push(<h3 key={blocks.length}>{children}</h3>);
      else blocks.push(<h4 key={blocks.length}>{children}</h4>);
      return;
    }
    const item = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(value);
    if (item) {
      flushParagraph();
      listItems.push(item[1]);
      return;
    }
    flushList();
    paragraph.push(value);
  });
  flushParagraph();
  flushList();

  return <div className="safe-markdown">{blocks}</div>;
}
