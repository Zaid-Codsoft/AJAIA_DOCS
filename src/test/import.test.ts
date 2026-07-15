import { describe, it, expect } from "vitest";
import {
  getExtension,
  isSupportedFile,
  titleFromFilename,
  textToHtml,
  markdownToHtml,
  convertFileToHtml,
} from "@/lib/import";

describe("getExtension / isSupportedFile", () => {
  it("extracts lowercase extensions", () => {
    expect(getExtension("Report.DOCX")).toBe(".docx");
    expect(getExtension("notes.md")).toBe(".md");
    expect(getExtension("no-extension")).toBe("");
  });

  it("accepts supported types and rejects others", () => {
    expect(isSupportedFile("a.txt")).toBe(true);
    expect(isSupportedFile("a.md")).toBe(true);
    expect(isSupportedFile("a.docx")).toBe(true);
    expect(isSupportedFile("a.pdf")).toBe(false);
    expect(isSupportedFile("a.exe")).toBe(false);
  });
});

describe("titleFromFilename", () => {
  it("strips the extension and tidies separators", () => {
    expect(titleFromFilename("meeting_notes-2024.md")).toBe("meeting notes 2024");
    expect(titleFromFilename("path/to/My File.txt")).toBe("My File");
  });
  it("falls back when the name is empty", () => {
    expect(titleFromFilename(".txt")).toBe("Imported document");
  });
});

describe("textToHtml", () => {
  it("wraps blocks in paragraphs and escapes HTML", () => {
    const html = textToHtml("Hello world\n\nSecond <b>block</b>");
    expect(html).toContain("<p>Hello world</p>");
    expect(html).toContain("&lt;b&gt;block&lt;/b&gt;");
  });

  it("converts single newlines within a block to <br>", () => {
    expect(textToHtml("line1\nline2")).toBe("<p>line1<br>line2</p>");
  });
});

describe("markdownToHtml", () => {
  it("converts markdown syntax to HTML", () => {
    const html = markdownToHtml("# Title\n\n- item one\n- item two");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<li>item one</li>");
  });
});

describe("convertFileToHtml", () => {
  it("imports a .txt file", async () => {
    const result = await convertFileToHtml(
      "hello.txt",
      Buffer.from("Just some text")
    );
    expect(result.title).toBe("hello");
    expect(result.html).toBe("<p>Just some text</p>");
  });

  it("imports a .md file", async () => {
    const result = await convertFileToHtml(
      "readme.md",
      Buffer.from("## Heading")
    );
    expect(result.title).toBe("readme");
    expect(result.html).toContain("<h2>Heading</h2>");
  });

  it("rejects unsupported types", async () => {
    await expect(
      convertFileToHtml("image.png", Buffer.from(""))
    ).rejects.toThrow(/Unsupported/);
  });
});
