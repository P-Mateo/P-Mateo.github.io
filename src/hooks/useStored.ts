import { useEffect, useState } from "react";

/** Un etat memorise dans le navigateur (et qui marche aussi si le stockage est bloque). */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initial : (JSON.parse(saved) as T);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Navigation privee : tant pis, on garde l'etat en memoire.
    }
  }, [key, value]);
  return [value, setValue] as const;
}
