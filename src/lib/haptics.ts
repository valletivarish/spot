// Touch haptics, in one place. Use them for moments that change something,
// never for every tap or scroll.
//   Android / Chrome: the Vibration API.
//   iOS Safari 18+: no vibration API exists; toggling a hidden native switch
//   plays the system selection tick, so iOS gets a tick (two for success/warning).
// Users can turn haptics off in Settings (stored on this device).

import { sfx, type Sfx } from "./sound";

export type Haptic = "tick" | "tap" | "success" | "warning" | "heavy";

const PATTERN: Record<Haptic, number | number[]> = {
  tick: 6, // selection changed: tabs, segments, chips, crossing a swipe threshold
  tap: 12, // an action went through: like, send, swipe
  success: [12, 60, 20], // you're in, joined, posted, matched
  warning: [20, 50, 20, 50, 20], // something failed: wrong code, could not post
  heavy: 26, // big gestures: super like, switching worlds
};

const KEY = "spot:haptics";
let iosSwitch: HTMLLabelElement | null = null;

export function hapticsEnabled(): boolean {
  return typeof window !== "undefined" && localStorage.getItem(KEY) !== "off";
}

export function setHapticsEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event(KEY));
}

/** For useSyncExternalStore: re-render when the setting changes in this tab or another. */
export function subscribeHaptics(cb: () => void) {
  window.addEventListener(KEY, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(KEY, cb);
    window.removeEventListener("storage", cb);
  };
}

function iosTick() {
  if (!iosSwitch) {
    const label = document.createElement("label");
    label.setAttribute("aria-hidden", "true");
    label.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.tabIndex = -1;
    label.append(input);
    document.body.append(label);
    iosSwitch = label;
  }
  iosSwitch.click();
}

// Sound is for outcomes, not for every touch: done, failed, and big gestures play by
// default; ticks and taps stay silent unless the call names a sound for that moment.
const SOUND: Record<Haptic, Sfx | null> = { tick: null, tap: null, success: "success", warning: "warning", heavy: "heavy" };

/** `sound` picks the effect for this moment; null keeps it silent. */
export function haptic(kind: Haptic = "tap", sound: Sfx | null = SOUND[kind]) {
  if (sound) sfx(sound);
  if (!hapticsEnabled()) return;
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(PATTERN[kind]);
    return;
  }
  if (!matchMedia("(pointer: coarse)").matches) return; // desktop Safari: nothing to feel
  iosTick();
  if (kind === "success" || kind === "warning") setTimeout(iosTick, kind === "success" ? 70 : 110);
}
