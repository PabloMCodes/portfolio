export type Activity = "typing" | "look" | "stretch" | "think" | "matcha" | "lamp" | "turn" | "zoom";
export type CupPosition = "desk" | "grip" | "lift" | "sip";
export type WorkspaceFrame = { activity: Activity; pose: number; cup: CupPosition; lamp: boolean };
type Step = { pose: number; duration: number; cup?: CupPosition; contact?: boolean };
type Clock = { now: () => number; set: (callback: () => void, delay: number) => unknown; clear: (timer: unknown) => void };

export const initialFrame: WorkspaceFrame = { activity: "typing", pose: 0, cup: "desk", lamp: false };
const idles = ["look", "stretch", "think", "matcha"] as const;
const sequences: Record<Exclude<Activity, "typing" | "zoom">, Step[]> = {
  look: [{ pose: 2, duration: 550 }, { pose: 3, duration: 1100 }, { pose: 2, duration: 450 }, { pose: 0, duration: 250 }],
  stretch: [{ pose: 4, duration: 450 }, { pose: 5, duration: 1400 }, { pose: 4, duration: 500 }, { pose: 0, duration: 300 }],
  think: [{ pose: 6, duration: 500 }, { pose: 7, duration: 650 }, { pose: 6, duration: 300 }, { pose: 7, duration: 450 }, { pose: 6, duration: 350 }, { pose: 0, duration: 300 }],
  matcha: [{ pose: 8, cup: "grip", duration: 550 }, { pose: 9, cup: "lift", duration: 600 }, { pose: 10, cup: "sip", duration: 1400 }, { pose: 9, cup: "lift", duration: 550 }, { pose: 8, cup: "grip", duration: 500 }, { pose: 0, cup: "desk", duration: 350 }],
  lamp: [{ pose: 11, duration: 500 }, { pose: 11, contact: true, duration: 350 }, { pose: 0, duration: 400 }],
  turn: [{ pose: 12, duration: 180 }, { pose: 13, duration: 160 }, { pose: 14, duration: 160 }, { pose: 15, duration: 240 }],
};

/** One timer owns the scene. Navigation preempts; theme changes queue behind gestures. */
export function createWorkspaceMachine(options: {
  render: (frame: WorkspaceFrame) => void;
  zoom: () => void;
  clock: Clock;
  random?: () => number;
}) {
  const { clock, render, zoom } = options;
  const random = options.random ?? Math.random;
  let frame = { ...initialFrame };
  let timer: unknown;
  let pending: (() => void) | undefined;
  let due = 0;
  let remaining = 0;
  let active = false;
  let reduced = false;
  let disposed = false;
  let desiredLamp = false;
  let lastIdle: Activity | undefined;
  const navigating = () => frame.activity === "turn" || frame.activity === "zoom";

  function update(next: Partial<WorkspaceFrame>) {
    frame = { ...frame, ...next };
    render(frame);
  }
  function cancel() {
    clock.clear(timer);
    timer = undefined;
    pending = undefined;
  }
  function arm() {
    due = clock.now() + remaining;
    timer = clock.set(() => {
      const callback = pending;
      pending = undefined;
      timer = undefined;
      if (!disposed) callback?.();
    }, remaining);
  }
  function later(callback: () => void, delay: number) {
    cancel();
    pending = callback;
    remaining = delay;
    if (active || navigating()) arm();
  }
  function settle() {
    if (disposed || navigating()) return;
    if (frame.lamp !== desiredLamp && !reduced) { play("lamp"); return; }
    update({ activity: "typing", pose: 0, cup: "desk", lamp: desiredLamp });
    if (reduced) return;
    later(() => {
      const choices = idles.filter((action) => action !== lastIdle);
      const action = choices[Math.floor(random() * choices.length)];
      lastIdle = action;
      play(action);
    }, 15_000 + random() * 30_000);
  }
  function play(activity: keyof typeof sequences) {
    cancel();
    const steps = sequences[activity];
    function next(index: number) {
      const step = steps[index];
      if (!step) {
        if (activity === "turn") { update({ activity: "zoom" }); zoom(); }
        else settle();
        return;
      }
      update({ activity, pose: step.pose, cup: step.cup ?? "desk", lamp: step.contact ? desiredLamp : frame.lamp });
      later(() => next(index + 1), step.duration);
    }
    next(0);
  }
  return {
    setActive(value: boolean) {
      if (disposed || value === active) return;
      active = value;
      if (navigating()) return;
      if (!active) {
        if (timer !== undefined) {
          remaining = Math.max(0, due - clock.now());
          clock.clear(timer);
          timer = undefined;
        }
      } else if (pending) arm();
      else settle();
    },
    setTheme(dark: boolean) {
      if (disposed) return;
      desiredLamp = dark;
      if (navigating()) return;
      if (reduced) update({ lamp: dark });
      else if (frame.activity === "typing") settle();
    },
    setReducedMotion(value: boolean) {
      if (disposed || value === reduced) return;
      reduced = value;
      if (navigating()) {
        if (reduced && frame.activity === "turn") { cancel(); update({ activity: "zoom" }); zoom(); }
        return;
      }
      cancel();
      settle();
    },
    navigate() {
      if (disposed || navigating()) return;
      cancel();
      if (reduced) { update({ activity: "zoom" }); zoom(); }
      else play("turn");
    },
    dispose() { disposed = true; cancel(); },
  };
}
