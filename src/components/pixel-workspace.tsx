"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { animate } from "motion/mini";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { createWorkspaceMachine, initialFrame } from "./pixel-workspace-machine";
import styles from "./pixel-workspace.module.css";

const atlas = "/images/pixel-workspace/poses.webp";
const position = (pose: number) => `${(pose % 4) * 100 / 3}% ${Math.floor(pose / 4) * 100 / 3}%`;
const cups = {
  desk: { left: "51%", top: "51.5%", rotate: 0 },
  grip: { left: "51%", top: "50.5%", rotate: -3 },
  lift: { left: "43.5%", top: "30%", rotate: -6 },
  sip: { left: "44%", top: "22%", rotate: -16 },
};

// The head is sampled directly from the original sprite, never the generated atlas.
const headPoses: Record<number, { x: string; y: string; rotate: number }> = {
  2: { x: "0%", y: "-1%", rotate: -4 },
  3: { x: "0%", y: "-1%", rotate: -4 },
  4: { x: "-3%", y: "-1%", rotate: -2 },
  5: { x: "-6%", y: "-3%", rotate: -6 },
  6: { x: "-1%", y: "0%", rotate: 1 },
  7: { x: "1%", y: "1%", rotate: 4 },
  8: { x: "-3%", y: "2%", rotate: 3 },
  9: { x: "-1%", y: "0%", rotate: 2 },
  10: { x: "1%", y: "1%", rotate: 4 },
  11: { x: "5%", y: "1%", rotate: -3 },
};
const neutralHead = { x: "0%", y: "0%", rotate: 0 };
// Foreground hands cross the head mask during these poses; keep only their silhouettes.
const handClips: Record<number, string> = {
  5: "polygon(22% 44%, 31% 32.6%, 31.9% 29.8%, 34.4% 29.8%, 37.1% 32.3%, 36.4% 36.8%, 34.1% 39.8%, 27% 48%, 23.9% 48.5%, 22% 44%, 49.1% 27.9%, 50.7% 23.4%, 54.9% 24.9%, 57.1% 29.6%, 60.3% 39.6%, 58.3% 43%, 55.4% 42.3%, 53.3% 35.3%, 50% 33.1%, 49.1% 27.9%, 22% 44%)",
  6: "polygon(49.6% 19.9%, 53.1% 20.1%, 56.9% 24.9%, 58.7% 41%, 56.2% 43.8%, 52.7% 41.8%, 51.8% 31.3%, 49.1% 27.1%)",
  7: "polygon(51.1% 14.7%, 54.3% 15.9%, 57.2% 22.1%, 59.8% 37.6%, 58.2% 41%, 54.7% 39.1%, 52.5% 25.1%, 50.2% 21.6%)",
  9: "polygon(29.3% 41.3%, 36.1% 35.6%, 37.5% 32.6%, 40.8% 31.6%, 43.1% 34.6%, 42% 39.1%, 39.1% 42%, 32.6% 47.8%, 29.5% 46.3%)",
  10: "polygon(28.6% 38.3%, 34.4% 29.9%, 36.4% 26.4%, 39.7% 24.1%, 41.8% 25.6%, 43.5% 29.1%, 42.4% 33.6%, 39.1% 35.1%, 33.5% 44.3%, 30.3% 43.8%)",
};

