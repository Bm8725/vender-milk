export function VendingMachine({ liters = 38 }: { liters?: number }) {
  const rows = [
    { y: 70, n: 4, h: 56, shelf: 128 },
    { y: 150, n: 4, h: 56, shelf: 208 },
    { y: 230, n: 2, h: 40, shelf: 272 },
  ];

  return (
    <svg
      viewBox="0 0 300 440"
      className="relative w-[300px] max-w-full"
      role="img"
      aria-label={`Automat de lapte, disponibil, ${liters} litri rămași`}
    >
      <defs>
        <linearGradient id="vm-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34A46A" />
          <stop offset="1" stopColor="#176B42" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="432" rx="120" ry="8" fill="#12372A" fillOpacity=".14" />
      <rect x="20" y="10" width="260" height="420" rx="30" fill="url(#vm-body)" />
      <rect x="40" y="30" width="160" height="250" rx="16" fill="#F4FBF6" fillOpacity=".92" />

      {rows.map((r) => (
        <g key={r.y}>
          {Array.from({ length: r.n }).map((_, i) => (
            <g key={i}>
              <rect x={54 + i * 36} y={r.y} width="24" height={r.h} rx="8" fill="#fff" stroke="#BFE3CD" strokeWidth="2" />
              <rect x={60 + i * 36} y={r.y - 8} width="12" height="9" rx="2" fill="#1B7F4E" />
            </g>
          ))}
          <rect x="46" y={r.shelf} width="148" height="5" rx="2" fill="#CFEFD9" />
        </g>
      ))}

      <rect x="212" y="30" width="56" height="250" rx="14" fill="#12372A" />
      <rect x="218" y="40" width="44" height="64" rx="8" fill="#0A261B" />
      <circle cx="230" cy="54" r="4" fill="#4BE08E" />
      <text x="238" y="58" fontSize="9" fill="#7CF0B0">Liber</text>
      <text x="224" y="86" fontSize="18" fontWeight="700" fill="#7CF0B0">{liters} L</text>
      <g fill="#2C5B47">
        <circle cx="240" cy="132" r="13" />
        <circle cx="240" cy="172" r="13" />
        <circle cx="240" cy="212" r="13" />
      </g>
      <rect x="228" y="244" width="24" height="12" rx="4" fill="#4BE08E" />

      <rect x="40" y="298" width="220" height="108" rx="20" fill="#0A261B" />
      <rect x="132" y="298" width="36" height="22" rx="6" fill="#2C5B47" />
      <rect x="70" y="334" width="160" height="58" rx="12" fill="#1B4D37" />
    </svg>
  );
}