import { PDFDocument, StandardFonts, rgb, type PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "node:fs/promises";
import path from "node:path";

/* ------------------------------------------------------------------ */
/* Page and type settings (points, A4)                                 */
/* ------------------------------------------------------------------ */

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 70.9; // 2.5 cm
const TOP = 53.9;
const BOTTOM = PAGE_H - 56.7;
const TEXT_W = PAGE_W - 2 * MARGIN_X;

const NAME_SIZE = 14;
const BODY_SIZE = 10.5;
const SMALL_SIZE = 9.5;

// Height of one line box, and where the baseline sits inside it (Carlito).
const BOX = 1.2207;
const ASCENT = 0.952;

const BLACK = rgb(0, 0, 0);
const GREY = rgb(0.4, 0.4, 0.4);

/* ------------------------------------------------------------------ */
/* Fonts                                                               */
/* ------------------------------------------------------------------ */

// Carlito's ligatures (ti, ft, fi) get wrong spacing in pdf-lib, so turn them off.
const NO_LIGATURES = { liga: false, clig: false, dlig: false, rlig: false, calt: false };

let fontFiles: Promise<[Uint8Array, Uint8Array]> | null = null;

function loadFontFiles() {
  fontFiles ??= Promise.all([
    readFile(path.join(process.cwd(), "src", "lib", "pdf", "fonts", "Carlito-Regular.ttf")),
    readFile(path.join(process.cwd(), "src", "lib", "pdf", "fonts", "Carlito-Bold.ttf")),
  ]);
  return fontFiles;
}

async function embedFonts(doc: PDFDocument): Promise<{ regular: PDFFont; bold: PDFFont }> {
  try {
    const [regularBytes, boldBytes] = await loadFontFiles();
    doc.registerFontkit(fontkit);
    return {
      regular: await doc.embedFont(regularBytes, { subset: false, features: NO_LIGATURES }),
      bold: await doc.embedFont(boldBytes, { subset: false, features: NO_LIGATURES }),
    };
  } catch (e) {
    // A missing font file must never block an application from going out.
    console.error("Letter fonts could not be loaded, using Helvetica instead", e);
    fontFiles = null;
    return {
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
    };
  }
}

/* ------------------------------------------------------------------ */
/* Reading the letter text                                             */
/* ------------------------------------------------------------------ */

const SALUTATION = /^(dear|sehr geehrte)/i;
const CLOSING =
  /^(kind regards|best regards|yours sincerely|yours faithfully|sincerely|mit freundlichen gr(ü|ue)(ß|ss)en)/i;
const ENCLOSURE = /^(enclosures?|anlagen?)\b/i;
const SUBJECT = /^(application|bewerbung|re:|subject|betreff)/i;
const DATEISH = /\b(19|20)\d{2}\b/;

type Letter = {
  sender: string[];
  recipient: string[];
  date: string | null;
  subject: string | null;
  salutation: string;
  paragraphs: string[];
  closing: string | null;
  nameLines: string[];
  enclosure: string | null;
};

function toBlocks(raw: string) {
  return raw
    .replace(/\r\n?/g, "\n")
    .trim()
    .split(/\n[ \t]*\n/)
    .map((b) =>
      b
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
    )
    .filter((b) => b.length > 0);
}

// Returns null when the text does not follow the usual letter layout, so the
// caller can fall back to plain paragraphs.
function parseLetter(blocks: string[][]): Letter | null {
  const salIdx = blocks.findIndex((b) => SALUTATION.test(b[0]));
  if (salIdx < 0 || salIdx > 6) return null;

  const head = blocks.slice(0, salIdx);
  const sender = head[0] ?? [];
  const rest = head.slice(1);

  let date: string | null = null;
  const dateIdx = rest.findIndex(
    (b) => b.length === 1 && b[0].length < 40 && DATEISH.test(b[0])
  );
  if (dateIdx >= 0) {
    date = rest[dateIdx][0];
    rest.splice(dateIdx, 1);
  }

  let subject: string | null = null;
  const last = rest[rest.length - 1];
  if (last && last.length === 1 && (SUBJECT.test(last[0]) || rest.length >= 2)) {
    subject = last[0];
    rest.pop();
  }
  const recipient = rest.flat();

  const salBlock = blocks[salIdx];
  const salutation = salBlock[0];
  const after = blocks.slice(salIdx + 1);
  const paragraphs: string[] = [];
  if (salBlock.length > 1) paragraphs.push(salBlock.slice(1).join(" "));

  let closingIdx = -1;
  for (let i = after.length - 1; i >= 0; i--) {
    if (CLOSING.test(after[i][0])) {
      closingIdx = i;
      break;
    }
  }

  if (closingIdx < 0) {
    for (const b of after) paragraphs.push(b.join(" "));
    return {
      sender, recipient, date, subject, salutation, paragraphs,
      closing: null, nameLines: [], enclosure: null,
    };
  }

  for (const b of after.slice(0, closingIdx)) paragraphs.push(b.join(" "));
  const closing = after[closingIdx][0];
  const trailing = [...after[closingIdx].slice(1), ...after.slice(closingIdx + 1).flat()];
  const enclosure = trailing.find((l) => ENCLOSURE.test(l)) ?? null;
  const nameLines = trailing.filter((l) => !ENCLOSURE.test(l));

  return { sender, recipient, date, subject, salutation, paragraphs, closing, nameLines, enclosure };
}

/* ------------------------------------------------------------------ */
/* Drawing                                                             */
/* ------------------------------------------------------------------ */

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxW) {
      cur = test;
      continue;
    }
    if (cur) {
      lines.push(cur);
      cur = "";
    }
    if (font.widthOfTextAtSize(w, size) <= maxW) {
      cur = w;
      continue;
    }
    // A single word wider than the line (a long link): split it.
    let piece = "";
    for (const ch of w) {
      if (piece && font.widthOfTextAtSize(piece + ch, size) > maxW) {
        lines.push(piece);
        piece = ch;
      } else {
        piece += ch;
      }
    }
    cur = piece;
  }
  if (cur) lines.push(cur);
  return lines.length ? lines : [""];
}

