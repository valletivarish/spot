// A place grows as a circle out of the button you tapped, names itself, then you zoom
// through it into its page. Used between Friends (day) and Dating (night), and for Create.
// Plain DOM on purpose: the overlay has to outlive the layout that started it.
import { haptic } from "./haptics";

type Nav = { push: (href: string) => void; prefetch: (href: string) => void };
type Veil = { bg: string; glow: string; ink: string; sub: string; word: string; dim: string; scene?: "pair" | "crowd" };

const WORLD: Record<"meet" | "dating", Veil & { href: string }> = {
  meet: { href: "/meet", bg: "#eef2ee", glow: "rgba(61,220,145,0.35)", ink: "#0a8b4b", sub: "#54635b", word: "Friends", dim: "rgba(18,13,12,0.55)", scene: "crowd" },
  dating: { href: "/dating", bg: "#120d0c", glow: "rgba(255,71,111,0.35)", ink: "#e8345d", sub: "#c3b6ac", word: "Dating", dim: "rgba(18,13,12,0.35)", scene: "pair" },
};

export async function switchWorld(mode: keyof typeof WORLD, from: HTMLElement | null, nav: Nav, card = false) {
  if (busy) return;
  haptic("heavy", mode === "dating" ? "toDating" : "toFriends");
  const saved = fetch("/api/me/mode", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode }),
  }).catch(() => {});
  await growTo(WORLD[mode].href, from, nav, WORLD[mode], saved, card);
}

/** card: `from` is a card with a photo; it opens to full screen instead of growing as a circle. */
let busy = false; // one switch at a time: a double tap must not stack a second veil

export async function growTo(href: string, from: HTMLElement | null, nav: Nav, v: Veil, before?: Promise<unknown>, card = false) {
  if (busy) return;
  busy = true;
  try {
    await grow(href, from, nav, v, before, card);
  } finally {
    busy = false;
  }
}

