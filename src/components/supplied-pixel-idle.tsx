"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import styles from "./supplied-pixel-idle.module.css";

const frames = [
  ...["typing-on", "typing-off"].flatMap((group) => [0, 1].map((index) => `${group}-${index}`)),
  ...["lamp-on", "lamp-off"].flatMap((group) => [0, 1, 2, 3, 4].map((index) => `${group}-${index}`)),
];
const source = (frame: string) => `/images/supplied-pixel/${frame}.webp`;

/** Plays the supplied whole-scene frames. Unmounting hands priority to navigation. */
export function SuppliedPixelIdle({ lampState }: { lampState: RefObject<boolean> }) {
  const root = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState("typing-off-0");

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let desired = document.documentElement.dataset.theme === "dark";
    let lamp = false;
    let direction = desired;
    let step = -1;
    let typing = 0;
    let visible = false;
    let ready = false;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function play() {
      clearTimeout(timer);
      if (disposed || !ready) return;
      if (preference.matches) {
        lamp = desired;
        lampState.current = lamp;
        step = -1;
        setFrame(`typing-${lamp ? "on" : "off"}-0`);
        return;
      }
      if (!visible || document.hidden) return;
      if (step < 0 && lamp !== desired) { direction = desired; step = 0; }
      if (step >= 0) {
        lampState.current = step === 4 ? direction : !direction;
        setFrame(`lamp-${direction ? "on" : "off"}-${step}`);
        step += 1;
        if (step === 5) { lamp = direction; step = -1; }
        timer = setTimeout(play, 180);
      } else {
        lampState.current = lamp;
        setFrame(`typing-${lamp ? "on" : "off"}-${typing}`);
        typing = 1 - typing;
        timer = setTimeout(play, 450);
      }
    }
    function syncTheme() {
      desired = document.documentElement.dataset.theme === "dark";
      // Finish the current reach before responding to another theme toggle.
      if (step < 0 || preference.matches) play();
    }
    function syncMotion() { play(); }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    });
    observer.observe(element);
    const theme = new MutationObserver(syncTheme);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    preference.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", play);
    syncMotion();
    Promise.all(frames.map((frame) => {
      const image = new window.Image();
      image.src = source(frame);
      return image.decode();
    })).then(() => {
      if (!disposed) { ready = true; play(); }
    }).catch(() => { /* The static first frame and Projects link remain available. */ });

    return () => {
      disposed = true;
      clearTimeout(timer);
      observer.disconnect();
      theme.disconnect();
      preference.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", play);
    };
  }, [lampState]);

  return <span ref={root} className={styles.idle} data-frame={frame} aria-hidden="true">
    {frames.map((name) => <motion.span key={name} className={styles.frame}
      style={{ backgroundImage: `url('${source(name)}')` }}
      initial={false} animate={{ opacity: frame === name ? 1 : 0 }} transition={{ duration: 0 }} />)}
  </span>;
}
