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
  haptic("heavy", mode === "dating" ? "toDating" : "toFriends");
  const saved = fetch("/api/me/mode", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode }),
  }).catch(() => {});
  await growTo(WORLD[mode].href, from, nav, WORLD[mode], saved, card);
}

/** card: `from` is a card with a photo; it opens to full screen instead of growing as a circle. */
export async function growTo(href: string, from: HTMLElement | null, nav: Nav, v: Veil, before?: Promise<unknown>, card = false) {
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
  const wordAt = v.scene === "pair" ? GROW + 680 : v.scene ? GROW + 420 : card ? 380 : 200;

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
  const lights = v.scene ? people(veil, v.scene, GROW) : [];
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
      { duration: 380, delay: wordAt + k * 30, easing: ease, fill: "backwards" }
    );
  });
  label.append(word);
  veil.append(label);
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
  const sceneEnd = v.scene === "pair" ? GROW + 1150 : v.scene ? GROW + 950 : 0;
  await new Promise((res) => setTimeout(res, Math.max(0, sceneEnd - (performance.now() - start))));
  dim.remove();
  if (v.scene) {
    // the word and the light clear first, so nothing ghosts over the new page
    const out = { duration: 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" } as const;
    await Promise.all([label, ...lights].map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], out).finished));
  }
  await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: v.scene ? 240 : 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }).finished;
  veil.remove();
}

// The logic of the two worlds: Friends is your crowd, Dating is one person.
// To Dating the crowd thins until two are left, they come together and a heart lands between them.
// To Friends that pair opens up, the heart fades and more faces join around them.
const CROWD = ["f01", "m02", "f03", "m05", "f04", "m07"];
const PAIR = ["m03", "f02"];
const HEART =
  '<svg viewBox="0 0 24 24" width="30" height="30" fill="#fff"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>';

// fetch the faces early, so they are decoded before anyone taps
if (typeof window !== "undefined") {
  const load = () => [...CROWD, ...PAIR].forEach((id) => { new Image().src = `/img/people/${id}.jpg`; });
  if ("requestIdleCallback" in window) requestIdleCallback(load);
  else setTimeout(load, 1500);
}

function people(veil: HTMLElement, kind: "pair" | "crowd", at: number): HTMLElement[] {
  const toDating = kind === "pair";
  const out = "cubic-bezier(0.23, 1, 0.32, 1)";
  const ring = toDating ? "#120d0c" : "#eef2ee";
  const R = 112; // ring radius
  const S = 60; // face size
  const face = (id: string) => {
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;left:50%;top:38%;width:${S}px;height:${S}px;margin:-${S / 2}px 0 0 -${S / 2}px;border-radius:50%;z-index:2;background:url(/img/people/${id}.jpg) center 30%/cover;box-shadow:0 0 0 3px ${ring},0 10px 24px -8px rgba(0,0,0,.5)`;
    veil.append(el);
    return el;
  };
  const spot = (k: number, n: number) => {
    const a = -Math.PI / 2 + (k / n) * Math.PI * 2;
    return `translate(${Math.round(Math.cos(a) * R)}px, ${Math.round(Math.sin(a) * R)}px)`;
  };
  const els: HTMLElement[] = [];
  // the pair sits at ring positions 0 and 4 of 8 when it is part of the crowd
  const pairRing = [spot(0, 8), spot(4, 8)];
  const pairClose = ["translate(-30px, 0)", "translate(30px, 0)"];
  const crowdSpots = [1, 2, 3, 5, 6, 7].map((k) => spot(k, 8));

  const heart = document.createElement("div");
  heart.innerHTML = HEART;
  heart.style.cssText = "position:absolute;left:50%;top:38%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;z-index:3;display:grid;place-items:center;background:radial-gradient(circle at 35% 28%,#ff8aa5,#ff4d75 45%,#d81f4c);box-shadow:0 0 0 3px " + ring + ",0 8px 22px -6px rgba(255,71,111,.7)";
  veil.append(heart);

  PAIR.forEach((id, k) => {
    const el = face(id);
    els.push(el);
    el.animate(
      toDating
        ? [{ transform: `${pairRing[k]} scale(.9)`, opacity: 0 }, { transform: `${pairRing[k]} scale(1)`, opacity: 1, offset: 0.25 }, { transform: `${pairClose[k]} scale(1.15)`, opacity: 1 }]
        : [{ transform: `${pairClose[k]} scale(1.15)`, opacity: 1 }, { transform: `${pairRing[k]} scale(1)`, opacity: 1 }],
      { duration: toDating ? 900 : 650, delay: at, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" }
    );
  });
  CROWD.forEach((id, k) => {
    const el = face(id);
    els.push(el);
    el.animate(
      toDating
        ? [{ transform: `${crowdSpots[k]} scale(.9)`, opacity: 0 }, { transform: `${crowdSpots[k]} scale(1)`, opacity: 1, offset: 0.4 }, { transform: `${crowdSpots[k]} scale(.85)`, opacity: 0 }]
        : [{ transform: `${crowdSpots[k]} scale(.9)`, opacity: 0 }, { transform: `${crowdSpots[k]} scale(1)`, opacity: 1 }],
      toDating
        ? { duration: 700, delay: at + k * 30, easing: out, fill: "both" }
        : { duration: 320, delay: at + 260 + k * 45, easing: out, fill: "both" }
    );
  });
  heart.animate(
    toDating
      ? [{ transform: "scale(.6)", opacity: 0 }, { transform: "scale(1)", opacity: 1 }]
      : [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(.6)", opacity: 0 }],
    toDating
      ? { duration: 300, delay: at + 700, easing: out, fill: "both" }
      : { duration: 260, delay: at, easing: out, fill: "both" }
  );
  return [heart, ...els];
}
