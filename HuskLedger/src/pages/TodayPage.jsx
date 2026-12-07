import Reveal from "../components/Reveal";
import { LOCATIONS } from "../constants/locations";

// Phase 1 shell: live stock and the entry form arrive in phase 3
export default function TodayPage() {
  const today = new Date().toLocaleDateString("en-IN", { dateStyle: "full", timeZone: "Asia/Kolkata" });
  return (
    <>
      <Reveal>
        <p className="text-sm text-white/50">{today}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Today&apos;s stock</h1>
      </Reveal>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {LOCATIONS.map((loc, i) => (
          <Reveal key={loc.key} delay={i * 0.08} className="glass p-5">
            <p className="text-sm text-white/60">{loc.label}</p>
            <p className="mt-3 font-mono text-3xl tabular-nums">
              —<span className="ml-1 text-base text-white/40">{loc.unit}</span>
            </p>
            <button type="button" className="btn-metal mt-5 w-full" disabled title="Available in phase 3">
              + Entry
            </button>
          </Reveal>
        ))}
      </div>
    </>
  );
}
