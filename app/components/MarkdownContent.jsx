function inline(text) {
  return String(text).split(/(\*\*[^*]+\*\*|\[[^\]]+\]\((?:https:\/\/[^)]+|\/(?!\/)[^)]+)\))/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2,-2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^)]+|\/(?!\/)[^)]+)\)$/);
    if (link) return <a key={i} href={link[2]} className="text-blue-700 underline break-words">{link[1]}</a>;
    return part;
  });
}
export default function MarkdownContent({ content }) {
  const lines = String(content || "").split(/\r?\n/).map(s => s.trim());
  const blocks = [];
  const cells = line => line.replace(/^\||\|$/g, "").split("|").map(s => s.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    if (line.startsWith("|") && /^\|?[\s|:-]+\r?$/.test(lines[i+1] || "")) {
      const headings = cells(line), rows = [];
      i += 2;
      while (i < lines.length && lines[i].startsWith("|")) { rows.push(cells(lines[i])); i++; }
      i--;
      blocks.push(<div key={i} className="overflow-x-auto"><table className="w-full border-collapse text-left"><thead><tr>{headings.map((h,j)=><th key={j} scope="col" className="border p-2">{inline(h)}</th>)}</tr></thead><tbody>{rows.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k} className="border p-2">{inline(c)}</td>)}</tr>)}</tbody></table></div>);
    } else if (/^#{1,3} /.test(line)) {
      const heading = line.replace(/^#+ /, "");
      const Tag = line.startsWith("### ") ? "h3" : "h2";
      blocks.push(<Tag key={i} className="pt-4 text-xl font-bold text-slate-950">{heading}</Tag>);
    } else if (/^- /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line), pattern = ordered ? /^\d+\. / : /^- /, items = [];
      while (i < lines.length && pattern.test(lines[i])) { items.push(lines[i].replace(pattern, "")); i++; }
      i--;
      const Tag = ordered ? "ol" : "ul";
      blocks.push(<Tag key={i} className={ordered ? "list-decimal space-y-1 pl-6" : "list-disc space-y-1 pl-6"}>{items.map((x,j)=><li key={j}>{inline(x)}</li>)}</Tag>);
    } else blocks.push(<p key={i}>{inline(line.replace(/^> /, ""))}</p>);
  }
  return <div className="space-y-4 text-sm leading-7 text-slate-700 md:text-base">{blocks}</div>;
}
