import { test } from "node:test";
import assert from "node:assert/strict";
import { classifySourceRun } from "./source-status.mjs";
import { dropPastEvents } from "./source-fallback.mjs";

// 2026-11-30 高雄流行音樂中心: page parsed fine, 0 音浪塔 concerts. Must not be
// an anomaly, and must not keep last run's (now past) shows alive.
test("0 results with zeroIsValid is ok, not an anomaly, and resets last_count", () => {
  const previous = { last_success: "2026-11-29T00:00:00Z", last_count: 3 };
  const { entry, anomaly } = classifySourceRun("高雄流行音樂中心", { error: null, rawCount: 0, zeroIsValid: true }, previous);
  assert.equal(anomaly, null);
  assert.equal(entry.status, "ok");
  assert.equal(entry.last_count, 0);
});

test("0 results without zeroIsValid is still an anomaly (parser-break safety net unchanged)", () => {
  const previous = { last_success: "2026-11-29T00:00:00Z", last_count: 3 };
  const { entry, anomaly } = classifySourceRun("拓元", { error: null, rawCount: 0 }, previous);
  assert.equal(entry.status, "anomaly");
  assert.equal(anomaly.reason, "anomaly");
});

test("dropPastEvents removes shows before today and keeps today and later", () => {
  const events = [{ date: "2026-11-27" }, { date: "2026-11-30" }, { date: "2026-12-01" }, { date: null }];
  const kept = dropPastEvents(events, "2026-11-30");
  assert.deepEqual(kept.map((e) => e.date), ["2026-11-30", "2026-12-01", null]);
});
