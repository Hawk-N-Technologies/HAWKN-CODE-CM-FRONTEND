import { motion, useScroll, useTransform } from "motion/react";

// Two soft light blobs that drift slower than the page: the parallax layer behind the glass
export default function Backdrop() {
  const { scrollY } = useScroll();
  const slow = useTransform(scrollY, [0, 1000], [0, -300]);
  const slower = useTransform(scrollY, [0, 1000], [0, -120]);
  const blob = "absolute rounded-full blur-3xl";
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <motion.div style={{ y: slow }} className={`${blob} -top-40 -left-32 h-[38rem] w-[38rem] bg-[radial-gradient(circle,#c8a96a40,transparent_65%)]`} />
      <motion.div style={{ y: slower }} className={`${blob} top-1/3 -right-40 h-[34rem] w-[34rem] bg-[radial-gradient(circle,#5f7f8f50,transparent_65%)]`} />
    </div>
  );
}
