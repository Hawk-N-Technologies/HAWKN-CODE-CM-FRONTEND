import { MILL_BAG_QTL } from "../constants/locations";

const TIME_ZONE = "Asia/Kolkata"; // the factory's day, same as the backend
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
const number = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** "2026-12-07" in factory time. */
export const todayISO = (now = new Date()) => isoDay.format(now);

/** "2026-12" in factory time. */
export const monthISO = (now = new Date()) => todayISO(now).slice(0, 7);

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

/** "2026-12" -> "December 2026". */
export const monthLabel = (month) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", month: "long", year: "numeric" });

export const fmtNum = (value) => number.format(Number(value) || 0);

/** Milling kg are whole numbers (bags x 35 + loose x 100), so this is exact to 0.01 qtl. */
export const kgToQtl = (kg) => Math.round(Number(kg) || 0) / 100;

/** Weight in the unit each location uses in the sheets: qtl for milling, kg otherwise. */
export const fmtWeight = (kg, mill) => (mill ? `${fmtNum(kgToQtl(kg))} qtl` : `${fmtNum(kg)} kg`);

/** Same formula as the server: bags x bag weight + loose qtl, rounded to 0.01 qtl. */
export const millQtl = (bags, looseQtl, bagQtl = MILL_BAG_QTL) =>
  Math.round(((Number(bags) || 0) * bagQtl + (Number(looseQtl) || 0)) * 100) / 100;
