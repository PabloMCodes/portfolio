"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { animate } from "motion/mini";
import styles from "@/app/home.module.css";

const turnFrames = [
  { phase: "reaching", src: "reaching", at: 0 },
  { phase: "edge", src: "edge", at: 130 },
  { phase: "turning", src: "turning", at: 260 },
  { phase: "almost", src: "almost", at: 390 },
  { phase: "presenting", src: "presenting", at: 520 },
] as const;
type Phase = "idle" | (typeof turnFrames)[number]["phase"];

export function PixelPablo() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const spriteRef = useRef<HTMLAnchorElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const idleHeadRef = useRef<HTMLSpanElement>(null);
  const idleBodyRef = useRef<HTMLSpanElement>(null);
  const stopIdle = useRef<(() => void) | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const navigating = useRef(false);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const head = idleHeadRef.current;
    const body = idleBodyRef.current;
    if (!scene || !head || !body) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let disposed = false;
    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let animations: ReturnType<typeof animate>[] = [];

    function cancelIdle() {
      generation += 1;
      clearTimeout(timer);
      animations.forEach((animation) => animation.cancel());
      animations = [];
      // This effect owns the activity attribute; React owns the click phase.
      delete scene!.dataset.idleActivity;
    }

    function scheduleIdle() {
      cancelIdle();
      if (disposed || !visible || document.hidden || reducedMotion.matches || navigating.current) return;

      timer = setTimeout(() => {
        const action = Math.random() < 0.5 ? "look-up" : "stretch";
        const currentGeneration = generation;
        scene!.dataset.idleActivity = action;
        const timing = { duration: action === "stretch" ? 3.4 : 2.8, times: [0, 0.22, 0.45, 0.72, 1], ease: "easeInOut" as const };
        animations = [
          animate(head!, {
            transform: action === "stretch"
              ? ["none", "translateY(-0.6%) rotate(-3deg)", "translateY(-1%) rotate(-5deg)", "translateY(-0.6%) rotate(-3deg)", "none"]
              : ["none", "translateY(-0.6%) rotate(-7deg)", "translateY(-0.6%) rotate(-7deg)", "rotate(-3deg)", "none"],
          }, timing),
          animate(body!, {
            transform: action === "stretch"
              ? ["none", "scaleY(1.025)", "scaleY(1.04)", "scaleY(1.025)", "none"]
              : ["none", "rotate(-0.5deg)", "rotate(-0.5deg)", "none", "none"],
          }, timing),
        ];
        Promise.all(animations).then(() => {
          if (!disposed && generation === currentGeneration) scheduleIdle();
        });
      }, 15_000 + Math.random() * 30_000);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scheduleIdle();
    }, { threshold: 0.1 });
    observer.observe(scene);
    document.addEventListener("visibilitychange", scheduleIdle);
    reducedMotion.addEventListener("change", scheduleIdle);
    stopIdle.current = cancelIdle;

    return () => {
      disposed = true;
      cancelIdle();
      observer.disconnect();
      document.removeEventListener("visibilitychange", scheduleIdle);
      reducedMotion.removeEventListener("change", scheduleIdle);
      stopIdle.current = null;
    };
  }, []);

  function goToProjects(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    event.preventDefault();
    if (navigating.current) return;
    navigating.current = true;
    stopIdle.current?.();
    setPhase("reaching");

    turnFrames.slice(1).forEach(({ phase: nextPhase, at }) => {
      timers.current.push(setTimeout(() => setPhase(nextPhase), at));
    });
    timers.current.push(setTimeout(() => {
      const sprite = spriteRef.current;
      const screen = screenRef.current;
      if (!sprite || !screen) {
        router.push("/projects");
        return;
      }

      const rect = sprite.getBoundingClientRect();
      screen.style.display = "block";
      screen.style.left = `${rect.left + rect.width * 0.50}px`;
      screen.style.top = `${rect.top + rect.height * 0.29}px`;
      screen.style.width = `${rect.width * 0.31}px`;
      screen.style.height = `${rect.height * 0.24}px`;

      animate(screen, {
        left: "0px",
        top: "0px",
        width: `${window.innerWidth}px`,
        height: `${window.innerHeight}px`,
        borderRadius: "0px",
      }, { duration: 0.6, ease: [0.22, 1, 0.36, 1] }).then(() => router.push("/projects"));
    }, 700));
  }

  return <div ref={sceneRef} className={styles.pixelScene} data-phase={phase}>
    <a ref={spriteRef} className={styles.pixelSprite} href="/projects" onClick={goToProjects} aria-label="Watch Pablo turn his laptop around to show his projects">
      <span className={styles.pixelAmbientLight} aria-hidden="true" />
      <Image className={styles.pixelFrame} data-active={phase === "idle"} src="/images/pablo-pixel-laptop.png" alt="" fill sizes="160px" loading="eager" unoptimized />
      <Image className={`${styles.pixelFrame} ${styles.pixelTyping}`} src="/images/pablo-pixel-typing.png" alt="" fill sizes="160px" loading="eager" unoptimized />
      <span className={styles.pixelIdleArtwork} aria-hidden="true">
        <span className={styles.pixelIdleDesk}><Image src="/images/pablo-pixel-laptop.png" alt="" fill sizes="160px" unoptimized /></span>
        <span ref={idleBodyRef} className={styles.pixelIdleBody}><Image src="/images/pablo-pixel-laptop.png" alt="" fill sizes="160px" unoptimized /></span>
        <span ref={idleHeadRef} className={styles.pixelIdleHead}><Image src="/images/pablo-pixel-laptop.png" alt="" fill sizes="160px" unoptimized /></span>
      </span>
      {turnFrames.map((frame) => <Image key={frame.phase} className={styles.pixelFrame} data-active={phase === frame.phase} src={`/images/pablo-pixel-${frame.src}.png`} alt="" fill sizes="160px" loading="eager" unoptimized />)}
      <span className={styles.pixelScreenLight} aria-hidden="true" />
      <span className={styles.typingSpark} aria-hidden="true" />
    </a>
    <a className={styles.pixelCallout} href="/projects" onClick={goToProjects}>
      <svg aria-hidden="true" viewBox="0 0 54 45" fill="none">
        <path d="M51 3C39 3 39 19 29 22c-7 2-12 0-23 17m0 0 3-12M6 39l13-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Click here to see what I’ve worked on!</span>
    </a>
    <div ref={screenRef} className={styles.pixelScreenZoom} aria-hidden="true">
      <div className={styles.pixelScreenContent}>
        <span className={styles.pixelScreenEyebrow}>Pablo Mendoza / Portfolio</span>
        <span className={styles.pixelScreenTitle}>Projects <span>↗</span></span>
        <span className={styles.pixelScreenLine} />
        <span className={styles.pixelScreenLine} />
        <span className={styles.pixelScreenLine} />
      </div>
    </div>
  </div>;
}
