export function LogoMark({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="klyvero-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f7096" />
          <stop offset="1" stopColor="#2c4259" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#klyvero-g)" />
      <rect x="9" y="8" width="4" height="16" rx="2" fill="#fff" />
      <path d="M22.5 8.5 16.5 16" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M16.5 16 22.5 23.5" stroke="#a9bfd6" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo() {
  return (
    <div className="logo">
      <LogoMark />
      <div className="logo-text fade-label">
        <span className="logo-name">Klyvero</span>
        <span className="logo-sub">Gestión de tareas</span>
      </div>
    </div>
  );
}
