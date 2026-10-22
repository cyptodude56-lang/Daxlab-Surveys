"use client";

// Page-change loading indicator: an animated spinner in the browser tab (favicon)
// plus a thin orange bar at the top of the page.
// It's "on" while a navigation is in flight OR while a loading screen (loading.tsx) is showing.

type Listener = (on: boolean) => void;
let navigating = false;
let loaders = 0;
let timeout: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<Listener>();

let frames: string[] | null = null;
let frameTimer: ReturnType<typeof setInterval> | undefined;
let saved: { el: HTMLLinkElement; href: string }[] = [];
let created: HTMLLinkElement | null = null;

function makeFrames() {
  const out: string[] = [];
  const size = 32;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return out;
  for (let i = 0; i < 12; i++) {
    ctx.clearRect(0, 0, size, size);
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#eeeeee";
    ctx.beginPath();
    ctx.arc(16, 16, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#f97316";
    const start = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(16, 16, 12, start, start + Math.PI * 0.6);
    ctx.stroke();
    out.push(c.toDataURL("image/png"));
  }
  return out;
}

function startFavicon() {
  if (frameTimer) return;
  frames ??= makeFrames();
  if (!frames.length) return;
  let links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]'));
  if (!links.length) {
    created = document.createElement("link");
    created.rel = "icon";
    document.head.appendChild(created);
    links = [created];
  }
  saved = links.filter((el) => el !== created).map((el) => ({ el, href: el.href }));
  let i = 0;
  const tick = () => {
    for (const el of links) el.href = frames![i % frames!.length];
    i++;
  };
  tick();
  frameTimer = setInterval(tick, 80);
}

function stopFavicon() {
  if (!frameTimer) return;
  clearInterval(frameTimer);
  frameTimer = undefined;
  for (const { el, href } of saved) el.href = href;
  saved = [];
  created?.remove();
  created = null;
}

function update() {
  const on = navigating || loaders > 0;
  if (on) startFavicon();
  else stopFavicon();
  for (const l of listeners) l(on);
}

export function navStart() {
  navigating = true;
  clearTimeout(timeout);
  timeout = setTimeout(navDone, 15_000); // never spin forever
  update();
}

export function navDone() {
  navigating = false;
  clearTimeout(timeout);
  update();
}

/** Called by loading screens while they're on the page. Returns a release function. */
export function holdLoading() {
  loaders++;
  update();
  return () => {
    loaders = Math.max(0, loaders - 1);
    update();
  };
}

export function subscribe(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
