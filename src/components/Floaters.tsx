import type { CSSProperties } from 'react';

const SHAPES = [
  [4, 60, 44, 9], [18, 8, 26, 7], [33, 70, 60, 11], [47, 20, 34, 8],
  [62, 82, 28, 6], [71, 12, 54, 10], [84, 48, 38, 8], [94, 78, 48, 12],
];

/** Figuras de fondo que flotan despacio. */
export function Floaters() {
  return (
    <div className="floaters" aria-hidden="true">
      {SHAPES.map(([left, top, size, time]) => (
        <i key={left} style={{ left: `${left}%`, top: `${top}%`, '--s': `${size}px`, '--t': `${time}s` } as CSSProperties} />
      ))}
    </div>
  );
}
