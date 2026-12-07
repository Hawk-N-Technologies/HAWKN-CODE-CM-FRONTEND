// Two soft, fixed light glows behind the glass panels. Static: no scroll movement.
export default function Backdrop() {
  const blob = "absolute rounded-full blur-3xl";
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className={`${blob} -top-40 -left-32 h-[38rem] w-[38rem] bg-[radial-gradient(circle,#c8a96a40,transparent_65%)]`} />
      <div className={`${blob} top-1/3 -right-40 h-[34rem] w-[34rem] bg-[radial-gradient(circle,#5f7f8f50,transparent_65%)]`} />
    </div>
  );
}
