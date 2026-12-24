// All coordinates are in the original 1536 × 1024 artwork, including on phones.
export const groups = ["Compact Sedan", "Innova", "BharatBenz", "Travellers", "Bus", "Urbania"] as const;
export type Group = (typeof groups)[number];

type VehicleLayer = {
  box: [number, number, number, number];
  silhouette: string;
  lamps: [number, number][];
  slope: number;
};

export const layers: Record<Group, VehicleLayer> = {
  Bus: {
    box: [1028, 187, 255, 136], slope: .068,
    silhouette: "M1031 279 L1032 240 Q1032 222 1043 219 L1094 204 Q1116 185 1182 190 Q1248 189 1253 207 Q1279 207 1280 235 Q1275 240 1273 233 L1270 218 L1255 212 L1267 266 L1268 305 L1251 309 L1214 312 Q1202 324 1190 313 L1152 311 Q1149 320 1140 320 Q1127 320 1125 305 L1066 298 Q1064 308 1056 305 Q1049 305 1047 292 L1032 286 Z",
    lamps: [[1203,289],[1262,288]],
  },
  BharatBenz: {
    box: [742, 251, 239, 136], slope: -.115,
    silhouette: "M745 364 L745 325 L751 313 L747 308 L753 283 Q756 265 766 264 Q790 258 854 260 L861 255 L919 254 L925 261 L961 264 Q973 265 975 298 L977 341 L952 350 Q949 369 934 365 L929 356 L863 368 Q858 386 843 384 Q836 384 833 374 L789 372 Q777 385 767 371 L746 367 Z",
    lamps: [[750,346],[809,348]],
  },
  Travellers: {
    box: [1124, 349, 248, 145], slope: .087,
    silhouette: "M1128 445 L1129 402 Q1134 372 1146 366 Q1161 358 1223 352 Q1284 350 1306 367 Q1322 380 1336 402 L1341 389 L1346 393 L1346 407 Q1367 414 1366 444 L1369 451 L1368 466 L1354 469 Q1350 489 1327 482 L1321 474 L1273 475 Q1266 493 1253 491 Q1237 490 1233 469 L1170 460 Q1166 477 1152 473 Q1143 470 1141 452 L1129 449 Z",
    lamps: [[1287,434],[1361,433]],
  },
  Innova: {
    box: [833, 433, 238, 122], slope: -.084,
    silhouette: "M837 527 Q833 505 843 492 Q848 476 881 469 L879 465 L886 462 Q919 434 943 437 L1017 436 Q1042 438 1049 447 L1063 469 L1068 505 L1056 515 Q1054 538 1041 537 Q1029 537 1026 524 L974 532 Q970 551 955 551 Q941 550 939 536 L884 534 Q873 550 856 542 L850 532 Z",
    lamps: [[848,493],[922,492]],
  },
  Urbania: {
    box: [1070, 545, 267, 181], slope: -.037,
    silhouette: "M1074 688 L1078 640 L1088 624 Q1081 625 1084 607 L1096 604 Q1118 553 1148 552 L1200 548 Q1214 548 1230 553 L1316 578 Q1331 582 1334 657 L1333 682 L1321 688 Q1319 707 1305 705 Q1290 704 1287 692 L1227 700 Q1222 723 1207 722 Q1186 722 1184 701 L1129 699 Q1124 715 1104 711 L1093 696 L1075 693 Z",
    lamps: [[1081,651],[1159,653]],
  },
  "Compact Sedan": {
    box: [728, 615, 217, 115], slope: .073,
    silhouette: "M731 687 Q728 661 737 651 L749 642 Q759 621 779 620 Q823 615 855 623 Q865 625 892 646 Q900 645 901 649 L925 656 Q939 664 941 702 L929 707 Q923 727 901 717 L896 712 L829 714 Q822 729 807 725 Q798 725 795 708 L751 698 Q745 712 737 702 Z",
    lamps: [[844,672],[931,670]],
  },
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

type Layer = VehicleLayer & { group: Group; clip: Path2D; focus: number; light: number };

function drawVehicle(ctx: Context, photo: HTMLImageElement, layer: Layer, cameraX: number, cameraY: number) {
  const { box: [x,y,w,h], slope, focus, light } = layer;
  const cx = x + w / 2, foot = y + h - 10;
  // Project the nearer bends farther across the camera, keeping the tyres grounded.
  const depth = (foot - 160) / 560;
  const scale = 1 + focus * .097 + light * .038;
  ctx.save();
  ctx.translate(cx + cameraX * (3 + 7 * depth), foot + cameraY * (1 + 3 * depth));
  ctx.scale(scale, scale);
  ctx.save();
  ctx.rotate(slope);
  ctx.scale(w * .59, 17 + depth * 5);
  const shadow = ctx.createRadialGradient(0, 0, .04, 0, 0, 1);
  shadow.addColorStop(0, "#100c09f5");
  shadow.addColorStop(.58, "#110e0b96");
  shadow.addColorStop(1, "#130f0b00");
  ctx.fillStyle = shadow;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
  ctx.translate(-cx, -foot);
  ctx.save();
  ctx.clip(layer.clip);
  ctx.drawImage(photo, x, y, w, h, x, y, w, h);
  const intensity = Math.min(1, focus + light);
  if (intensity > .01) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = intensity;
    const glint = ctx.createLinearGradient(x, y, x + w, y + h * .45);
    const center = .2 + .51 * intensity + cameraX * .12;
    glint.addColorStop(0, "#ffde8b00");
    glint.addColorStop(center - .055, "#ffdc8d0a");
    glint.addColorStop(center, "#fff6cf69");
    glint.addColorStop(center + .13, "#ffdf9400");
    ctx.fillStyle = glint;
    ctx.fillRect(x, y, w, h * .68);
  }
  ctx.restore();
  ctx.globalCompositeOperation = "lighter";
  ctx.globalAlpha = intensity;
  for (const [lx,ly] of layer.lamps) {
    glow(ctx, lx, ly, 19, "#ffbd5ce5");
    glow(ctx, lx, ly, 6, "#ffffff");
  }
  ctx.restore();
}

