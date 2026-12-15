import { Link, useLocation } from "react-router-dom";

const TABS = [
  { to: "/report", label: "Closing stock" },
  { to: "/report/consumption", label: "Loading Area consumption" },
];

/** Switch between the two reports; the chosen dates (?from=&to=) go along. */
export default function ReportTabs() {
  const { pathname, search } = useLocation();
  return (
    <nav aria-label="Reports" className="mt-6 grid max-w-xl grid-cols-2 gap-2">
      {TABS.map((tab) => (
        <Link
          key={tab.to}
          to={`${tab.to}${search}`}
          aria-current={pathname === tab.to ? "page" : undefined}
          className={`tab inline-flex items-center justify-center px-2 text-center leading-tight ${pathname === tab.to ? "tab-on" : ""}`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
