// A place grows as a circle out of the button you tapped, names itself, then you zoom
// through it into its page. Used between Friends (day) and Dating (night), and for Create.
// Plain DOM on purpose: the overlay has to outlive the layout that started it.
import { haptic } from "./haptics";

type Nav = { push: (href: string) => void; prefetch: (href: string) => void };
type Veil = { bg: string; glow: string; ink: string; sub: string; word: string; dim: string };

const WORLD: Record<"meet" | "dating", Veil & { href: string }> = {
  meet: { href: "/meet", bg: "#eef2ee", glow: "rgba(61,220,145,0.35)", ink: "#0a8b4b", sub: "#54635b", word: "Friends", dim: "rgba(18,13,12,0.55)" },
  dating: { href: "/dating", bg: "#120d0c", glow: "rgba(255,71,111,0.35)", ink: "#e8345d", sub: "#c3b6ac", word: "Dating", dim: "rgba(18,13,12,0.35)" },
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

  // the world you are leaving sinks back
  const dim = document.createElement("div");
  dim.style.cssText = `position:fixed;inset:0;z-index:99;background:${v.dim};pointer-events:none;opacity:0`;
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = `position:fixed;inset:0;z-index:100;display:grid;place-items:center;pointer-events:none;background:radial-gradient(60% 45% at 50% 46%, ${v.glow}, transparent 70%), ${v.bg}`;
  const photo = card ? from?.querySelector("img")?.src : undefined;
  if (photo) {
    // the card's own photo fills the screen, then the world's colour washes over it
    const img = document.createElement("div");
    img.style.cssText = `position:absolute;inset:0;background:url("${photo}") center/cover`;
    veil.append(img);
    img.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(1.08)" }], { duration: 700, delay: 380, easing: "ease-in-out", fill: "forwards" });
  }
  const label = document.createElement("div");
  label.style.cssText = "position:relative;display:grid;justify-items:center;gap:8px;opacity:0";
  const word = document.createElement("div");
  word.textContent = v.word;
  word.style.cssText = `font-family:var(--font-fraunces),Georgia,serif;font-size:48px;line-height:1.05;letter-spacing:-0.02em;font-weight:500;color:${v.ink}`;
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
  const grow = veil.animate([{ clipPath: shape[0] }, { clipPath: shape[1] }], {
    duration: card ? 520 : 400,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    fill: "forwards",
  });
  label.animate(
    [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
    { duration: 180, delay: card ? 380 : 160, easing: ease, fill: "forwards" }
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
  dim.remove();
  await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }).finished;
  veil.remove();
}
