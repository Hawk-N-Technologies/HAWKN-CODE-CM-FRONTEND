import { useSearchParams } from "react-router-dom";

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Calendar filter kept in the address (?from=&to=), so a page can be bookmarked or shared.
 * `to` empty = today; `from` empty = the 1st of the `to` month (the server applies the same rule).
 */
export function useRange() {
  const [params, setParams] = useSearchParams();
  const read = (name) => (ISO.test(params.get(name) || "") ? params.get(name) : "");
  const range = { from: read("from"), to: read("to") };
  const setRange = (next) => {
    const merged = { ...range, ...next };
    setParams(Object.fromEntries(Object.entries(merged).filter(([, v]) => v)), { replace: true });
  };
  return [range, setRange];
}
