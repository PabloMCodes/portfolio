"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./desk-pothos.module.css";

const FRAME_COUNT = 8;

export function DeskPothos() {
  const root = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let ready = false;
    let disposed = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      if (reduced.matches) { setFrame(0); return; }
      if (!disposed && ready && visible && !document.hidden) {
        timer = setInterval(() => setFrame((current) => (current + 1) % FRAME_COUNT), 4500);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    const image = new window.Image();
    image.src = "/images/supplied-pixel/pothos-growth.webp";
    image.decode().then(() => {
      if (!disposed) { ready = true; sync(); }
    }).catch(() => {});
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    return () => {
      disposed = true;
      clearInterval(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, []);

  return <span ref={root} className={styles.plant} aria-hidden="true" data-pothos-frame={frame}
    style={{ backgroundPosition: `${frame * 100 / (FRAME_COUNT - 1)}% 0`, backgroundSize: `${FRAME_COUNT * 100}% 100%` }} />;
}