async function grow(href: string, from: HTMLElement | null, nav: Nav, v: Veil, before: Promise<unknown> | undefined, card: boolean) {
  nav.prefetch(href);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await before;
    return nav.push(href);
  }

  const r = from?.getBoundingClientRect();
  const cx = r ? r.left + r.width / 2 : innerWidth / 2;
  const cy = r ? r.top + r.height / 2 : innerHeight / 2;
  const radius = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
  const ease = "cubic-bezier(0.16, 1, 0.3, 1)";
  // One timeline, each beat after the last: the circle grows from the button (GROW),
  // then the sky turns, then the word rises. Nothing moves while it is still clipped away.
  const start = performance.now();
  const GROW = 380;
  const wordAt = v.scene ? SCENE[v.scene].word : card ? 380 : 200;

  // the world you are leaving sinks back
  const dim = document.createElement("div");
  dim.style.cssText = `position:fixed;inset:0;z-index:99;background:${v.dim};pointer-events:none;opacity:0`;
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = `position:fixed;inset:0;z-index:100;display:grid;place-items:center;pointer-events:none;${card ? `background:radial-gradient(60% 45% at 50% 46%, ${v.glow}, transparent 70%), ${v.bg}` : "overflow:hidden"}`;
  // Not a card: a real circle scaled up from the button. transform runs on the compositor,
  // so it stays smooth while the next page renders underneath (clip-path would not).
  const bloom = document.createElement("div");
  const glow = document.createElement("div");
  if (!card) {
    bloom.style.cssText = `position:absolute;left:${cx - radius}px;top:${cy - radius}px;width:${radius * 2}px;height:${radius * 2}px;border-radius:50%;background:${v.bg};will-change:transform`;
    glow.style.cssText = `position:absolute;inset:0;background:radial-gradient(60% 45% at 50% 40%, ${v.glow}, transparent 70%);opacity:0`;
    veil.append(bloom, glow);
  }
  const photo = card ? from?.querySelector("img")?.src : undefined;
  if (photo) {
    // the card's own photo fills the screen, then the world's colour washes over it
    const img = document.createElement("div");
    img.style.cssText = `position:absolute;inset:0;background:url("${photo}") center/cover`;
    veil.append(img);
    img.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.08)" }], { duration: 700, delay: 380, easing: "ease-in-out", fill: "forwards" });
  }
  // everything that names the place lives on one stage, so it can zoom through as one
  const stage = document.createElement("div");
  stage.style.cssText = "position:absolute;inset:0;z-index:2;display:grid;place-items:center;will-change:transform";
  veil.append(stage);
  if (v.scene) people(stage, v.scene);
  const label = document.createElement("div");
  label.style.cssText = `position:relative;z-index:3;display:grid;justify-items:center;gap:8px;opacity:0${v.scene ? ";margin-top:46vh" : ""}`;
  const word = document.createElement("div");
  word.style.cssText = `font-family:var(--font-fraunces),Georgia,serif;font-size:48px;line-height:1.05;letter-spacing:-0.02em;font-weight:500;color:${v.ink};display:flex`;
  // letters rise one after another, out of a soft blur
  [...v.word].forEach((ch, k) => {
    const span = document.createElement("span");
    span.textContent = ch;
    span.style.cssText = "display:inline-block;white-space:pre";
    word.append(span);
    span.animate(
      [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      { duration: 560, delay: wordAt + k * 30, easing: spring(0.25, ease), fill: "backwards" }
    );
  });
  label.append(word);
  stage.append(label);
  // its own view-transition layer above the page snapshots, so the screen being left
  // can never paint over it while the router swaps pages underneath
  veil.style.setProperty("view-transition-name", "veil");
  document.body.append(dim, veil);

  dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out", fill: "forwards" });
  const shape =
    card && r
      ? [`inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 30px)`, "inset(0px 0px 0px 0px round 0px)"]
      : [`circle(0px at ${cx}px ${cy}px)`, `circle(${radius}px at ${cx}px ${cy}px)`];
  const grow = card
    ? veil.animate([{ clipPath: shape[0] }, { clipPath: shape[1] }], { duration: 520, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" })
    : bloom.animate([{ transform: "scale(0.02)" }, { transform: "scale(1)" }], { duration: GROW, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" });
  if (!card) glow.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: GROW - 120, easing: "ease-out", fill: "forwards" });
  label.animate(
    [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
    { duration: 180, delay: wordAt - 40, easing: ease, fill: "forwards" }
  );

  await grow.finished; // the mode save carries on in the background
  document.documentElement.dataset.nav = "world";
  nav.push(href);

  // Hold until the new page is the current one (or give up after 2.5 s), then zoom through.
  const t0 = performance.now();
  while (!location.pathname.startsWith(href) && performance.now() - t0 < 2500) {
    await new Promise((res) => setTimeout(res, 40));
  }
  // two frames so the new screen has painted under the veil
  await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  await new Promise((res) => setTimeout(res, 80));
  // let the scene finish before revealing the page, however fast the route was
  const sceneEnd = v.scene ? SCENE[v.scene].end : 0;
  await new Promise((res) => setTimeout(res, Math.max(0, sceneEnd - (performance.now() - start))));
  dim.remove();
  // zoom through: the stage grows toward you while the veil clears, in one move
  const through = { duration: 340, easing: OUT, fill: "forwards" } as const;
  stage.animate([{ transform: "none" }, { transform: "scale(1.08)" }], through);
  await veil.animate([{ opacity: 1 }, { opacity: 0 }], through).finished;
  veil.remove();
}

// The logic of the two worlds: Friends is your crowd, Dating is one person.
// To Dating the crowd drifts away while two swirl together and a heart lands between them.
// To Friends that pair swirls apart, the heart lets go and the crowd springs out around them.
const CROWD = ["f01", "m02", "f03", "m05", "f04", "m07"];
const PAIR = ["m03", "f02"];
const HEART =
  '<svg viewBox="0 0 24 24" width="30" height="30" fill="#fff"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

// fetch the faces early, so they are decoded before anyone taps
if (typeof window !== "undefined") {
  const load = () => [...CROWD, ...PAIR].forEach((id) => { new Image().src = `/img/people/${id}-s.webp`; });
  if ("requestIdleCallback" in window) requestIdleCallback(load);
  else setTimeout(load, 1500);
}

/** A damped spring as a CSS linear() curve, so WAAPI can play it on the compositor. */
function spring(bounce: number, fallback = "cubic-bezier(0.23, 1, 0.32, 1)") {
  if (typeof CSS === "undefined" || !CSS.supports("transition-timing-function", "linear(0, 1)")) return fallback;
  const z = 1 - bounce;
  const w = 7 / z; // settles by the end of the duration
  const wd = w * Math.sqrt(1 - z * z);
  const pts = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    return i === 40 ? "1" : (1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t))).toFixed(3);
  });
  return `linear(${pts.join(",")})`;
}

const SWIRL = "cubic-bezier(0.65, 0, 0.35, 1)";
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const LEAVE = "cubic-bezier(0.32, 0, 0.67, 0)";

