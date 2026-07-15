import { marked } from "marked";

// Supported upload types -> turned into a new editable rich-text document.
export const SUPPORTED_EXTENSIONS = [".txt", ".md", ".markdown", ".docx"] as const;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export interface ImportResult {
  title: string;
  html: string;
}

export function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

export function isSupportedFile(filename: string): boolean {
  return (SUPPORTED_EXTENSIONS as readonly string[]).includes(
    getExtension(filename)
  );
}

/** Derive a sensible document title from the uploaded file name. */
export function titleFromFilename(filename: string): string {
  const base = filename.replace(/\\/g, "/").split("/").pop() ?? filename;
  const ext = getExtension(base);
  const stem = ext ? base.slice(0, -ext.length) : base;
  const cleaned = stem.replace(/[_-]+/g, " ").trim();
  return cleaned.length > 0 ? cleaned : "Imported document";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Plain text -> HTML: each non-empty line becomes a paragraph. */
export function textToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const paragraphs = normalized
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      const withBreaks = block
        .split("\n")
        .map((line) => escapeHtml(line))
        .join("<br>");
      return `<p>${withBreaks}</p>`;
    });
  return paragraphs.join("");
}

/** Markdown -> HTML via marked. */
export function markdownToHtml(md: string): string {
  return marked.parse(md, { async: false }) as string;
}

/**
 * Convert an uploaded file buffer into importable HTML.
 * .docx conversion (mammoth) is dynamically imported so this module stays
 * usable in pure-logic unit tests without the native dependency.
 */
export async function convertFileToHtml(
  filename: string,
  buffer: Buffer
): Promise<ImportResult> {
  const ext = getExtension(filename);
  const title = titleFromFilename(filename);

  if (ext === ".md" || ext === ".markdown") {
    return { title, html: markdownToHtml(buffer.toString("utf-8")) };
  }
  if (ext === ".docx") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.convertToHtml({ buffer });
    return { title, html: value || "<p></p>" };
  }
  if (ext === ".txt") {
    return { title, html: textToHtml(buffer.toString("utf-8")) };
  }

  throw new Error(`Unsupported file type: ${ext || "unknown"}`);
}
