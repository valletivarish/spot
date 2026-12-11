// A place grows as a circle out of the button you tapped, names itself, then you zoom
// through it into its page. Used between Friends (day) and Dating (night), and for Create.
// Plain DOM on purpose: the overlay has to outlive the layout that started it.
import { haptic } from "./haptics";

type Nav = { push: (href: string) => void; prefetch: (href: string) => void };
type Veil = { bg: string; glow: string; ink: string; sub: string; word: string; dim: string };

const WORLD: Record<"meet" | "dating", Veil & { href: string }> = {
  meet: { href: "/meet", bg: "#eef2ee", glow: "rgba(61,220,145,0.35)", ink: "#0a8b4b", sub: "#54635b", word: "Friends", dim: "rgba(18,13,12,0.55)" },
  dating: { href: "/dating", bg: "#120d0c", glow: "rgba(255,71,111,0.35)", ink: "#ff476f", sub: "#c3b6ac", word: "Dating", dim: "rgba(18,13,12,0.35)" },
};
const SUB: Record<string, string> = { Friends: "Plans and people near you", Dating: "People near you, one card at a time" };

export async function switchWorld(mode: keyof typeof WORLD, from: HTMLElement | null, nav: Nav) {
  haptic("heavy");
  const saved = fetch("/api/me/mode", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode }),
  }).catch(() => {});
  await growTo(WORLD[mode].href, from, nav, WORLD[mode], saved);
}

export async function growTo(href: string, from: HTMLElement | null, nav: Nav, v: Veil, before?: Promise<unknown>) {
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

  // the world you are leaving sinks back
  const dim = document.createElement("div");
  dim.style.cssText = `position:fixed;inset:0;z-index:99;background:${v.dim};pointer-events:none;opacity:0`;
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = `position:fixed;inset:0;z-index:100;display:grid;place-items:center;pointer-events:none;background:radial-gradient(60% 45% at 50% 46%, ${v.glow}, transparent 70%), ${v.bg}`;
  const label = document.createElement("div");
  label.style.cssText = "display:grid;justify-items:center;gap:8px;opacity:0";
  const word = document.createElement("div");
  word.textContent = v.word;
  word.style.cssText = `font-family:var(--font-fraunces),Georgia,serif;font-size:48px;line-height:1.05;letter-spacing:-0.02em;font-weight:500;color:${v.ink}`;
  label.append(word);
  if (SUB[v.word]) {
    const sub = document.createElement("div");
    sub.textContent = SUB[v.word];
    sub.style.cssText = `font-family:var(--font-instrument),system-ui,sans-serif;font-size:15px;color:${v.sub}`;
    label.append(sub);
  }
  veil.append(label);
  document.body.append(dim, veil);

  dim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: "ease-out", fill: "forwards" });
  const grow = veil.animate(
    [{ clipPath: `circle(0px at ${cx}px ${cy}px)` }, { clipPath: `circle(${radius}px at ${cx}px ${cy}px)` }],
    { duration: 540, easing: "cubic-bezier(0.7, 0, 0.2, 1)", fill: "forwards" }
  );
  label.animate(
    [{ opacity: 0, transform: "translateY(16px) scale(0.92)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
    { duration: 460, delay: 220, easing: ease, fill: "forwards" }
  );

  await Promise.all([grow.finished, before]);
  nav.push(href);

  // Hold until the new page is the current one (or give up after 2.5 s), then zoom through.
  const t0 = performance.now();
  while (!location.pathname.startsWith(href) && performance.now() - t0 < 2500) {
    await new Promise((res) => setTimeout(res, 40));
  }
  await new Promise((res) => setTimeout(res, 160));
  dim.remove();
  label.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.5)", filter: "blur(8px)" }], {
    duration: 420,
    easing: "cubic-bezier(0.4, 0, 1, 1)",
    fill: "forwards",
  });
  await veil.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.12)" }], {
    duration: 460,
    delay: 60,
    easing: "cubic-bezier(0.4, 0, 0.2, 1)",
    fill: "forwards",
  }).finished;
  veil.remove();
}
