import { useEffect, useState } from "react";

export default function useInView(targetId) {
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const node = document.getElementById(targetId);
    if (!node || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, [targetId]);

  return inView;
}
