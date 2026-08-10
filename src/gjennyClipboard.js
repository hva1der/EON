export const slateMimeType = "application/x-slate-fragment";

function encodeFragment(fragment, encodeBase64 = globalThis.btoa) {
  return encodeBase64(encodeURIComponent(JSON.stringify(fragment)));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function segmentsToSlateLeaves(segments = []) {
  const leaves = [];

  for (const segment of segments) {
    const text = String(segment.text ?? "");
    const placeholder = segment.highlight === "instruction";
    const previous = leaves.at(-1);

    if (previous && Boolean(previous.placeholder) === placeholder) {
      previous.text += text;
    } else if (placeholder) {
      leaves.push({ text, placeholder: true });
    } else {
      leaves.push({ text });
    }
  }

  return leaves.length > 0 ? leaves : [{ text: "" }];
}

export function letterBlocksToSlateFragment(letterBlocks) {
  return letterBlocks.map((block) => ({
    type: "paragraph",
    children: segmentsToSlateLeaves(block.segments),
  }));
}

export function sliceLetterBlocksByTextOffsets(
  letterBlocks,
  startOffset,
  endOffset,
) {
  const selectedBlocks = [];
  let blockStart = 0;

  for (const block of letterBlocks) {
    const blockLength = block.segments.reduce(
      (length, segment) => length + String(segment.text ?? "").length,
      0,
    );
    const blockEnd = blockStart + blockLength;

    if (startOffset < blockEnd && endOffset > blockStart) {
      const selectedSegments = [];
      let segmentStart = blockStart;

      for (const segment of block.segments) {
        const segmentText = String(segment.text ?? "");
        const segmentEnd = segmentStart + segmentText.length;
        const selectionStart = Math.max(startOffset, segmentStart);
        const selectionEnd = Math.min(endOffset, segmentEnd);

        if (selectionStart < selectionEnd) {
          selectedSegments.push({
            ...segment,
            text: segmentText.slice(
              selectionStart - segmentStart,
              selectionEnd - segmentStart,
            ),
          });
        }

        segmentStart = segmentEnd;
      }

      if (selectedSegments.length > 0) {
        selectedBlocks.push({ segments: selectedSegments });
      }
    }

    blockStart = blockEnd;
  }

  return selectedBlocks;
}

export function writeGjennySelectionToClipboard(
  clipboardData,
  letterBlocks,
  startOffset,
  endOffset,
) {
  const selectedBlocks = sliceLetterBlocksByTextOffsets(
    letterBlocks,
    startOffset,
    endOffset,
  );
  if (selectedBlocks.length === 0) return false;

  const selectedText = selectedBlocks
    .map((block) =>
      block.segments.map((segment) => segment.text).join(""),
    )
    .join("\n\n");
  const payload = createGjennyClipboardPayload(selectedBlocks, selectedText);

  clipboardData.setData("text/html", payload["text/html"]);
  clipboardData.setData("text/plain", payload["text/plain"]);
  try {
    clipboardData.setData(slateMimeType, payload[slateMimeType]);
  } catch {
    // Gjenny can also read the Slate fragment embedded in the HTML payload.
  }
  return true;
}

export function createGjennyClipboardPayload(
  letterBlocks,
  letterText,
  encodeBase64,
) {
  const fragment = letterBlocksToSlateFragment(letterBlocks);
  const encoded = encodeFragment(fragment, encodeBase64);
  const paragraphs = letterBlocks.map((block, index) => {
    const text = block.segments
      .map((segment) => String(segment.text ?? ""))
      .join("");
    const fragmentAttribute =
      index === 0 ? ` data-slate-fragment="${escapeHtml(encoded)}"` : "";

    return `<p${fragmentAttribute}>${escapeHtml(text)}</p>`;
  });

  return {
    [slateMimeType]: encoded,
    "text/html": paragraphs.join(""),
    "text/plain": letterText,
  };
}

export async function copyLetterForGjenny(
  letterBlocks,
  letterText,
  {
    navigatorObject = globalThis.navigator,
    ClipboardItemClass = globalThis.ClipboardItem,
    BlobClass = globalThis.Blob,
  } = {},
) {
  if (!Array.isArray(letterBlocks) || letterBlocks.length === 0 || !letterText) {
    return false;
  }

  if (navigatorObject?.clipboard?.write && ClipboardItemClass && BlobClass) {
    const payload = createGjennyClipboardPayload(letterBlocks, letterText);
    const clipboardParts = {
      "text/html": new BlobClass([payload["text/html"]], {
        type: "text/html",
      }),
      "text/plain": new BlobClass([payload["text/plain"]], {
        type: "text/plain",
      }),
    };

    if (ClipboardItemClass.supports?.(slateMimeType)) {
      clipboardParts[slateMimeType] = new BlobClass(
        [payload[slateMimeType]],
        { type: slateMimeType },
      );
    }

    try {
      await navigatorObject.clipboard.write([
        new ClipboardItemClass(clipboardParts),
      ]);
      return "gjenny";
    } catch {
      // Keep plain-text copy available if the browser rejects rich clipboard data.
    }
  }

  if (navigatorObject?.clipboard?.writeText) {
    await navigatorObject.clipboard.writeText(letterText);
    return "plain";
  }

  throw new Error("Clipboard writing is unavailable.");
}
