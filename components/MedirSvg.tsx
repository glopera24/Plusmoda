/* Ilustraciones de la guía de medidas, redibujadas con la paleta de PLUS MODA.
   Son esquemas propios: no llevan ninguna medida ni equivalencia de talla. */

const CUERPO = (
  <>
    <circle cx="80" cy="22" r="14" fill="#F3DDD8" stroke="#68434D" strokeWidth="2" />
    <path
      d="M55 45 Q80 38 105 45 L110 95 Q105 110 95 108 L92 135 L68 135 L65 108 Q55 110 50 95 Z"
      fill="#FCF8F7"
      stroke="#68434D"
      strokeWidth="2"
    />
  </>
);
const PIERNAS = (
  <path
    d="M68 135 L66 205 L78 205 L80 150 L82 205 L94 205 L92 135"
    fill="#F3DDD8"
    stroke="#68434D"
    strokeWidth="2"
  />
);

function Marco({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 160 222" width="160" height="222" role="img" aria-label={label} className="h-auto w-[9.5rem]">
      {children}
      <text x="80" y="218" textAnchor="middle" fontSize="9.5" fill="#68434D" fontFamily="Jost, sans-serif" letterSpacing="0.5">
        {label}
      </text>
    </svg>
  );
}

export function Busto() {
  return (
    <Marco label="Vuelta completa">
      {CUERPO}
      {PIERNAS}
      <ellipse cx="80" cy="88" rx="42" ry="10" fill="none" stroke="#B97886" strokeWidth="4" />
      <path d="M38 88 Q80 78 122 88" stroke="#B97886" strokeWidth="4" fill="none" />
    </Marco>
  );
}

export function Cintura() {
  return (
    <Marco label="Parte más angosta">
      {CUERPO}
      {PIERNAS}
      <ellipse cx="80" cy="116" rx="27" ry="8" fill="none" stroke="#B97886" strokeWidth="4" />
    </Marco>
  );
}

export function Cadera() {
  return (
    <Marco label="Parte más ancha">
      {CUERPO}
      <path
        d="M68 135 Q50 143 52 164 Q65 175 80 172 Q95 175 108 164 Q110 143 92 135 Z"
        fill="#F3DDD8"
        stroke="#68434D"
        strokeWidth="2"
      />
      <path
        d="M60 170 L64 205 L76 205 L79 168 M81 168 L84 205 L96 205 L100 170"
        fill="#F3DDD8"
        stroke="#68434D"
        strokeWidth="2"
      />
      <ellipse cx="80" cy="156" rx="40" ry="10" fill="none" stroke="#B97886" strokeWidth="4" />
    </Marco>
  );
}
