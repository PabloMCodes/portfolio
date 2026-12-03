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
    const image = new window.Image();
    image.src = atlas;
    image.decode().then(() => { if (!disposed) intersection.observe(element); }).catch(() => {});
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
      <span className={styles.actor} aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.span key={frame.pose} className={styles.sprite} style={{ backgroundPosition: position(frame.pose) }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.14 }} />
        </AnimatePresence>
      </span>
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
