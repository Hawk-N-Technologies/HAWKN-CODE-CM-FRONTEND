/** Centered message for loading / error states. */
export default function PageMessage({ title, children, tone = "neutral" }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className={`text-xl font-semibold ${tone === "error" ? "text-red-300" : ""}`}>{title}</h1>
      {children && <div className="mt-3 text-white/60">{children}</div>}
    </main>
  );
}
