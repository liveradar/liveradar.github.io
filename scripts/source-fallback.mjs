/**
 * SPEC §4.2 step 3: when a source fails (or silently returns 0 results) this
 * run, reuse what it contributed last time instead of contributing nothing.
 * Without this, a single blocked/broken source wipes its share of real data
 * out of events.json/needs-review.json on the very next run — this actually
 * happened once against a live GitHub Actions IP block (see HANDOFF.md's
 * "M11 的重大發現").
 */

/**
 * @param {object[]} previousEvents - last run's merged Event[] (data/events.json)
 * @param {string} sourceName
 * @param {Set<string>} [rawIds] - restrict to just these raw_ids (2026-09-18,
 *   incremental fetch: an adapter that skipped its own expensive per-event
 *   detail fetch for already-known events, see fetch.mjs's runAdapter(),
 *   uses this to reuse exactly those events' previous normalized data
 *   instead of the "reuse everything from this source" anomaly-fallback use
 *   below, which omitting this argument still does.
 * @returns {object[]} single-source Event-shaped objects (id/merged_ids
 *   stripped) ready to feed back into dedupe() alongside this run's freshly
 *   normalized events from other sources — dedupe() naturally re-merges them
 *   with anything a still-working source finds for the same show.
 */
export function fallbackEventsForSource(previousEvents, sourceName, rawIds = null) {
  const fallback = [];
  for (const event of previousEvents) {
    const ownSource = event.sources.find((s) => s.name === sourceName);
    if (!ownSource) continue;
    if (rawIds && !rawIds.has(ownSource.raw_id)) continue;
    const { id, merged_ids, sources, updated_fields, ...rest } = event;
    fallback.push({ ...rest, sources: [ownSource] });
  }
  return fallback;
}

/**
 * 2026-11-30: an anomaly fallback must not bring back shows that already
 * happened. 高雄流行音樂中心 kept 11/27 and 11/29 shows alive for a day after
 * they ended. Events without a date are kept (nothing to compare against).
 * @param {object[]} events - output of fallbackEventsForSource()
 * @param {string} today - "YYYY-MM-DD" in Asia/Taipei
 */
export function dropPastEvents(events, today) {
  return events.filter((event) => !event.date || event.date >= today);
}

/**
 * @param {object[]} previousReviewItems - last run's data/needs-review.json `items`
 * @param {string} sourceName
 * @returns {object[]} the subset that belonged to this source
 */
export function fallbackReviewItemsForSource(previousReviewItems, sourceName) {
  return previousReviewItems.filter((item) => item.source === sourceName);
}

import { readFileSync } from "node:fs";

/**
 * A missing file is a legitimate first run (-> fallback). A file that exists
 * but won't parse is NOT: treating it as "no previous data" would stamp every
 * event as newly added, re-fetch every detail page, and leave a broken source
 * with nothing to fall back to — so stop and let a human restore it from git.
 */
export function readPrevious(filePath, key) {
  let raw;
  try {
    raw = readFileSync(filePath, "utf-8");
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
  try {
    return JSON.parse(raw)[key] ?? [];
  } catch (err) {
    throw new Error(`${filePath} 無法解析（${err.message}）——先用 git 還原這個檔案再重跑，這次不抓取。`);
  }
}

/**
 * 2026-12-21 real miss (iNDIEVOX 26_iv042677b): the lineup was swapped (Khaki
 * out, HOME in) and the listing title changed with it, but a known event is
 * only ever reused + status-rechecked, so the stored lineup stayed stale. A
 * known event whose current listing title differs from the one stored on its
 * source entry (`source_title`, from data/events.json sources[].title_raw)
 * must be re-fetched. No stored title yet (legacy data) = no baseline, so
 * reuse; fetch.mjs backfills it from the stub's `source_title`.
 * Used by iNDIEVOX, tixcraft, FANSI GO and Ticket Plus — the adapters whose
 * known-event path already has a listing title for free.
 * @param {{source_title?: string}|undefined} known - knownRawIds.get(raw_id)
 */
export function listingTitleChanged(known, listingTitle) {
  return Boolean(known?.source_title) && known.source_title !== listingTitle;
}
