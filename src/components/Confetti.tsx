import { useEffect, useRef, useState, type CSSProperties } from 'react';

const PIECES = Array.from({ length: 36 }, (_, i) => {
  const angle = (i / 36) * Math.PI * 2;
  const reach = 110 + ((i * 47) % 130);
  return {
    '--x': `${Math.round(Math.cos(angle) * reach * 1.5)}px`,
    '--y': `${Math.round(Math.sin(angle) * reach + 40)}px`,
    '--r': `${(i * 83) % 720}deg`,
  } as CSSProperties;
});

/** Estalla cuando sube la cuenta de completados, no al abrir la página. */
export function Confetti({ count }: { count: number }) {
  const previous = useRef(count);
  const [burst, setBurst] = useState(0);

  useEffect(() => {
    if (count > previous.current) setBurst((n) => n + 1);
    previous.current = count;
  }, [count]);
  useEffect(() => {
    if (!burst) return;
    const timer = setTimeout(() => setBurst(0), 2000);
    return () => clearTimeout(timer);
  }, [burst]);

  if (!burst) return null;
  return (
    <div className="confetti" key={burst} aria-hidden="true">
      {PIECES.map((style, i) => <i key={i} className={`c${i % 8}`} style={style} />)}
    </div>
  );
}
