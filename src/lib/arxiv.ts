export interface ArxivPaperData {
  arxivId: string;
  title: string;
  authors: string[];
  year: string;
  abstract: string;
  absUrl: string;
  pdfBase64?: string;
  pdfMimeType?: string;
}

const MODERN_ARXIV_ID = /^(\d{4}\.\d{4,5})(v\d+)?$/i;
const LEGACY_ARXIV_ID = /^([a-z-]+(?:\.[a-z-]+)?\/\d{7})(v\d+)?$/i;

export function parseArxivId(input: string): string | null {
  const trimmed = input.trim().replace(/^arxiv:\s*/i, "");
  if (!trimmed) return null;

  if (MODERN_ARXIV_ID.test(trimmed)) {
    return trimmed;
  }
  if (LEGACY_ARXIV_ID.test(trimmed)) {
    return trimmed;
  }

  try {
    const normalized = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    const url = new URL(normalized);
    const hostname = url.hostname.toLowerCase();
    if (
      hostname !== "arxiv.org" &&
      hostname !== "www.arxiv.org" &&
      hostname !== "export.arxiv.org"
    ) {
      return null;
    }

    const match = url.pathname.match(
      /^\/(?:abs|pdf|html|src)\/((?:\d{4}\.\d{4,5}|[a-z-]+(?:\.[a-z-]+)?\/\d{7})(?:v\d+)?)(?:\.pdf)?\/?$/i
    );
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchArxivPaper(rawInput: string): Promise<ArxivPaperData> {
  const arxivId = parseArxivId(rawInput);
  if (!arxivId) {
    throw new Error(
      "Invalid arXiv link or ID. Try a URL like https://arxiv.org/abs/1706.03762 or an ID like 2005.11401."
    );
  }

  const queryUrl = `https://export.arxiv.org/api/query?id_list=${encodeURIComponent(arxivId)}`;
  const metaResponse = await fetch(queryUrl, {
    headers: { "User-Agent": "PaperLens/1.0 (MLH HackDays LPU)" },
    signal: AbortSignal.timeout(10000),
  });

  if (!metaResponse.ok) {
    throw new Error(`arXiv metadata request failed (${metaResponse.status}).`);
  }

  const xml = await metaResponse.text();
  const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
  if (!entryMatch) {
    throw new Error(`No arXiv paper found for ID "${arxivId}".`);
  }

  const entry = entryMatch[1];
  const titleMatch = entry.match(/<title>([\s\S]*?)<\/title>/);
  const summaryMatch = entry.match(/<summary>([\s\S]*?)<\/summary>/);
  const publishedMatch = entry.match(/<published>(\d{4})-/);
  const authorMatches = [...entry.matchAll(/<author>\s*<name>([\s\S]*?)<\/name>/g)];

  const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : `arXiv:${arxivId}`;
  const abstract = summaryMatch ? decodeXmlEntities(summaryMatch[1]) : "";
  const year = publishedMatch ? publishedMatch[1] : "Unknown";
  const authors = authorMatches.map((m) => decodeXmlEntities(m[1])).filter(Boolean);

  if (title.toLowerCase() === "error" || !abstract) {
    throw new Error(`Could not find valid arXiv paper metadata for "${arxivId}".`);
  }

  // Attempt to download the PDF (capped at 12 MB) so Gemini can read the full document natively.
  let pdfBase64: string | undefined;
  let pdfMimeType: string | undefined;
  try {
    const pdfUrl = `https://arxiv.org/pdf/${encodeURIComponent(arxivId)}.pdf`;
    const pdfRes = await fetch(pdfUrl, {
      headers: { "User-Agent": "PaperLens/1.0 (MLH HackDays LPU)" },
      signal: AbortSignal.timeout(12000),
    });
    if (pdfRes.ok) {
      const contentType = (pdfRes.headers.get("content-type") ?? "").toLowerCase();
      const contentLength = Number(pdfRes.headers.get("content-length") ?? "0");
      if (
        (!contentType || contentType.includes("pdf") || contentType.includes("octet-stream")) &&
        (contentLength === 0 || contentLength <= 12 * 1024 * 1024)
      ) {
        const buffer = await pdfRes.arrayBuffer();
        const bytes = Buffer.from(buffer);
        const hasPdfHeader = bytes.subarray(0, 5).toString("ascii") === "%PDF-";
        if (hasPdfHeader && bytes.byteLength <= 12 * 1024 * 1024 && bytes.byteLength > 1000) {
          pdfBase64 = bytes.toString("base64");
          pdfMimeType = "application/pdf";
        }
      }
    }
  } catch {
    // Graceful fallback to rich metadata + abstract when PDF download times out or is blocked.
  }

  return {
    arxivId,
    title,
    authors: authors.length > 0 ? authors : ["arXiv Authors"],
    year,
    abstract,
    absUrl: `https://arxiv.org/abs/${arxivId}`,
    pdfBase64,
    pdfMimeType,
  };
}