export async function letterToPdf(letterText: string, title: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setTitle(title);
  const { regular, bold } = await embedFonts(doc);

  // Replace characters the font cannot show, so drawing never fails.
  const supported = {
    regular: new Set(regular.getCharacterSet()),
    bold: new Set(bold.getCharacterSet()),
  };
  const clean = (s: string, font: PDFFont) => {
    const ok = font === bold ? supported.bold : supported.regular;
    return s
      .replace(/ /g, " ")
      .replace(/[​-‍⁠﻿]/g, "")
      .replace(/[^\n]/gu, (ch) => (ok.has(ch.codePointAt(0)!) ? ch : "?"));
  };

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let prevTop: number | null = null;
  let prevBox = 0;

  // Draws one line. `gap` is the space between the bottom of the previous
  // line and the top of this one.
  function put(
    str: string,
    font: PDFFont,
    size: number,
    color: ReturnType<typeof rgb>,
    gap: number,
    align: "left" | "right" = "left"
  ) {
    const box = size * BOX;
    let top = prevTop === null ? TOP : prevTop + prevBox + gap;
    if (top + box > BOTTOM) {
      page = doc.addPage([PAGE_W, PAGE_H]);
      top = TOP;
    }
    const text = clean(str, font);
    const x =
      align === "right"
        ? PAGE_W - MARGIN_X - font.widthOfTextAtSize(text, size)
        : MARGIN_X;
    page.drawText(text, { x, y: PAGE_H - (top + ASCENT * size), size, font, color });
    prevTop = top;
    prevBox = box;
  }

  function paragraph(text: string, size: number, firstGap: number) {
    const lines = wrap(clean(text, regular), regular, size, TEXT_W);
    lines.forEach((l, i) => put(l, regular, size, BLACK, i === 0 ? firstGap : 1.0));
  }

  const blocks = toBlocks(letterText);
  const letter = parseLetter(blocks);

  if (!letter) {
    // Unknown layout: plain paragraphs, line breaks kept.
    blocks.forEach((b, bi) => {
      b.forEach((line, li) => {
        const wrapped = wrap(clean(line, regular), regular, BODY_SIZE, TEXT_W);
        wrapped.forEach((l, wi) =>
          put(l, regular, BODY_SIZE, BLACK, bi === 0 && li === 0 && wi === 0 ? 0 : li === 0 && wi === 0 ? 9.0 : 1.0)
        );
      });
    });
    return doc.save();
  }

  // Sender: name large, details small and grey.
  letter.sender.forEach((l, i) => {
    if (i === 0) put(l, bold, NAME_SIZE, BLACK, 0);
    else put(l, regular, SMALL_SIZE, GREY, i === 1 ? 2.4 : 1.6);
  });

  // Recipient: company bold, the rest small and grey.
  letter.recipient.forEach((l, i) => {
    if (i === 0) put(l, bold, BODY_SIZE, BLACK, letter.sender.length ? 13.7 : 0);
    else put(l, regular, SMALL_SIZE, GREY, i === 1 ? 2.3 : 1.6);
  });

  if (letter.date) put(letter.date, regular, BODY_SIZE, BLACK, 12.7, "right");
  if (letter.subject) put(letter.subject, bold, BODY_SIZE, BLACK, 12.4);

  put(letter.salutation, regular, BODY_SIZE, BLACK, prevTop === null ? 0 : 10.4);

  letter.paragraphs.forEach((p, i) => paragraph(p, BODY_SIZE, i === 0 ? 7.8 : 9.0));

  if (letter.closing) {
    put(letter.closing, regular, BODY_SIZE, BLACK, 8.6);
    letter.nameLines.forEach((l, i) =>
      put(l, i === 0 ? bold : regular, BODY_SIZE, BLACK, i === 0 ? 18.6 : 1.0)
    );
  }
  if (letter.enclosure) put(letter.enclosure, regular, SMALL_SIZE, GREY, 7.3);

  return doc.save();
}

/* ------------------------------------------------------------------ */
/* File name                                                           */
/* ------------------------------------------------------------------ */

export function pdfFileName(name: string | null) {
  const clean = (name ?? "").replace(/[^\p{L}\p{N}]+/gu, "_").replace(/^_+|_+$/g, "");
  return clean ? `Cover_Letter_${clean}.pdf` : "Cover_Letter.pdf";
}