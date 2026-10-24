import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN = 64;
const FONT_SIZE = 11;
const LINE_H = 15;

// The built-in font can't draw every character; replace the ones it can't.
function sanitize(text: string, font: PDFFont) {
  let out = "";
  for (const ch of text.replace(/\r\n?/g, "\n").replace(/\t/g, "    ")) {
    if (ch === "\n") {
      out += ch;
      continue;
    }
    try {
      font.encodeText(ch);
      out += ch;
    } catch {
      out += "?";
    }
  }
  return out;
}

function wrap(paragraph: string, font: PDFFont, size: number, maxW: number) {
  const words = paragraph.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxW) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function letterToPdf(text: string, title: string) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const clean = sanitize(text, font);
  const maxW = PAGE_W - MARGIN * 2;

  let page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  for (const para of clean.split("\n")) {
    const lines = para.trim() === "" ? [""] : wrap(para, font, FONT_SIZE, maxW);
    for (const line of lines) {
      if (y < MARGIN) {
        page = pdf.addPage([PAGE_W, PAGE_H]);
        y = PAGE_H - MARGIN;
      }
      if (line) {
        page.drawText(line, { x: MARGIN, y, size: FONT_SIZE, font, color: rgb(0, 0, 0) });
      }
      y -= LINE_H;
    }
  }
  return pdf.save();
}

export function pdfFileName(senderName: string | null) {
  const base = (senderName ?? "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return base ? `Cover_Letter_${base}.pdf` : "Cover_Letter.pdf";
}