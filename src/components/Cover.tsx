import { useEffect, useRef, useState } from 'react';
import { findCover, knownCover } from '../search/covers';

/** Imagen decorativa de un juego. Se pide cuando está por verse; si no hay, queda el fondo. */
export function Cover({ id, title }: { id: string; title: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState(() => knownCover(id) ?? null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (url) return;
    let alive = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        void findCover(id, title).then((found) => alive && setUrl(found));
      },
      { rootMargin: '150px' },
    );
    observer.observe(ref.current!);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [id, title, url]);

  return (
    <span ref={ref} className="cover" aria-hidden="true">
      {url && !broken && <img src={url} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} />}
    </span>
  );
}
