export function Logo({ compact = false, invert = false }: { compact?: boolean; invert?: boolean }) {
  return (
    <span className={`block leading-none ${invert ? "text-ivory" : "text-wine"}`}>
      <span
        className={`display block ${compact ? "text-[1.45rem] sm:text-[1.7rem]" : "text-[2rem]"}`}
        style={{ letterSpacing: "0.3em", textIndent: "0.3em" }}
      >
        PLUS MODA
      </span>
      <span
        className={`mt-1 block text-[0.42rem] font-normal uppercase sm:text-[0.46rem] ${invert ? "text-powder" : "text-[color:var(--color-rose-ink)]"}`}
        style={{ letterSpacing: "0.42em", textIndent: "0.42em" }}
      >
        MAK@RENA · MORELLY
      </span>
    </span>
  );
}
