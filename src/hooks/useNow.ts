import { useEffect, useState } from 'react';

/** Hora actual, revisada cada 20 segundos: la página se cierra sola a medianoche. */
export function useNow(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
