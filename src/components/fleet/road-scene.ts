// Coordinates map to the original 1536 × 1024 road artwork.
export const groups = ["Cars", "Innova", "Urbania", "Travellers", "Bus", "BharatBenz Glider"] as const;
export type Group = (typeof groups)[number];

export const layers: Record<Group, { box: [number, number, number, number]; image: string }> = {
  Cars: { box: [728, 611, 216, 119], image: "reference/cars.webp" },
  Innova: { box: [829, 432, 245, 125], image: "reference/innova.webp" },
  Bus: { box: [721, 262, 252, 128], image: "studio/bus-49-seater.webp" },
  Urbania: { box: [1073, 548, 270, 181], image: "reference/urbania.webp" },
  Travellers: { box: [1101, 350, 249, 138], image: "reference/travellers.webp" },
  "BharatBenz Glider": { box: [1027, 185, 256, 139], image: "studio/glider-53-reference.webp" },
};

// Two continuous rails, from the crown of the arch through the hairpins.
const outer = `M1085 36 C1180 36 1265 126 1234 227
  C1217 273 1209 269 1274 277 C1390 287 1392 307 1304 322
  C1178 344 915 371 910 394 C907 413 1095 435 1247 448
  C1427 464 1495 489 1296 515 Q1078 542 973 566
  C852 593 682 601 684 633 C686 670 1070 704 1196 685
  C1312 663 1456 695 1456 721 C1456 762 1230 780 1100 777`;
const inner = `M1085 40 C965 40 891 175 976 284
  Q992 305 1010 331 C919 344 737 348 737 385
  C737 414 933 445 1082 467 C1220 488 1219 506 1120 519
  C970 535 813 534 637 601 C397 691 808 766 1100 777`;

// Sample once, so the light travels at a uniform speed through tight turns.
function sample(d: string) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  const count = Math.ceil(path.getTotalLength() / 3);
  return Array.from({ length: count }, (_, i) => path.getPointAtLength(i * 3));
}

type Context = CanvasRenderingContext2D;

function glow(ctx: Context, x: number, y: number, radius: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(255,157,17,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

function ribbon(ctx: Context, route: DOMPoint[], progress: number, power: number) {
  const position = progress * route.length;
  const head = Math.floor(position);
  const end = Math.min(head, route.length - 1);
  if (end < 1) return;
  const p = route[head], next = route[head + 1];
  const point = next ? {
    x: p.x + (next.x - p.x) * (position - head),
    y: p.y + (next.y - p.y) * (position - head),
  } : p;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalCompositeOperation = "lighter";
  // Nested, tapered gold filaments with a short white-hot core.
  for (const [length, width, alpha, color] of [
    [175, 26, .075, "#ff9c14"], [143, 14, .18, "#ffac28"], [122, 7, .48, "#ffc644"],
    [88, 3.8, .94, "#fff4be"], [38, 2, 1, "#ffffff"],
  ] as const) {
    const start = Math.max(0, head - length);
    if (start >= end) continue;
    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.globalAlpha = power * alpha;
    ctx.strokeStyle = color;
    ctx.moveTo(route[start].x, route[start].y);
    for (let j = start + 1; j <= end; j++) ctx.lineTo(route[j].x, route[j].y);
    if (point) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }
  if (point) {
    ctx.globalAlpha = power;
    glow(ctx, point.x, point.y, 36, "#ffb525b0");
    glow(ctx, point.x, point.y, 10, "#fffae9");
    ctx.fillStyle = "#fff4b1";
    for (let j = 1; j < 26; j++) {
      const behind = (progress * 830 + j * 23) % 100;
      const p = route[head - Math.floor(behind)];
      if (!p) continue;
      ctx.globalAlpha = power * (1 - behind / 100);
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(j * 6.7) * behind * .19, p.y - Math.cos(j * 2) * behind * .24,
        1.6 - behind * .01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  return point;
}

export function mountRoad(canvas: HTMLCanvasElement) {
  const parent = canvas.parentElement;
  const context = canvas.getContext("2d");
  if (!parent || !context || !window.Path2D || !window.ResizeObserver || !window.IntersectionObserver) return;
  const scene = parent, ctx = context;
  const a = sample(outer), b = sample(inner);
  let frame = 0, last = 0, clock = .35, disposed = false, visible = false, paused = false;
  function paint(now: number) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    clock += dt;
    last = now;
    const t = (clock % 9) / 7.55;
    ctx.clearRect(500, 0, 1036, 820);
    ribbon(ctx, a, t, 1);
    ribbon(ctx, b, t, .78);
    if (!scene.dataset.ready) scene.dataset.ready = "true";
    if (!paused) frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function resize() {
    const scale = Math.min(1.45, Math.max(1, canvas.clientWidth * window.devicePixelRatio / 1036));
    canvas.width = Math.round(1036 * scale);
    canvas.height = Math.round(820 * scale);
    ctx.setTransform(canvas.width / 1036, 0, 0, canvas.height / 820, -500 * canvas.width / 1036, 0);
    if (paused) sync();
  }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  const size = new ResizeObserver(resize);
  observer.observe(canvas);
  size.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  resize();
  sync();
  function dispose() {
    disposed = true;
    observer.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    delete scene.dataset.ready;
    document.removeEventListener("visibilitychange", sync);
  }
  return { dispose, pause(value: boolean) { paused = value; sync(); } };
}
