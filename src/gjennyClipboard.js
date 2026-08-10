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
