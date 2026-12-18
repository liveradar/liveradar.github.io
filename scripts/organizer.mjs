/**
 * 主辦單位 extraction. Platforms disclose the organizer as free text inside
 * the event description ("主辦單位：A、B", "主辦單位｜A", "✱主辦單位：A") —
 * only OPENTIX (JSON-LD `organizer`) and 高雄流行音樂中心 (a labelled field)
 * are structured, and those adapters pass `organizers` directly.
 */

// Label must be followed IMMEDIATELY by a separator: "主辦單位後續公布之時間"
// and "主辦單位保留最終解釋權" (boilerplate rules text) must not match.
const LABEL_RE = /^[\s✱✦★☆◆◇■□●○▶▷🌟•\-*【\[]*主辦(?:單位|方)?\s*[:：｜|]\s*(.+)$/;
// A second label glued onto the same line ("主辦單位：A 協辦單位：B").
const NEXT_LABEL_RE = /\s+(?:協辦|承辦|製作|共同主辦|贊助|售票|票務)(?:單位)?\s*[:：｜|].*$/;
const MAX_ORGANIZERS = 6;
const MAX_NAME_LEN = 40;

function toLines(htmlOrText) {
  return String(htmlOrText ?? "")
    .replace(/<\s*br\s*\/?>|<\/(?:p|div|li|h\d|tr)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;| /g, " ")
    .replace(/&amp;/g, "&")
    .split("\n");
}

/** @returns {string[]} organizer names from the first 主辦 line, [] when none. */
export function parseOrganizers(htmlOrText) {
  for (const line of toLines(htmlOrText)) {
    const m = LABEL_RE.exec(line.trim());
    if (!m) continue;
    const names = m[1]
      .replace(NEXT_LABEL_RE, "")
      .replace(/@\S+/g, "") // social handle after the name ("JMG 極星… @jmgtaiwan_official")
      .split(/[、,，;；]/)
      .map((s) => s.trim())
      .filter((s) => s && s.length <= MAX_NAME_LEN);
    if (names.length > 0) return [...new Set(names)].slice(0, MAX_ORGANIZERS);
  }
  return [];
}

/** Union keeping first-seen order; for cross-source merges and runs. */
export function mergeOrganizers(...lists) {
  return [...new Set(lists.flatMap((l) => l ?? []))];
}
