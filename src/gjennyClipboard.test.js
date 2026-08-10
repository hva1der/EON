import { describe, expect, it, vi } from "vitest";
import {
  copyLetterForGjenny,
  createGjennyClipboardPayload,
  letterBlocksToSlateFragment,
  sliceLetterBlocksByTextOffsets,
  slateMimeType,
  writeGjennySelectionToClipboard,
} from "./gjennyClipboard.js";
import { defaultValues } from "./domain/defaultValues.js";
import { generateLetter } from "./domain/letterRules.js";

const letterBlocks = [
  {
    segments: [
      { text: "Godkjent tekst. " },
      { text: "Tilpasses i Gjenny", highlight: "instruction" },
      { text: " Rød tekst", highlight: "unapproved" },
      { text: " blir ren tekst." },
    ],
  },
  { segments: [{ text: "Neste avsnitt." }] },
];

const letterText =
  "Godkjent tekst. Tilpasses i Gjenny Rød tekst blir ren tekst.\n\nNeste avsnitt.";

function decodeFragment(encoded) {
  return JSON.parse(
    decodeURIComponent(Buffer.from(encoded, "base64").toString("binary")),
  );
}

describe("Gjenny clipboard serialization", () => {
  it("marks only dark-orange instruction text as a Gjenny placeholder", () => {
    expect(letterBlocksToSlateFragment(letterBlocks)).toEqual([
      {
        type: "paragraph",
        children: [
          { text: "Godkjent tekst. " },
          { text: "Tilpasses i Gjenny", placeholder: true },
          { text: " Rød tekst blir ren tekst." },
        ],
      },
      {
        type: "paragraph",
        children: [{ text: "Neste avsnitt." }],
      },
    ]);
  });

  it("keeps unapproved text plain in a generated letter with both highlight types", () => {
    const result = generateLetter({
      ...defaultValues,
      EOyear: "2025",
      decisionDate: "160625",
      eDate: "010424",
      originalExpectedIncome: "82480",
      actualIncomeInAwardPeriod: "672190",
      carriedOverIncome: true,
    });
    const leaves = letterBlocksToSlateFragment(result.letterBlocks).flatMap(
      (paragraph) => paragraph.children,
    );
    const instruction = leaves.find((leaf) => leaf.text.startsWith("(OBS:"));
    const unapproved = leaves.find((leaf) =>
      leaf.text.includes("ikke opplyst om endret forventet inntekt"),
    );

    expect(instruction?.placeholder).toBe(true);
    expect(unapproved?.placeholder).toBeUndefined();
  });

  it("preserves an instruction mark when only that text is selected", () => {
    const startOffset = "Godkjent tekst. ".length;
    const endOffset = startOffset + "Tilpasses i Gjenny".length;
    const selectedBlocks = sliceLetterBlocksByTextOffsets(
      letterBlocks,
      startOffset,
      endOffset,
    );

    expect(letterBlocksToSlateFragment(selectedBlocks)).toEqual([
      {
        type: "paragraph",
        children: [{ text: "Tilpasses i Gjenny", placeholder: true }],
      },
    ]);
  });

  it("writes a selected range directly to a copy event in Slate format", () => {
    const values = new Map();
    const clipboardData = {
      setData: vi.fn((type, value) => values.set(type, value)),
    };
    const startOffset = "Godkjent tekst. ".length;
    const endOffset = startOffset + "Tilpasses i Gjenny Rød tekst".length;

    expect(
      writeGjennySelectionToClipboard(
        clipboardData,
        letterBlocks,
        startOffset,
        endOffset,
      ),
    ).toBe(true);

    expect(clipboardData.setData).toHaveBeenCalledTimes(3);
    expect(values.get("text/plain")).toBe(
      "Tilpasses i Gjenny Rød tekst",
    );
    expect(decodeFragment(values.get(slateMimeType))).toEqual([
      {
        type: "paragraph",
        children: [
          { text: "Tilpasses i Gjenny", placeholder: true },
          { text: " Rød tekst" },
        ],
      },
    ]);
  });

  it("preserves paragraph boundaries in a selection", () => {
    const firstBlockLength = letterBlocks[0].segments.reduce(
      (length, segment) => length + segment.text.length,
      0,
    );
    const values = new Map();
    const clipboardData = {
      setData: (type, value) => values.set(type, value),
    };

    writeGjennySelectionToClipboard(
      clipboardData,
      letterBlocks,
      firstBlockLength - "tekst.".length,
      firstBlockLength + "Neste".length,
    );

    expect(values.get("text/plain")).toBe("tekst.\n\nNeste");
    expect(decodeFragment(values.get(slateMimeType))).toEqual([
      { type: "paragraph", children: [{ text: "tekst." }] },
      { type: "paragraph", children: [{ text: "Neste" }] },
    ]);
  });

  it("embeds the exact Slate fragment in HTML while keeping plain text unchanged", () => {
    const payload = createGjennyClipboardPayload(
      letterBlocks,
      letterText,
      (value) => Buffer.from(value, "binary").toString("base64"),
    );

    expect(decodeFragment(payload[slateMimeType])).toEqual(
      letterBlocksToSlateFragment(letterBlocks),
    );
    expect(payload["text/html"]).toContain("data-slate-fragment=");
    expect(payload["text/html"]).not.toMatch(/<mark|style=|color:/);
    expect(payload["text/plain"]).toBe(letterText);
  });

  it("writes Gjenny-compatible HTML and plain text to the clipboard", async () => {
    let writtenItem;
    class FakeBlob {
      constructor(parts, options) {
        this.value = parts.join("");
        this.type = options.type;
      }
    }
    class FakeClipboardItem {
      static supports() {
        return false;
      }

      constructor(parts) {
        this.parts = parts;
      }
    }

    const result = await copyLetterForGjenny(letterBlocks, letterText, {
      navigatorObject: {
        clipboard: {
          async write(items) {
            [writtenItem] = items;
          },
        },
      },
      ClipboardItemClass: FakeClipboardItem,
      BlobClass: FakeBlob,
    });

    expect(result).toBe("gjenny");
    expect(Object.keys(writtenItem.parts).sort()).toEqual([
      "text/html",
      "text/plain",
    ]);
    expect(writtenItem.parts["text/html"].value).toContain(
      "data-slate-fragment=",
    );
    expect(writtenItem.parts["text/plain"].value).toBe(letterText);
  });

  it("falls back to plain text when rich clipboard writing fails", async () => {
    const writeText = vi.fn();
    const result = await copyLetterForGjenny(letterBlocks, letterText, {
      navigatorObject: {
        clipboard: {
          write: vi.fn().mockRejectedValue(new Error("unsupported")),
          writeText,
        },
      },
      ClipboardItemClass: class FakeClipboardItem {
        constructor(parts) {
          this.parts = parts;
        }
      },
      BlobClass: class FakeBlob {
        constructor(parts, options) {
          this.parts = parts;
          this.type = options.type;
        }
      },
    });

    expect(result).toBe("plain");
    expect(writeText).toHaveBeenCalledWith(letterText);
  });
});
