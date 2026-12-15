// A place grows as a circle out of the button you tapped, names itself, then you zoom
// through it into its page. Used between Friends (day) and Dating (night), and for Create.
// Plain DOM on purpose: the overlay has to outlive the layout that started it.
import { haptic } from "./haptics";

type Nav = { push: (href: string) => void; prefetch: (href: string) => void };
type Veil = { bg: string; glow: string; ink: string; sub: string; word: string; dim: string; sky?: "dusk" | "dawn" };

const WORLD: Record<"meet" | "dating", Veil & { href: string }> = {
  meet: { href: "/meet", bg: "#eef2ee", glow: "rgba(61,220,145,0.35)", ink: "#0a8b4b", sub: "#54635b", word: "Friends", dim: "rgba(18,13,12,0.55)", sky: "dawn" },
  dating: { href: "/dating", bg: "#120d0c", glow: "rgba(255,71,111,0.35)", ink: "#e8345d", sub: "#c3b6ac", word: "Dating", dim: "rgba(18,13,12,0.35)", sky: "dusk" },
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
  const wordAt = v.sky ? GROW + 240 : card ? 380 : 200;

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
  const lights = v.sky ? sky(veil, v.sky, GROW) : [];
  const label = document.createElement("div");
  label.style.cssText = `position:relative;z-index:3;display:grid;justify-items:center;gap:8px;opacity:0${v.sky ? ";margin-top:22vh" : ""}`;
  const word = document.createElement("div");
  word.style.cssText = `font-family:var(--font-fraunces),Georgia,serif;font-size:48px;line-height:1.05;letter-spacing:-0.02em;font-weight:500;color:${v.ink};display:flex`;
  // letters rise one after another, out of a soft blur
  [...v.word].forEach((ch, k) => {
    const span = document.createElement("span");
    span.textContent = ch;
    span.style.cssText = "display:inline-block;white-space:pre";
    word.append(span);
    span.animate(
      [{ opacity: 0, transform: "translateY(14px)", filter: "blur(6px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }],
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
  const grow = veil.animate([{ clipPath: shape[0] }, { clipPath: shape[1] }], {
    duration: card ? 520 : GROW,
    easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    fill: "forwards",
  });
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
  const sceneEnd = v.sky ? GROW + 700 + v.word.length * 30 : 0;
  await new Promise((res) => setTimeout(res, Math.max(0, sceneEnd - (performance.now() - start))));
  dim.remove();
  if (v.sky) {
    // the word and the light clear first, so nothing ghosts over the new page
    const out = { duration: 140, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" } as const;
    await Promise.all([label, ...lights].map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], out).finished));
  }
  await veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: v.sky ? 240 : 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }).finished;
  veil.remove();
}

// Friends is day, Dating is night. Going to Dating the sky sets: the light sinks behind the
// horizon and stars come out. Going to Friends it rises: night lifts, a warm sun comes up.
function sky(veil: HTMLElement, kind: "dusk" | "dawn", at: number): HTMLElement[] {
  const dusk = kind === "dusk";
  // on-screen movement: strong ease-in-out, so the light leaves and lands gently
  const move = "cubic-bezier(0.77, 0, 0.175, 1)";
  const layer = (css: string) => {
    const el = document.createElement("div");
    el.style.cssText = `position:absolute;inset:0;${css}`;
    veil.append(el);
    return el;
  };
  // the sky you are leaving, washing into the one you are going to
  const from = layer(
    dusk
      ? "background:linear-gradient(180deg,#bfe9d4 0%,#f6d9b8 55%,#f3a98c 100%)"
      : "background:linear-gradient(180deg,#0b0710 0%,#2a1020 60%,#4a1830 100%)"
  );
  from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: at, easing: move, fill: "forwards" });
  layer(
    dusk
      ? "z-index:-1;background:linear-gradient(180deg,#0e0a12 0%,#24101c 55%,#4b1a2c 100%)"
      : "z-index:-1;background:linear-gradient(180deg,#d9f3e6 0%,#eef2ee 55%,#fbe7c9 100%)"
  );
  from.style.zIndex = "0";

  // the light: a soft rose moon setting, or a warm sun rising
  const orb = layer(
    `inset:auto;left:50%;top:50%;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;z-index:1;` +
      (dusk
        ? "background:radial-gradient(circle at 40% 38%,#ffd1dc,#ff5c82 60%,#c21e4b);box-shadow:0 0 80px 30px rgba(255,71,111,.45)"
        : "background:radial-gradient(circle at 40% 38%,#fffbe8,#ffd27a 60%,#f5a742);box-shadow:0 0 90px 36px rgba(255,200,110,.55)")
  );
  orb.animate(
    dusk
      ? [{ transform: "translateY(-150px) scale(1.08)" }, { transform: "translateY(70px) scale(.94)" }]
      : [{ transform: "translateY(110px) scale(.9)" }, { transform: "translateY(-90px) scale(1.04)" }],
    { duration: 650, delay: at - 60, easing: move, fill: "both" }
  );

  // the horizon the light sinks behind / rises out of: solid from the start, in the new world's colour
  layer(
    `inset:auto;left:0;right:0;top:calc(50% + 40px);bottom:0;z-index:2;` +
      (dusk ? "background:linear-gradient(180deg,#3a1626 0%,#120d0c 18%)" : "background:linear-gradient(180deg,#f7e3c4 0%,#eef2ee 18%)")
  );

  // stars come out at dusk, fade at dawn
  const stars: HTMLElement[] = [];
  for (let k = 0; k < 22; k++) {
    const size = 1.5 + ((k * 7) % 3);
    const star = layer(
      `inset:auto;left:${(k * 37) % 100}%;top:${(k * 53) % 45}%;width:${size}px;height:${size}px;border-radius:50%;background:#fff;z-index:1;box-shadow:0 0 6px rgba(255,255,255,.8)`
    );
    star.animate(dusk ? [{ opacity: 0 }, { opacity: 0.4 + (k % 3) * 0.2 }] : [{ opacity: 0.8 }, { opacity: 0 }], {
      duration: 400,
      delay: dusk ? at + 220 + k * 14 : at + k * 8,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      fill: "both",
    });
    stars.push(star);
  }
  return [orb, ...stars];
}
