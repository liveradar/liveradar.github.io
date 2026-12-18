import { test } from "node:test";
import assert from "node:assert/strict";
import { parseOrganizers, mergeOrganizers } from "./organizer.mjs";

// Real strings seen 2026-12-17 on each platform's event page.
test("parses every label style seen in the wild", () => {
  assert.deepEqual(parseOrganizers("主辦單位：相信音樂、相遇音樂<br>售票系統：拓元"), ["相信音樂", "相遇音樂"]);
  assert.deepEqual(parseOrganizers("<p>✱主辦單位：華貴娛樂、有種傳媒</p>"), ["華貴娛樂", "有種傳媒"]);
  assert.deepEqual(parseOrganizers("🌟 主辦單位｜韓韻娛樂"), ["韓韻娛樂"]);
  assert.deepEqual(parseOrganizers("主辦單位｜NAC Entertainment 可以娛樂、希林國際 CHILLIN TAIWAN、VIBE MAKER 希波企劃"), [
    "NAC Entertainment 可以娛樂",
    "希林國際 CHILLIN TAIWAN",
    "VIBE MAKER 希波企劃",
  ]);
  assert.deepEqual(parseOrganizers("主辦單位：雅慕斯娛樂, 寬宏藝術"), ["雅慕斯娛樂", "寬宏藝術"]);
  assert.deepEqual(parseOrganizers("主辦單位 | SENSE MUSIC、Rotten Blues 爛調唱片"), ["SENSE MUSIC", "Rotten Blues 爛調唱片"]);
});

test("drops social handles and glued-on second labels", () => {
  assert.deepEqual(parseOrganizers("主辦單位｜JMG 極星國際娛樂股份有限公司 @jmgtaiwan_official"), ["JMG 極星國際娛樂股份有限公司"]);
  assert.deepEqual(parseOrganizers("主辦單位：A 協辦單位：B"), ["A"]);
});

test("rules boilerplate and non-organizer text never match", () => {
  assert.deepEqual(parseOrganizers("須依主辦單位後續公布之時間排隊入場。"), []);
  assert.deepEqual(parseOrganizers("主辦單位保留最終解釋權。\n主辦單位有權請違規者離場"), []);
  assert.deepEqual(parseOrganizers("演出時間不等於福利活動報到時間"), []);
  assert.deepEqual(parseOrganizers(""), []);
  assert.deepEqual(parseOrganizers(null), []);
});

test("mergeOrganizers unions in order and tolerates missing lists", () => {
  assert.deepEqual(mergeOrganizers(["A", "B"], undefined, ["B", "C"]), ["A", "B", "C"]);
});

// Adapter-level shapes (real markup, 2026-12-17).
import { parseEventOrganizers } from "./adapters/opentix.mjs";
import { parseOrganizerLines } from "./adapters/kpmc.mjs";

test("OPENTIX: organizer names come from the Event JSON-LD", () => {
  const html = `<script type="application/ld+json">{"@type":"Event","startDate":"2026-10-24T14:30:00","organizer":[{"@type":"Organization","name":"C MUSICAL製作","telephone":"0919"}]}</script>`;
  assert.deepEqual(parseEventOrganizers(html), ["C MUSICAL製作"]);
  assert.deepEqual(parseEventOrganizers("<html></html>"), []);
});

test("KPMC: organizers come from the 主辦單位 info block", () => {
  const html = `<div class="m-single-info__item"><p class="m-single-info__title">主辦單位</p><p class="m-single-info__paragraph">爵式 WiJazz Records</p></div>`;
  assert.deepEqual(parseOrganizerLines(html), ["爵式 WiJazz Records"]);
  assert.deepEqual(parseOrganizerLines("<div></div>"), []);
});
