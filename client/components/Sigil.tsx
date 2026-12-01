export function Sigil({ lit = 0, size = 44 }: { lit?: number; size?: number }) {
  return (<svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="sigil">
    {[46, 36, 26].map((r, i) => <circle key={r} cx="50" cy="50" r={r} className={i < lit ? 'lit' : ''} strokeDasharray={i === 1 ? '5 4' : undefined} />)}
    <path d="M50 22 58 45 78 50 58 55 50 78 42 55 22 50 42 45Z" />
  </svg>);
}
