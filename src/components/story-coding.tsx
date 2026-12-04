"use client";

import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import styles from "./personal-story.module.css";

const FRAME_COUNT = 4;
const SOURCE = "/images/supplied-pixel/hello-world.webp";

export function StoryCoding() {
  const root = useRef<HTMLSpanElement>(null);
  const inView = useInView(root);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let disposed = false;
    let ready = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    function sync() {
      clearInterval(timer);
      if (reducedMotion.matches) { setFrame(0); return; }
      if (!disposed && ready && inView && !document.hidden) {
        timer = setInterval(() => setFrame((current) => (current + 1) % FRAME_COUNT), 1400);
      }
    }
    const image = new window.Image();
    image.src = SOURCE;
    image.decode().then(() => {
      if (!disposed) { ready = true; sync(); }
    }).catch(() => {});
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    return () => {
      disposed = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, [inView]);

  return <motion.span ref={root} className={styles.coding} aria-hidden="true" data-coding-frame={frame}
    style={{ backgroundImage: `url('${SOURCE}')`, backgroundSize: `${FRAME_COUNT * 100}% 100%` }}
    initial={false} animate={{ backgroundPosition: `${frame * 100 / (FRAME_COUNT - 1)}% 0%` }}
    transition={{ duration: 0 }} />;
}
