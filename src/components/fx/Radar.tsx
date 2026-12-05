/** «رادار المنافسين» — العلامة البصرية المميزة للمنصة: مسح دوّار يلتقط إعلانات المنافسين. SVG + CSS فقط. */
const BLIPS = [
  { r: 62, a: 35, d: 0.0, label: "عرض جديد" },
  { r: 120, a: 110, d: 1.1, label: "خصم جديد" },
  { r: 92, a: 200, d: 2.3, label: "ريلز" },
  { r: 140, a: 290, d: 3.4, label: "توقف إعلان" },
  { r: 40, a: 250, d: 4.2, label: "" },
  { r: 105, a: 330, d: 5.0, label: "" },
];

export function Radar({ size = 360, labels = true }: { size?: number; labels?: boolean }) {
  const c = 160;
  return (
    <div className="relative" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 320 320" className="h-full w-full" style={{ direction: "ltr" }}>
        <defs>
          <radialGradient id="rg-bg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(212,175,55,0.16)" />
            <stop offset="100%" stopColor="rgba(212,175,55,0)" />
          </radialGradient>
          <linearGradient id="rg-sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(232,199,102,0)" />
            <stop offset="100%" stopColor="rgba(232,199,102,0.55)" />
          </linearGradient>
        </defs>
        <circle cx={c} cy={c} r="155" fill="url(#rg-bg)" />
        {[38, 76, 114, 152].map((r) => (
          <circle key={r} cx={c} cy={c} r={r} fill="none" stroke="rgba(212,175,55,0.22)" strokeWidth="1" strokeDasharray={r === 152 ? "0" : "2 5"} />
        ))}
        <line x1={c} y1="6" x2={c} y2="314" stroke="rgba(212,175,55,0.14)" />
        <line x1="6" y1={c} x2="314" y2={c} stroke="rgba(212,175,55,0.14)" />
        {/* المسح الدوّار */}
        <g style={{ transformOrigin: "160px 160px", animation: "spin-slow 6s linear infinite" }}>
          <path d={`M${c} ${c} L${c + 152} ${c} A152 152 0 0 0 ${c + 152 * Math.cos(-Math.PI / 4)} ${c + 152 * Math.sin(-Math.PI / 4)} Z`} fill="url(#rg-sweep)" />
          <line x1={c} y1={c} x2={c + 152} y2={c} stroke="rgba(243,220,143,0.9)" strokeWidth="1.5" />
        </g>
        <circle cx={c} cy={c} r="5" fill="#d4af37" />
        <circle cx={c} cy={c} r="5" fill="none" stroke="#d4af37" style={{ transformOrigin: "160px 160px", animation: "radar-ping 2.4s ease-out infinite" }} />
        {BLIPS.map((b, i) => {
          const rad = (b.a * Math.PI) / 180;
          const x = c + b.r * Math.cos(rad);
          const y = c + b.r * Math.sin(rad);
          return (
            <g key={i} style={{ animation: `radar-blip 6s ease-out ${b.d}s infinite`, opacity: 0 }}>
              <circle cx={x} cy={y} r="4.5" fill="#f3dc8f" />
              <circle cx={x} cy={y} r="11" fill="none" stroke="rgba(243,220,143,0.6)" />
              {labels && b.label ? (
                <text x={x + (x > c ? 14 : -14)} y={y + 4} textAnchor={x > c ? "start" : "end"} fontSize="11" fill="#e8c766" fontFamily="inherit">
                  {b.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