export function mountRoad(canvas: HTMLCanvasElement) {
  const parent = canvas.parentElement;
  const context = canvas.getContext("2d");
  if (!parent || !context || !window.Path2D || !window.ResizeObserver || !window.IntersectionObserver) return;
  const scene = parent, ctx = context;
  const photo = new Image();
  const background = new Image();
  photo.src = "/journey/fleet/road.webp";
  background.src = "/journey/fleet/empty-road.webp";
  const fleet: Layer[] = groups.map(group => ({
    ...layers[group], group, clip: new Path2D(layers[group].silhouette), focus: 0, light: 0,
  }));
  const a = sample(outer), b = sample(inner);
  let frame = 0, last = 0, clock = .35, ready = false, disposed = false, visible = false, paused = false;
  let cameraX = 0, cameraY = 0, targetX = 0, targetY = 0;
  function paint(now: number) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    clock += dt;
    last = now;
    const ease = 1 - Math.exp(-dt * 9);
    cameraX += (targetX - cameraX) * ease;
    cameraY += (targetY - cameraY) * ease;
    const t = (clock % 9) / 7.55;
    ctx.clearRect(500, 0, 1036, 820);
    const heads = [ribbon(ctx, a, t, 1), ribbon(ctx, b, t, .78)];
    for (const item of fleet) {
      const [x,y,w,h] = item.box;
      const distance = Math.min(...heads.map(head =>
        head ? Math.hypot(head.x - x - w / 2, head.y - y - h * .88) : Infinity));
      const lit = Math.max(0, 1 - distance / 205);
      item.light += (lit - item.light) * ease;
      const focus = scene.dataset.highlight === item.group ? 1 : 0;
      item.focus += (focus - item.focus) * ease;
      drawVehicle(ctx, photo, item, cameraX, cameraY);
    }
    if (!scene.dataset.ready) scene.dataset.ready = "true";
    if (!paused) frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!disposed && ready && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function resize() {
    const scale = Math.min(1.45, Math.max(1, canvas.clientWidth * window.devicePixelRatio / 1036));
    canvas.width = Math.round(1036 * scale);
    canvas.height = Math.round(820 * scale);
    ctx.setTransform(canvas.width / 1036, 0, 0, canvas.height / 820, -500 * canvas.width / 1036, 0);
    if (paused) sync();
  }
  function look(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = canvas.getBoundingClientRect();
    targetX = Math.max(-1, 2 * (event.clientX - rect.left) / rect.width - 1);
    targetY = 2 * (event.clientY - rect.top) / rect.height - 1;
  }
  function reset() { targetX = targetY = 0; }
  const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  const size = new ResizeObserver(resize);
  observer.observe(canvas);
  size.observe(canvas);
  scene.addEventListener("pointermove", look);
  scene.addEventListener("pointerleave", reset);
  document.addEventListener("visibilitychange", sync);
  Promise.all([photo.decode(), background.decode()]).then(() => {
    if (disposed) return;
    resize();
    ready = true;
    sync();
  }).catch(() => { /* Keep the complete, static illustrated road. */ });
  function dispose() {
    disposed = true;
    observer.disconnect();
    size.disconnect();
    cancelAnimationFrame(frame);
    delete scene.dataset.ready;
    scene.removeEventListener("pointermove", look);
    scene.removeEventListener("pointerleave", reset);
    document.removeEventListener("visibilitychange", sync);
  }
  return { dispose, pause(value: boolean) { paused = value; sync(); } };
}
