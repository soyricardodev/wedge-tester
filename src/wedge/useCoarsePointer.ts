import { useEffect, useState } from "react";

function coarsePointerQuery(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(pointer: coarse)").matches && navigator.maxTouchPoints > 0;
}

export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(coarsePointerQuery);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setCoarse(coarsePointerQuery());
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  return coarse;
}
