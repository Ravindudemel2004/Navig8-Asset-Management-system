import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

interface MotionContextValue {
  reducedMotion: boolean;
}

const MotionContext = createContext<MotionContextValue>({ reducedMotion: false });

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(query.matches);
    const update = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return (
    <MotionContext.Provider value={{ reducedMotion }}>
      <div data-motion={reducedMotion ? "reduced" : "full"}>{children}</div>
    </MotionContext.Provider>
  );
}

export function useMotion(): MotionContextValue {
  return useContext(MotionContext);
}

export function useMotionEnabled(): boolean {
  const { reducedMotion } = useMotion();
  return !reducedMotion;
}