export function PixelWorkspace() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState(initialFrame);
  const [active, setActive] = useState(false);
  const scene = useRef<HTMLAnchorElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const machine = useRef<ReturnType<typeof createWorkspaceMachine> | null>(null);

  useEffect(() => {
    const element = scene.current;
    const overlay = screen.current;
    if (!element || !overlay) return;
    let disposed = false;
    let visible = false;
    let zoom: ReturnType<typeof animate> | undefined;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const controller = createWorkspaceMachine({
      render: setFrame,
      clock: {
        now: () => performance.now(),
        set: (callback, delay) => window.setTimeout(callback, delay),
        clear: (timer) => window.clearTimeout(timer as number | undefined),
      },
      zoom: () => {
        if (preference.matches) { router.push("/projects"); return; }
        const rect = element.getBoundingClientRect();
        Object.assign(overlay.style, {
          display: "grid", left: `${rect.left + rect.width * 0.46}px`,
          top: `${rect.top + rect.height * 0.36}px`, width: `${rect.width * 0.22}px`,
          height: `${rect.height * 0.19}px`,
        });
        zoom = animate(overlay, {
          left: "0px", top: "0px", width: `${window.innerWidth}px`, height: `${window.innerHeight}px`, borderRadius: "0px",
        }, { duration: 0.6, ease: [0.22, 1, 0.36, 1] });
        zoom.then(() => { if (!disposed) router.push("/projects"); });
      },
    });
    machine.current = controller;
    const syncTheme = () => controller.setTheme(document.documentElement.dataset.theme === "dark");
    const syncMotion = () => {
      controller.setReducedMotion(preference.matches);
      if (preference.matches && zoom) { zoom.cancel(); router.push("/projects"); }
    };
    const syncVisibility = () => {
      const playing = visible && !document.hidden;
      setActive(playing);
      controller.setActive(playing);
    };
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    }, { threshold: 0.15 });
    const theme = new MutationObserver(syncTheme);
    // Decode before starting so no animation can expose an unloaded frame.
    const images = [atlas, "/images/pablo-pixel-laptop.png"].map((src) => {
      const image = new window.Image();
      image.src = src;
      return image.decode();
    });
    Promise.all(images).then(() => { if (!disposed) intersection.observe(element); }).catch(() => {});
    syncMotion();
    syncTheme();
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    preference.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      disposed = true;
      controller.dispose();
      zoom?.cancel();
      overlay.style.display = "none";
      intersection.disconnect();
      theme.disconnect();
      preference.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncVisibility);
      machine.current = null;
    };
  }, [router]);

  function openProjects(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reduced || !machine.current) return;
    event.preventDefault();
    machine.current.navigate();
  }

  return <div className={styles.workspace} data-activity={frame.activity} data-lamp={frame.lamp ? "on" : "off"}>
    <a ref={scene} href="/projects" className={styles.scene} onClick={openProjects} aria-label="Explore my projects — Pablo turns his laptop toward you">
      <span className={styles.ambient} aria-hidden="true" />
      <span className={`${styles.sprite} ${styles.furniture}`} aria-hidden="true" />
      <span className={`${styles.sprite} ${styles.lamp}`} aria-hidden="true" />
      <motion.span className={styles.originalHead} aria-hidden="true" initial={false}
        animate={headPoses[frame.pose] ?? neutralHead} transition={{ duration: reduced ? 0 : 0.3, ease: "easeInOut" }} />
      <span className={styles.actor} aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.span key={frame.pose} className={styles.sprite} style={{ backgroundPosition: position(frame.pose) }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.14 }} />
        </AnimatePresence>
      </span>
      <AnimatePresence initial={false}>
        {handClips[frame.pose] && <motion.span key={frame.pose} className={styles.sprite} aria-hidden="true"
          style={{ backgroundPosition: position(frame.pose), clipPath: handClips[frame.pose] }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.14 }} />}
      </AnimatePresence>
      <motion.span className={`${styles.sprite} ${styles.hands}`} aria-hidden="true" style={{ backgroundPosition: position(1) }}
        animate={{ opacity: !reduced && active && frame.activity === "typing" ? [0, 1, 0] : 0 }}
        transition={{ duration: reduced ? 0 : 0.85, repeat: !reduced && active && frame.activity === "typing" ? Infinity : 0, ease: "linear" }} />
      <motion.span className={styles.matcha} aria-hidden="true" initial={false} animate={cups[frame.cup]} transition={{ duration: reduced ? 0 : 0.35, ease: "easeInOut" }} />
      <span className={styles.lampLight} aria-hidden="true" />
      <span className={styles.screenLight} aria-hidden="true" />
    </a>
    <a href="/projects" className={styles.callout} onClick={openProjects}>
      <svg aria-hidden="true" viewBox="0 0 54 45" fill="none"><path d="M51 3C39 3 39 19 29 22c-7 2-12 0-23 17m0 0 3-12M6 39l13-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <span>Explore<br />my work!</span>
    </a>
    <div ref={screen} className={styles.zoom} aria-hidden="true">
      <div className={styles.screenContent}><span>Pablo Mendoza / Portfolio</span><strong>Projects</strong><i /><i /><i /></div>
    </div>
  </div>;
}
