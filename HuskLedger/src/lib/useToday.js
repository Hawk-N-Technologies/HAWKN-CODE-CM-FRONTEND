import { useEffect, useState } from "react";
import { todayISO } from "./format";

/**
 * Today's date in factory time ("2026-12-07"), kept current: a page left open
 * overnight moves to the new day within a minute, or as soon as the tab is used again.
 */
export function useToday() {
  const [today, setToday] = useState(() => todayISO());
  useEffect(() => {
    const check = () => setToday(todayISO()); // same value = no re-render
    const timer = setInterval(check, 60_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}
