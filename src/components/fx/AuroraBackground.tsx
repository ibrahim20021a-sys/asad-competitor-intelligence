/** خلفية متحركة: هالات ذهبية + شبكة خفيفة + جزيئات صاعدة. CSS فقط (بدون جافاسكربت). */
const PARTICLES = [
  [8, 0, 14], [17, 3, 18], [26, 7, 16], [35, 1, 20], [44, 9, 15], [53, 4, 19],
  [62, 11, 17], [71, 2, 21], [80, 6, 16], [89, 10, 18], [12, 13, 22], [67, 15, 20],
] as const;

export function AuroraBackground({ fixed = true, intensity = 1, particles = true, grid = true }: { fixed?: boolean; intensity?: number; particles?: boolean; grid?: boolean }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none ${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden`}>
      <div
        className="absolute -top-1/4 right-[-10%] h-[70vh] w-[70vh] rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle, rgba(212,175,55,${0.22 * intensity}), transparent 65%)`, animation: "aurora-a 18s ease-in-out infinite" }}
      />
      <div
        className="absolute bottom-[-20%] left-[-15%] h-[65vh] w-[65vh] rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle, rgba(232,199,102,${0.14 * intensity}), transparent 65%)`, animation: "aurora-b 22s ease-in-out infinite" }}
      />
      {grid ? <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(rgba(212,175,55,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(212,175,55,.6) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 20%, transparent 75%)",
        }}
      /> : null}
      {particles && PARTICLES.map(([left, delay, dur], i) => (
        <span
          key={i}
          className="absolute bottom-[-10px] h-1 w-1 rounded-full bg-gold-400"
          style={{ left: `${left}%`, boxShadow: "0 0 8px 2px rgba(232,199,102,.6)", animation: `rise ${dur}s linear ${delay}s infinite`, opacity: 0 }}
        />
      ))}
    </div>
  );
}