/** When the people scene ends (and the word starts), measured from the tap. */
const AT = 190; // faces begin while the circle is still opening
const SCENE = { pair: { word: AT + 940, end: AT + 1480 }, crowd: { word: AT + 520, end: AT + 1300 } };

function people(stage: HTMLElement, kind: "pair" | "crowd"): HTMLElement[] {
  const toDating = kind === "pair";
  const ring = toDating ? "#120d0c" : "#eef2ee";
  const R = 112; // ring radius
  const S = 60; // face size
  const SPRING = spring(0.3);
  const pos = (a: number, r: number, s = 1) => `translate(${(Math.cos(a) * r).toFixed(1)}px, ${(Math.sin(a) * r).toFixed(1)}px) scale(${s.toFixed(3)})`;
  // outer carries where a face is, inner carries how it appears: two transforms that never fight
  const make = (bg: string, size: number, z: number) => {
    const outer = document.createElement("div");
    outer.style.cssText = `position:absolute;left:50%;top:38%;width:${size}px;height:${size}px;margin:-${size / 2}px 0 0 -${size / 2}px;z-index:${z};will-change:transform`;
    const inner = document.createElement("div");
    inner.style.cssText = `width:100%;height:100%;border-radius:50%;${bg};box-shadow:0 0 0 3px ${ring},0 10px 24px -8px rgba(0,0,0,.5)`;
    outer.append(inner);
    stage.append(outer);
    return { outer, inner };
  };
  const face = (id: string) => make(`background:url(/img/people/${id}-s.webp) center 30%/cover`, S, 2);
  const angle = (k: number) => -Math.PI / 2 + (k / 8) * Math.PI * 2;
  // a swirl: angle and radius change together, sampled so the effect's easing shapes the whole path
  const swirl = (a0: number, a1: number, r0: number, r1: number, s0: number, s1: number) =>
    Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return { transform: pos(a0 + (a1 - a0) * t, r0 + (r1 - r0) * t, s0 + (s1 - s0) * t) };
    });
  const pop = (el: HTMLElement, delay: number, from = "scale(.5)") =>
    el.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: "none" }], { duration: 520, delay, easing: SPRING, fill: "both" });

  const els: HTMLElement[] = [];
  // the pair sits at ring spots 0 and 4 of 8; together they sit left and right of the heart
  const pairArc = [[angle(0), -Math.PI], [angle(4), 0]];
  PAIR.forEach((id, k) => {
    const { outer, inner } = face(id);
    els.push(outer);
    const [a0, a1] = pairArc[k];
    if (toDating) {
      pop(inner, AT + k * 40);
      outer.animate(swirl(a0, a1, R, 30, 1, 1.15), { duration: 760, delay: AT + 200, easing: SWIRL, fill: "both" });
    } else {
      inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 60, easing: OUT, fill: "both" });
      outer.animate(swirl(a1, a0, 30, R, 1.15, 1), { duration: 720, delay: AT + 160, easing: SWIRL, fill: "both" });
    }
  });
  [1, 2, 3, 5, 6, 7].forEach((spot, k) => {
    const { outer, inner } = face(CROWD[k]);
    els.push(outer);
    const a = angle(spot);
    if (toDating) {
      pop(inner, AT + 25 + k * 25);
      // the crowd thins: it drifts outward and lets go while the pair comes together
      outer.animate([{ transform: pos(a, R), opacity: 1 }, { transform: pos(a, R + 70, 0.85), opacity: 0 }], { duration: 560, delay: AT + 300 + k * 20, easing: LEAVE, fill: "both" });
    } else {
      // new faces spring out from the pair to fill the ring
      inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: AT + 420 + k * 45, easing: OUT, fill: "both" });
      outer.animate([{ transform: pos(a, 36, 0.6) }, { transform: pos(a, R) }], { duration: 640, delay: AT + 420 + k * 45, easing: SPRING, fill: "both" });
    }
  });

  const heart = make("display:grid;place-items:center;background:radial-gradient(circle at 35% 28%,#ff8aa5,#ff4d75 45%,#d81f4c)", 44, 3);
  heart.inner.innerHTML = HEART;
  heart.inner.style.boxShadow = `0 0 0 3px ${ring},0 8px 22px -6px rgba(255,71,111,.7)`;
  if (toDating) {
    heart.inner.animate([{ opacity: 0, transform: "scale(.3) rotate(-18deg)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: AT + 860, easing: spring(0.45), fill: "both" });
  } else {
    heart.inner.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 60, easing: OUT, fill: "both" });
    heart.outer.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.4)" }], { duration: 280, delay: AT + 120, easing: LEAVE, fill: "both" });
  }
  return [heart.outer, ...els];
}
