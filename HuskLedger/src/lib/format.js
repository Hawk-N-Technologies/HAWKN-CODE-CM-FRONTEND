import { MILL_BAG_QTL } from "../constants/locations";

const TIME_ZONE = "Asia/Kolkata"; // the factory's day, same as the backend
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
const number4 = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 4 });

/** "2026-12-07" in factory time. */
export const todayISO = (now = new Date()) => isoDay.format(now);

/** "2026-12-07" -> "07.12.2026" (as in the Excel sheets). */
export const shortDate = (iso) => iso.split("-").reverse().join(".");

/** "2026-12-07" -> "Monday, 7 December 2026". */
export const longDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export const fmtNum = (value) => number.format(Number(value) || 0);

/** kg (2 decimals) -> qtl, exact to 4 decimals: 215.5 kg -> 2.155 qtl. */
export const kgToQtl = (kg) => Math.round((Number(kg) || 0) * 100) / 10000;

/** qtl with up to 4 decimals, so no precision is hidden (2.155, not 2.16). */
export const fmtQtl = (kg) => number4.format(kgToQtl(kg));

/** Weight in the unit each area uses in the sheets: qtl for New Milling, kg otherwise. */
export const fmtWeight = (kg, qtl) => (qtl ? `${fmtQtl(kg)} qtl` : `${fmtNum(kg)} kg`);

/** Average weight per bag in the given unit, or "—" without bags. */
export const fmtAvg = (kg, bags, qtl) =>
  Number(bags) ? (qtl ? number4.format(Number(kg) / 100 / Number(bags)) : number.format(Number(kg) / Number(bags))) : "—";

/**
 * Moves the decimal point of a typed number exactly (text, no floating point):
 * shiftDecimal("10.8", 2) -> "1080", shiftDecimal("1080", -2) -> "10.8".
 * Used when the kg/qtl switch is flipped; "" and invalid input give "".
 */
export function shiftDecimal(value, places) {
  const text = String(value ?? "").trim();
  if (!/^\d*\.?\d*$/.test(text) || !/\d/.test(text)) return "";
  const [whole, frac = ""] = text.split(".");
  let digits = (whole || "0") + frac;
  let point = (whole || "0").length + places;
  if (point < 0) {
    digits = "0".repeat(-point) + digits;
    point = 0;
  }
  if (point > digits.length) digits += "0".repeat(point - digits.length);
  const intPart = digits.slice(0, point).replace(/^0+(?=\d)/, "") || "0";
  const fracPart = digits.slice(point).replace(/0+$/, "");
  return fracPart ? `${intPart}.${fracPart}` : intPart;
}

/** Same formula as the server: bags x bag weight + loose qtl, rounded to 0.01 qtl. */
export const millQtl = (bags, looseQtl, bagQtl = MILL_BAG_QTL) =>
  Math.round(((Number(bags) || 0) * bagQtl + (Number(looseQtl) || 0)) * 100) / 100;

/** Exact sum of {bags, kg} amounts: kg (2 decimals) are added as whole hundredths, never as floats. */
export const sumAmounts = (amounts) => ({
  bags: amounts.reduce((sum, a) => sum + a.bags, 0),
  kg: amounts.reduce((hundredths, a) => hundredths + Math.round(a.kg * 100), 0) / 100,
});
