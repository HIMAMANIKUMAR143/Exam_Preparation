export interface ExtractedPage {
  pageNumber: number;
  heading: string | null;
  textContent: string;
  wordCount: number;
}

export interface TextChunk {
  pageNumber: number;
  chunkIndex: number;
  content: string;
  tokenCount: number;
}

function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

function inferHeading(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 4 && line.length <= 90);
  if (lines.length === 0) return null;
  const candidate = lines[0].replace(/^\d+[\.\)]\s*/, "");
  return candidate.length >= 3 ? candidate : null;
}

/**
 * Splits extracted PDF pages into overlapping semantic chunks while preserving
 * exact original PDF page numbers for citations and RAG retrieval.
 */
export function chunkExtractedPages(
  pages: ExtractedPage[],
  targetChars = 1100,
  overlapChars = 180
): TextChunk[] {
  const chunks: TextChunk[] = [];
  let globalIndex = 0;

  for (const page of pages) {
    const clean = page.textContent.replace(/\s+/g, " ").trim();
    if (!clean) continue;

    if (clean.length <= targetChars) {
      chunks.push({
        pageNumber: page.pageNumber,
        chunkIndex: globalIndex++,
        content: clean,
        tokenCount: estimateTokens(clean),
      });
      continue;
    }

    let start = 0;
    while (start < clean.length) {
      let end = Math.min(clean.length, start + targetChars);
      if (end < clean.length) {
        const lastPeriod = clean.lastIndexOf(". ", end);
        const lastSpace = clean.lastIndexOf(" ", end);
        if (lastPeriod > start + targetChars * 0.55) {
          end = lastPeriod + 1;
        } else if (lastSpace > start + targetChars * 0.5) {
          end = lastSpace;
        }
      }

      const slice = clean.slice(start, end).trim();
      if (slice.length > 20) {
        chunks.push({
          pageNumber: page.pageNumber,
          chunkIndex: globalIndex++,
          content: slice,
          tokenCount: estimateTokens(slice),
        });
      }

      if (end >= clean.length) break;
      start = Math.max(start + 1, end - overlapChars);
    }
  }

  return chunks;
}

export async function extractPdfPagesFromBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<{ pageCount: number; pages: ExtractedPage[] }> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const pdf = await getDocumentProxy(bytes);
  const result = await extractText(pdf, { mergePages: false });
  const rawPages = Array.isArray(result.text) ? result.text : [String(result.text || "")];

  const pages: ExtractedPage[] = rawPages.map((raw, idx) => {
    const textContent = String(raw ?? "").trim();
    const words = textContent ? textContent.split(/\s+/).filter(Boolean).length : 0;
    return {
      pageNumber: idx + 1,
      heading: inferHeading(textContent),
      textContent,
      wordCount: words,
    };
  });

  return {
    pageCount: result.totalPages || pages.length,
    pages,
  };
}
