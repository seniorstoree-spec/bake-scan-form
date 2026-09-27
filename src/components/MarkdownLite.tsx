/** Minimal markdown renderer: headings, bullets, bold. */
function inline(s: string) {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part
  );
}

export default function MarkdownLite({ text }: { text: string }) {
  return (
    <div className="space-y-1.5">
      {text.split("\n").map((line, i) => {
        const t = line.trim();
        if (!t) return null;
        if (t.startsWith("#")) {
          return (
            <p key={i} className="pt-2 text-sm font-bold text-foreground">
              {inline(t.replace(/^#+\s*/, ""))}
            </p>
          );
        }
        if (/^([-*•]|\d+[.)])\s+/.test(t)) {
          return (
            <p key={i} className="pr-3 text-foreground before:ml-1 before:text-accent before:content-['•']">
              {inline(t.replace(/^([-*•]|\d+[.)])\s+/, ""))}
            </p>
          );
        }
        return <p key={i} className="text-foreground">{inline(t)}</p>;
      })}
    </div>
  );
}
