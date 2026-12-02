import type { ReactNode } from "react";

/**
 * Retícula justificada del catálogo general.
 *
 * Todas las filas comparten la misma altura de fotografía (`--ph`) y cada
 * tarjeta toma el ancho que esa altura exige para la proporción real de su
 * foto. Resultado: filas alineadas, fotografías completas, ni una banda de
 * color ni un recorte. El ancho lo decide la fotografía; la altura, el diseño.
 */
export function JustifiedGrid({ children, testId }: { children: ReactNode; testId?: string }) {
  // El contenedor de consulta va fuera: un elemento no puede consultarse a sí mismo.
  return (
    <div className="jwrap">
      <div className="jgrid" data-testid={testId}>
        {children}
      </div>
    </div>
  );
}

/**
 * Retícula editorial de las páginas de colección: columnas de altura libre,
 * cada fotografía a su proporción natural.
 */
export function EditorialGrid({ children, testId }: { children: ReactNode; testId?: string }) {
  return (
    <div className="ecol" data-testid={testId}>
      {children}
    </div>
  );
}
