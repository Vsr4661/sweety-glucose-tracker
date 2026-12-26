export const SLOTS = {
  morning: "Morning (fasting)",
  breakfast: "After breakfast",
  lunch: "After lunch",
  dinner: "After dinner",
};
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export function today(timeZone = process.env.APP_TIMEZONE || "Asia/Kolkata") {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  return parts.year + "-" + parts.month + "-" + parts.day;
}
export function validDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000")
  )
    return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function validateDate(date, current = today()) {
  if (!validDate(date)) throw new HttpError(400, "Please select a valid date.");
  if (date > current) throw new HttpError(400, "Date cannot be in the future.");
  return date;
}
export function validateReading(body, current = today()) {
  const { date, slot, value } = body || {};
  if (value === undefined || value === null || value === "")
    throw new HttpError(400, "Please enter a glucose value.");
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 40 ||
    value > 600
  )
    throw new HttpError(
      400,
      "Value must be a whole number between 40 and 600 mg/dl.",
    );
  if (!Object.hasOwn(SLOTS, slot))
    throw new HttpError(400, "Please select a valid time slot.");
  return { date: validateDate(date, current), slot, value };
}
const iso = (d) => d.toISOString().slice(0, 10);
export function reportRanges(date) {
  const current = new Date(date + "T00:00:00Z");
  const monthStart = date.slice(0, 7) + "-01";
  const previousEnd = new Date(monthStart + "T00:00:00Z");
  previousEnd.setUTCDate(0);
  const previousStart = iso(previousEnd).slice(0, 7) + "-01";
  return {
    daily: { start: date, end: date },
    monthToDate: { start: monthStart, end: date },
    monthly: { start: previousStart, end: iso(previousEnd) },
  };
}
export function summarize(readings) {
  const values = readings.map((r) => Number(r.value));
  if (!values.length)
    return { count: 0, highest: null, lowest: null, average: null };
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average:
      Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10,
  };
}
export const slotOrder = (slot) => Object.keys(SLOTS).indexOf(slot);
export function sortReadings(rows) {
  return rows.sort(
    (a, b) =>
      b.date.localeCompare(a.date) || slotOrder(a.slot) - slotOrder(b.slot),
  );
}
