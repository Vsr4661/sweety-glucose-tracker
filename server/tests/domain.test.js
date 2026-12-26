import test from "node:test";
import assert from "node:assert/strict";
import { validateReading, reportRanges, summarize } from "../src/domain.js";
const current = "2026-10-15";
test("valid whole-number glucose values, including inclusive bounds", () => {
  for (const value of [40, 600, 123])
    assert.equal(
      validateReading({ date: current, slot: "morning", value }, current).value,
      value,
    );
});
test("rejects missing, noninteger, string and out-of-range glucose values", () => {
  for (const value of [null, undefined, "", 39, 601, 100.1, "110", true])
    assert.throws(() =>
      validateReading({ date: current, slot: "morning", value }, current),
    );
});
test("rejects invalid slots, impossible dates and future dates", () => {
  for (const date of ["2026-02-30", "2026-10-16", "invalid"])
    assert.throws(() =>
      validateReading({ date, slot: "morning", value: 100 }, current),
    );
  assert.throws(() =>
    validateReading({ date: current, slot: "night", value: 100 }, current),
  );
});
test("report ranges handle previous month, year boundary and leap day", () => {
  assert.deepEqual(reportRanges(current), {
    daily: { start: current, end: current },
    monthToDate: { start: "2026-10-01", end: current },
    monthly: { start: "2026-09-01", end: "2026-09-30" },
  });
  assert.deepEqual(reportRanges("2026-01-03").monthly, {
    start: "2025-12-01",
    end: "2025-12-31",
  });
  assert.equal(reportRanges("2024-03-20").monthly.end, "2024-02-29");
});
test("summary rounds average to a decimal with an empty state", () => {
  assert.deepEqual(
    summarize([{ value: 101 }, { value: 102 }, { value: 102 }]),
    { count: 3, highest: 102, lowest: 101, average: 101.7 },
  );
  assert.deepEqual(summarize([]), {
    count: 0,
    highest: null,
    lowest: null,
    average: null,
  });
});
