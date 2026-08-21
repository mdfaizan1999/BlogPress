"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import MarkdownContent from "./markdown-content";

type Tool = { label: string; title: string; prefix: string; suffix?: string; placeholder?: string; line?: boolean };

const tools: Tool[] = [
  { label: "H2", title: "Heading", prefix: "## ", line: true, placeholder: "Section heading" },
  { label: "H3", title: "Subheading", prefix: "### ", line: true, placeholder: "Subheading" },
  { label: "B", title: "Bold · Ctrl/⌘ B", prefix: "**", suffix: "**", placeholder: "bold text" },
  { label: "I", title: "Italic · Ctrl/⌘ I", prefix: "*", suffix: "*", placeholder: "italic text" },
  { label: "❝", title: "Quote", prefix: "> ", line: true, placeholder: "A memorable quote" },
  { label: "• List", title: "Bullet list", prefix: "- ", line: true, placeholder: "List item" },
  { label: "1. List", title: "Numbered list", prefix: "1. ", line: true, placeholder: "List item" },
  { label: "↗ Link", title: "Link · Ctrl/⌘ K", prefix: "[", suffix: "](https://)", placeholder: "link text" },
  { label: "</>", title: "Inline code", prefix: "`", suffix: "`", placeholder: "code" },
];

export default function MarkdownEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [mode, setMode] = useState<"write" | "preview">("write");
  const textarea = useRef<HTMLTextAreaElement>(null);

  function format(tool: Tool) {
    const element = textarea.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    if (tool.line) {
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const lineEnd = value.indexOf("\n", end);
      const blockEnd = end > start ? end : lineEnd === -1 ? value.length : lineEnd;
      const block = value.slice(lineStart, blockEnd);
      const replacement = block.trim() ? block.split("\n").map((line) => `${tool.prefix}${line}`).join("\n") : `${tool.prefix}${tool.placeholder || ""}`;
      onChange(`${value.slice(0, lineStart)}${replacement}${value.slice(blockEnd)}`);
      requestAnimationFrame(() => {
        element.focus();
        element.setSelectionRange(lineStart + tool.prefix.length, lineStart + replacement.length);
      });
      return;
    }
    const selected = value.slice(start, end) || tool.placeholder || "";
    const insertStart = start;
    const prefix = tool.prefix;
    const suffix = tool.suffix || "";
    const replacement = `${prefix}${selected}${suffix}`;
    const next = `${value.slice(0, insertStart)}${replacement}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      element.focus();
      const selectionStart = insertStart + prefix.length;
      element.setSelectionRange(selectionStart, selectionStart + selected.length);
    });
  }

  function divider() {
    const element = textarea.current;
    if (!element) return;
    const start = element.selectionStart;
    const insert = "\n\n---\n\n";
    onChange(`${value.slice(0, start)}${insert}${value.slice(element.selectionEnd)}`);
    requestAnimationFrame(() => { element.focus(); element.setSelectionRange(start + insert.length, start + insert.length); });
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    const tool = key === "b" ? tools[2] : key === "i" ? tools[3] : key === "k" ? tools[7] : null;
    if (!tool) return;
    event.preventDefault(); format(tool);
  }

  return <section className="markdown-editor">
    <header className="markdown-toolbar">
      <div>{tools.map((tool) => <button type="button" key={tool.title} title={tool.title} aria-label={tool.title} onClick={() => format(tool)}>{tool.label}</button>)}<button type="button" title="Divider" aria-label="Insert divider" onClick={divider}>—</button></div>
      <nav aria-label="Editor view"><button type="button" className={mode === "write" ? "active" : ""} onClick={() => setMode("write")}>Write</button><button type="button" className={mode === "preview" ? "active" : ""} onClick={() => setMode("preview")}>Preview</button></nav>
    </header>
    {mode === "write" ? <textarea ref={textarea} aria-label="Full article in Markdown" className="body-input markdown-source" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={keyDown} placeholder="Start writing your full article…\n\nUse the toolbar or write Markdown directly." spellCheck /> : <MarkdownContent content={value || "Your formatted article preview will appear here."} className="markdown-preview" />}
    <footer><span>Markdown supported</span><span><kbd>⌘/Ctrl</kbd> + B, I or K</span></footer>
  </section>;
}
