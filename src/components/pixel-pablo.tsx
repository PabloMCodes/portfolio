"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { animate } from "motion/mini";
import { SuppliedPixelIdle } from "./supplied-pixel-idle";
import { DeskPothos } from "./desk-pothos";
import styles from "@/app/home.module.css";

const turnFrames = [
  { phase: "reaching", index: 0, at: 0 },
  { phase: "edge", index: 1, at: 130 },
  { phase: "turning", index: 2, at: 260 },
  { phase: "almost", index: 3, at: 390 },
  { phase: "presenting", index: 4, at: 520 },
] as const;
type Phase = "idle" | (typeof turnFrames)[number]["phase"];

export function PixelPablo() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const spriteRef = useRef<HTMLAnchorElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const navigating = useRef(false);
  const lampState = useRef(false);
  const [turnLight, setTurnLight] = useState(false);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function goToProjects(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    event.preventDefault();
    if (navigating.current) return;
    navigating.current = true;
    // Preserve the lamp actually visible, including clicks during a toggle.
    setTurnLight(lampState.current);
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
      screen.style.left = `${rect.left + rect.width * 0.40}px`;
      screen.style.top = `${rect.top + rect.height * 0.33}px`;
      screen.style.width = `${rect.width * 0.30}px`;
      screen.style.height = `${rect.height * 0.19}px`;

      animate(screen, {
        left: "0px",
        top: "0px",
        width: `${window.innerWidth}px`,
        height: `${window.innerHeight}px`,
        borderRadius: "0px",
      }, { duration: 0.6, ease: [0.22, 1, 0.36, 1] }).then(() => router.push("/projects"));
    }, 700));
  }

  return <div className={styles.pixelScene} data-phase={phase}>
    <a ref={spriteRef} className={styles.pixelSprite} href="/projects" onClick={goToProjects} aria-label="Watch Pablo turn his laptop around to show his projects">
      {phase === "idle" && <SuppliedPixelIdle lampState={lampState} />}
      {[false, true].flatMap((light) => turnFrames.map((frame) => <Image key={`${light}-${frame.phase}`} className={styles.pixelFrame} data-active={phase === frame.phase && turnLight === light} src={`/images/supplied-pixel/turn-${light ? "on" : "off"}-${frame.index}.webp`} alt="" fill sizes="240px" loading="eager" unoptimized />))}
      <DeskPothos />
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
