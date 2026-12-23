import type { CSSProperties, ReactNode } from 'react';

/**
 * Page en deux parties : `side` (titre, actions, tri…) et le contenu.
 * Téléphone : l'une sous l'autre. Ordinateur : `side` à gauche, fixe au défilement.
 */
export default function PageColumns({ side, children, style, sideWidth }: {
  side: ReactNode; children?: ReactNode; style?: CSSProperties; sideWidth?: number;
}) {
  const vars = sideWidth ? ({ '--kdo-side-width': `${sideWidth}px` } as CSSProperties) : undefined;
  return (
    <div className="kdo-columns" style={{ ...vars, ...style }}>
      <div className="kdo-side">{side}</div>
      <div className="kdo-main">{children}</div>
    </div>
  );
}
