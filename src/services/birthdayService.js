import axios from "axios";

/**
 * Birthdays — whose birthday is it today (India time)?
 * withCredentials sends the HttpOnly login cookie with every request.
 */
const config = { withCredentials: true };

// { date: "2026-12-06", people: [{ uuid, name, firstName, isYou }] }
export async function getTodaysBirthdays() {
  const res = await axios.get("/api/birthdays/today", config);
  return res.data.data;
}
