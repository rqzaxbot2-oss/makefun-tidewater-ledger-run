// Tidewater Ledger — every pixel. The office, the cellar, Mira, the rings and the two panels.
import { VIEW, FLOOR_Y, PALETTE as C, OFFICE, CELLAR, UI, ITEMS, LINES } from './config.js';

const TAU = Math.PI * 2;

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function poly(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
}

function softEllipse(ctx, x, y, rx, ry, inner) {
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, inner);
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function text(ctx, string, x, y, size, color, font = 'Georgia, "Times New Roman", serif', align = 'left') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(string, x, y);
  ctx.restore();
}

function smallCaps(ctx, string, x, y, size, color, spacing = 2, align = 'left') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(string.toUpperCase(), x, y);
  ctx.restore();
}

function wrapText(ctx, string, x, y, maxWidth, lineHeight, maxLines) {
  const words = string.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const shown = lines.join(' ').split(' ').length;
    if (shown < words.length) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1);
      lines[maxLines - 1] = `${last}…`;
    }
  }
  for (let i = 0; i < lines.length; i += 1) ctx.fillText(lines[i], x, y + i * lineHeight);
}

let grainPlate = null;

function grain() {
  if (grainPlate) return grainPlate;
  const plate = document.createElement('canvas');
  plate.width = VIEW.width;
  plate.height = VIEW.height;
  const g = plate.getContext('2d');
  const data = g.createImageData(VIEW.width, VIEW.height);
  const rnd = mulberry32(0x71de);
  for (let i = 0; i < data.data.length; i += 4) {
    if (rnd() < 0.5) {
      data.data[i] = 0;
      data.data[i + 1] = 0;
      data.data[i + 2] = 0;
      data.data[i + 3] = 11;
    } else {
      data.data[i] = 255;
      data.data[i + 1] = 244;
      data.data[i + 2] = 224;
      data.data[i + 3] = 6;
    }
  }
  g.putImageData(data, 0, 0);
  grainPlate = plate;
  return plate;
}

export function paint(ctx, world, opts) {
  const width = opts.w;
  const height = opts.h;
  const scale = Math.min(width / VIEW.width, height / VIEW.height);
  const ox = (width - VIEW.width * scale) / 2;
  const oy = (height - VIEW.height * scale) / 2;
  const time = opts.time ?? 0;
  const still = Boolean(opts.still);
  const state = world.state;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05090c';
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.width, VIEW.height);
  ctx.clip();
  ctx.textBaseline = 'alphabetic';

  if (!state.started) {
    paintOffice(ctx, state, time, still);
    paintGrain(ctx);
    paintVignette(ctx);
    paintTitle(ctx, time, still);
  } else {
    if (state.room === 'office') paintOffice(ctx, state, time, still);
    else paintCellar(ctx, state, time, still);
    paintGrain(ctx);
    paintVignette(ctx);
    if (state.ended) paintEnding(ctx, time, still);
    else {
      paintHotspots(ctx, world, time, still);
      paintInterface(ctx, world, time, still);
    }
  }

  if (state.mouse.inside) paintPointer(ctx, world);
  ctx.restore();
}

// ---------------------------------------------------------------- office

function paintOffice(ctx, state, time, still) {
  officeWall(ctx);
  officeWindow(ctx, time, still);
  officeLedgerBoard(ctx, state);
  officeSkirting(ctx);
  officeFloor(ctx, state);
  officeDesk(ctx);
  officeLantern(ctx, state, time, still);
  officeHatch(ctx, state);
  paintMira(ctx, {
    x: OFFICE.miraX,
    floorY: FLOOR_Y,
    lit: state.lanternLit,
    flip: false,
    time,
  });
}

function officeWall(ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#0b2030');
  wall.addColorStop(0.55, '#173e50');
  wall.addColorStop(1, '#0f2b38');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);

  ctx.strokeStyle = 'rgba(3, 12, 16, 0.35)';
  ctx.lineWidth = 1;
  for (let x = 44; x < VIEW.width; x += 148) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 452);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(6, 20, 27, 0.55)';
  ctx.fillRect(0, 248, VIEW.width, 7);
  ctx.fillStyle = 'rgba(120, 180, 195, 0.09)';
  ctx.fillRect(0, 248, VIEW.width, 1.5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(0, 255, VIEW.width, 2);

  const cool = ctx.createRadialGradient(940, 190, 60, 940, 190, 470);
  cool.addColorStop(0, 'rgba(105, 165, 185, 0.10)');
  cool.addColorStop(1, 'rgba(105, 165, 185, 0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);

  softEllipse(ctx, 200, 430, 300, 80, 'rgba(4, 12, 16, 0.14)');
  softEllipse(ctx, 1180, 440, 260, 70, 'rgba(4, 12, 16, 0.14)');
}

function officeWindow(ctx, time, still) {
  const { x, y, w, h } = OFFICE.window;
  const frame = 14;
  const ix = x + frame;
  const iy = y + frame;
  const iw = w - frame * 2;
  const ih = h - frame * 2;

  ctx.save();
  ctx.beginPath();
  ctx.rect(ix, iy, iw, ih);
  ctx.clip();

  const sky = ctx.createLinearGradient(0, iy, 0, iy + ih);
  sky.addColorStop(0, '#07131d');
  sky.addColorStop(0.55, '#0e2837');
  sky.addColorStop(0.8, '#153547');
  sky.addColorStop(1, '#0a202c');
  ctx.fillStyle = sky;
  ctx.fillRect(ix, iy, iw, ih);

  const rnd = mulberry32(0x5eed);
  for (let i = 0; i < 46; i += 1) {
    const sx = ix + 6 + rnd() * (iw - 12);
    const sy = iy + 4 + rnd() * 132;
    const radius = 0.5 + rnd() * 0.9;
    const twinkle = still ? 1 : 0.72 + 0.28 * Math.sin(time / 800 + i);
    ctx.fillStyle = `rgba(210, 228, 232, ${(0.16 + rnd() * 0.46) * twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, TAU);
    ctx.fill();
  }

  const mx = ix + 226;
  const my = iy + 64;
  ctx.strokeStyle = 'rgba(8, 24, 34, 0.45)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ix + 150, 128);
  ctx.quadraticCurveTo(ix + 232, 118, ix + 338, 130);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(ix + 186, 140);
  ctx.quadraticCurveTo(ix + 250, 134, ix + 312, 142);
  ctx.stroke();
  const halo = ctx.createRadialGradient(mx, my, 18, mx, my, 106);
  halo.addColorStop(0, 'rgba(222, 232, 226, 0.20)');
  halo.addColorStop(0.36, 'rgba(200, 220, 220, 0.07)');
  halo.addColorStop(1, 'rgba(200, 220, 220, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 112, my - 112, 224, 224);
  ctx.beginPath();
  ctx.arc(mx, my, 28, 0, TAU);
  ctx.fillStyle = '#ecebdb';
  ctx.fill();
  ctx.fillStyle = 'rgba(150, 158, 148, 0.20)';
  ctx.beginPath();
  ctx.arc(mx - 8, my - 6, 5, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx + 9, my + 7, 3.4, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx + 2, my - 14, 2.2, 0, TAU);
  ctx.fill();
  const limb = ctx.createLinearGradient(mx - 26, my - 20, mx + 28, my + 20);
  limb.addColorStop(0, 'rgba(10, 22, 30, 0)');
  limb.addColorStop(1, 'rgba(10, 22, 30, 0.16)');
  ctx.beginPath();
  ctx.arc(mx, my, 28, 0, TAU);
  ctx.fillStyle = limb;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(ix, 276);
  ctx.lineTo(ix + 54, 262);
  ctx.lineTo(ix + 122, 246);
  ctx.lineTo(ix + 198, 254);
  ctx.lineTo(ix + 262, 270);
  ctx.lineTo(ix + 262, 278);
  ctx.lineTo(ix, 278);
  ctx.closePath();
  ctx.fillStyle = '#071721';
  ctx.fill();

  ctx.fillStyle = '#071219';
  poly(ctx, [
    [ix + 86, 258],
    [ix + 98, 258],
    [ix + 95, 236],
    [ix + 89, 236],
  ]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 214, 140, 0.85)';
  ctx.beginPath();
  ctx.arc(ix + 92, 234, 1.8, 0, TAU);
  ctx.fill();
  const beam = ctx.createLinearGradient(ix + 92, 234, ix + 190, 234);
  beam.addColorStop(0, 'rgba(255, 210, 140, 0.14)');
  beam.addColorStop(1, 'rgba(255, 210, 140, 0)');
  ctx.fillStyle = beam;
  poly(ctx, [
    [ix + 93, 232],
    [ix + 190, 226],
    [ix + 190, 244],
    [ix + 93, 237],
  ]);
  ctx.fill();

  const water = ctx.createLinearGradient(0, 278, 0, iy + ih);
  water.addColorStop(0, '#0a2230');
  water.addColorStop(1, '#071721');
  ctx.fillStyle = water;
  ctx.fillRect(ix, 278, iw, iy + ih - 278);

  const waves = mulberry32(0x9a11);
  for (let i = 0; i < 18; i += 1) {
    const wy = 280 + i * 1.6;
    const wx = ix + waves() * iw * 0.6;
    const ww = 26 + waves() * 96;
    ctx.strokeStyle = `rgba(150, 195, 205, ${0.04 + waves() * 0.08})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + ww, wy);
    ctx.stroke();
  }
  for (let i = 0; i < 18; i += 1) {
    const gy = 280 + i * 1.5;
    const gx = mx - 36 + waves() * 72;
    const gw = 3 + waves() * 12;
    ctx.fillStyle = `rgba(235, 240, 220, ${0.10 + waves() * 0.30})`;
    ctx.fillRect(gx, gy, gw, 1);
  }

  const buoy = ctx.createRadialGradient(ix + 406, 288, 0, ix + 406, 288, 13);
  buoy.addColorStop(0, 'rgba(224, 92, 70, 0.42)');
  buoy.addColorStop(1, 'rgba(224, 92, 70, 0)');
  ctx.fillStyle = buoy;
  ctx.fillRect(ix + 392, 274, 28, 28);
  ctx.fillStyle = '#d05a46';
  ctx.beginPath();
  ctx.arc(ix + 406, 288, 1.7, 0, TAU);
  ctx.fill();

  const rain = mulberry32(0x7a1);
  const fall = still ? 0 : (time * 0.05) % 340;
  for (let i = 0; i < 64; i += 1) {
    const rx = ix + rain() * iw;
    const base = rain() * 340;
    const len = 8 + rain() * 26;
    const ry = iy + ((base + fall) % 340) - 24;
    const alpha = 0.05 + rain() * 0.18;
    ctx.strokeStyle = `rgba(190, 220, 230, ${alpha})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 3.5, ry + len);
    ctx.stroke();
  }

  ctx.restore();

  ctx.fillStyle = '#142730';
  ctx.fillRect(x, y, w, frame);
  ctx.fillRect(x, y + h - frame, w, frame);
  ctx.fillRect(x, y, frame, h);
  ctx.fillRect(x + w - frame, y, frame, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ix - 0.5, iy - 0.5, iw + 1, ih + 1);
  ctx.strokeStyle = 'rgba(2, 10, 14, 0.6)';
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  for (const mxp of [ix + iw / 3, ix + (2 * iw) / 3]) {
    ctx.fillStyle = '#0d1e27';
    ctx.fillRect(mxp - 4.5, iy, 9, ih);
    ctx.fillStyle = 'rgba(140, 190, 200, 0.07)';
    ctx.fillRect(mxp - 4.5, iy, 1.5, ih);
  }

  ctx.fillStyle = '#1b3540';
  ctx.fillRect(x - 14, y + h - 4, w + 28, 12);
  ctx.fillStyle = 'rgba(255, 235, 200, 0.08)';
  ctx.fillRect(x - 14, y + h - 4, w + 28, 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(x - 14, y + h + 8, w + 28, 4);
}

function officeLedgerBoard(ctx, state) {
  const { x, y, w, h } = OFFICE.ledger;
  ctx.fillStyle = 'rgba(2, 8, 12, 0.38)';
  ctx.fillRect(x + 5, y + 7, w, h);

  rr(ctx, x, y, w, h, 3);
  ctx.fillStyle = '#3a2a1c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.42)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const px = x + 7;
  const py = y + 7;
  const pw = w - 14;
  const ph = h - 14;
  const paper = ctx.createLinearGradient(px, py, px + pw, py + ph);
  paper.addColorStop(0, '#e2d4b8');
  paper.addColorStop(0.72, '#d3c3a5');
  paper.addColorStop(1, '#b9a987');
  ctx.fillStyle = paper;
  ctx.fillRect(px, py, pw, ph);

  const rnd = mulberry32(0x1ed);
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = `rgba(120, 96, 66, ${0.05 + rnd() * 0.06})`;
    ctx.beginPath();
    ctx.arc(px + 10 + rnd() * (pw - 20), py + 12 + rnd() * (ph - 24), 2 + rnd() * 4, 0, TAU);
    ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = '#3b2a1c';
  ctx.font = '700 9px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '1.2px';
  ctx.fillText('HARBOUR LEDGER', x + w / 2, y + 22);
  ctx.restore();

  for (let i = 0; i < 5; i += 1) {
    const ly = y + 33 + i * 11;
    ctx.strokeStyle = 'rgba(18, 34, 44, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 6, ly);
    ctx.lineTo(px + pw - 6, ly);
    ctx.stroke();
  }

  for (let i = 0; i < 5; i += 1) {
    const ly = y + 30 + i * 11;
    let wx = px + 9;
    const count = 2 + Math.floor(rnd() * 3);
    for (let j = 0; j < count; j += 1) {
      const len = 7 + rnd() * 24;
      ctx.strokeStyle = 'rgba(30, 40, 44, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(wx, ly);
      ctx.lineTo(wx + len, ly);
      ctx.stroke();
      wx += len + 5 + rnd() * 8;
    }
  }

  ctx.save();
  ctx.fillStyle = '#2a2119';
  ctx.font = '700 10px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('4.2', px + pw - 12, y + 67);
  ctx.restore();

  if (state.ledgerRead) {
    const glow = ctx.createRadialGradient(px + pw - 26, y + 66, 1, px + pw - 26, y + 66, 28);
    glow.addColorStop(0, 'rgba(255, 200, 103, 0.30)');
    glow.addColorStop(1, 'rgba(255, 200, 103, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px + pw - 58, y + 40, 62, 54);
    ctx.strokeStyle = 'rgba(255, 200, 103, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + pw - 40, y + 71);
    ctx.lineTo(px + pw - 10, y + 71);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(168, 52, 47, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(px + pw - 16, py + ph - 14, 7.5, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(px + pw - 21, py + ph - 14);
  ctx.lineTo(px + pw - 11, py + ph - 14);
  ctx.stroke();

  for (const [cx, cy] of [
    [x + 6, y + 6],
    [x + w - 6, y + 6],
    [x + 6, y + h - 6],
    [x + w - 6, y + h - 6],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, TAU);
    ctx.fillStyle = '#d9b45e';
    ctx.fill();
  }
}

function officeSkirting(ctx) {
  ctx.fillStyle = '#0a1d26';
  ctx.fillRect(0, FLOOR_Y - 18, VIEW.width, 18);
  ctx.fillStyle = 'rgba(120, 180, 195, 0.10)';
  ctx.fillRect(0, FLOOR_Y - 18, VIEW.width, 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(0, FLOOR_Y - 2, VIEW.width, 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 1;
  for (const sx of [180, 520, 860, 1120]) {
    ctx.beginPath();
    ctx.moveTo(sx, FLOOR_Y - 12);
    ctx.lineTo(sx + 26, FLOOR_Y - 12);
    ctx.stroke();
  }
}

function officeFloor(ctx, state) {
  const base = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  base.addColorStop(0, '#263330');
  base.addColorStop(0.5, '#192523');
  base.addColorStop(1, '#0a1110');
  ctx.fillStyle = base;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);

  const vpX = 640;
  const vpY = 250;
  const k = (FLOOR_Y - vpY) / (VIEW.height - vpY);
  const lines = [];
  for (let bx = -420; bx <= 1700; bx += 118) {
    lines.push({ bottom: bx, top: vpX + (bx - vpX) * k });
  }

  const plank = mulberry32(0x40f);
  for (let i = 0; i < lines.length - 1; i += 1) {
    const a = lines[i];
    const b = lines[i + 1];
    poly(ctx, [
      [a.top, FLOOR_Y],
      [b.top, FLOOR_Y],
      [b.bottom, VIEW.height],
      [a.bottom, VIEW.height],
    ]);
    const tone = plank();
    ctx.fillStyle =
      tone > 0.55
        ? `rgba(255, 205, 150, ${0.012 + (tone - 0.55) * 0.05})`
        : `rgba(0, 0, 0, ${0.02 + tone * 0.05})`;
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(3, 10, 11, 0.42)';
  ctx.lineWidth = 1;
  for (const line of lines) {
    ctx.beginPath();
    ctx.moveTo(line.top, FLOOR_Y);
    ctx.lineTo(line.bottom, VIEW.height);
    ctx.stroke();
  }
  for (const [jy, alpha] of [
    [556, 0.2],
    [634, 0.24],
  ]) {
    ctx.strokeStyle = `rgba(3, 10, 11, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(0, jy + 0.5);
    ctx.lineTo(VIEW.width, jy + 0.5);
    ctx.stroke();
  }

  const grain = mulberry32(0x82b);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i += 1) {
    const gx = grain() * VIEW.width;
    const gy = 486 + grain() * 200;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 30 + grain() * 80, gy + 4 + grain() * 10);
    ctx.stroke();
  }

  if (state.lanternLit) softEllipse(ctx, 268, 548, 330, 126, 'rgba(255, 170, 80, 0.16)');
  softEllipse(ctx, 990, 512, 250, 78, 'rgba(120, 180, 200, 0.05)');

  poly(ctx, [
    [748, FLOOR_Y],
    [1180, FLOOR_Y],
    [1130, 596],
    [812, 596],
  ]);
  ctx.fillStyle = 'rgba(120, 180, 200, 0.035)';
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 1.2;
  for (const [sx, sy, len] of [
    [120, 512, 46],
    [390, 570, 64],
    [610, 512, 40],
    [470, 610, 52],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy + 2);
    ctx.stroke();
  }
}

function officeDesk(ctx) {
  const { x, y, w } = OFFICE.desk;
  softEllipse(ctx, x + w / 2, FLOOR_Y + 2, 314, 18, 'rgba(0, 0, 0, 0.42)');

  for (const lx of [x + 36, x + w - 72]) {
    const leg = ctx.createLinearGradient(lx, 0, lx + 20, 0);
    leg.addColorStop(0, '#553823');
    leg.addColorStop(0.45, '#372213');
    leg.addColorStop(1, '#1d120c');
    ctx.fillStyle = leg;
    ctx.fillRect(lx, 438, 20, FLOOR_Y - 438);
    ctx.fillStyle = 'rgba(255, 200, 140, 0.10)';
    ctx.fillRect(lx, 438, 2, FLOOR_Y - 438);
  }

  const apron = ctx.createLinearGradient(0, 410, 0, 440);
  apron.addColorStop(0, '#553822');
  apron.addColorStop(0.6, '#3a2415');
  apron.addColorStop(1, '#26170e');
  ctx.fillStyle = apron;
  ctx.fillRect(x + 16, 412, w - 32, 28);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x + 16, 436, w - 32, 4);

  ctx.strokeStyle = 'rgba(15, 8, 5, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 212, 418, 136, 16);
  ctx.beginPath();
  ctx.arc(x + 280, 426, 2.6, 0, TAU);
  ctx.fillStyle = '#d9b45e';
  ctx.fill();

  poly(ctx, [
    [x + 16, y],
    [x + w - 16, y],
    [x + w + 6, y + 28],
    [x - 6, y + 28],
  ]);
  const top = ctx.createLinearGradient(x, y, x + w, y);
  top.addColorStop(0, '#946445');
  top.addColorStop(0.4, '#6a462b');
  top.addColorStop(1, '#332014');
  ctx.fillStyle = top;
  ctx.fill();
  poly(ctx, [
    [x - 6, y + 28],
    [x + w + 6, y + 28],
    [x + w + 2, y + 40],
    [x - 2, y + 40],
  ]);
  const edge = ctx.createLinearGradient(0, y + 28, 0, y + 40);
  edge.addColorStop(0, '#3a2415');
  edge.addColorStop(1, '#1d110a');
  ctx.fillStyle = edge;
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 220, 170, 0.10)';
  ctx.fillRect(x, y, w, 1.5);

  ctx.strokeStyle = 'rgba(30, 15, 8, 0.35)';
  ctx.lineWidth = 1;
  for (const [gx, gy, gl] of [
    [90, 386, 120],
    [250, 394, 180],
    [430, 380, 140],
  ]) {
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + gl, gy + 1);
    ctx.stroke();
  }

  paintDeskPapers(ctx);
}

function paintDeskPapers(ctx) {
  const sheets = [
    { x: 302, y: 358, w: 64, h: 30, r: -0.07 },
    { x: 320, y: 354, w: 62, h: 28, r: 0.05 },
    { x: 288, y: 352, w: 58, h: 26, r: 0.02 },
  ];
  for (const sheet of sheets) {
    ctx.save();
    ctx.translate(sheet.x + sheet.w / 2, sheet.y + sheet.h / 2);
    ctx.rotate(sheet.r);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(-sheet.w / 2 + 2, -sheet.h / 2 + 2, sheet.w, sheet.h);
    ctx.fillStyle = '#cdbfa3';
    ctx.fillRect(-sheet.w / 2, -sheet.h / 2, sheet.w, sheet.h);
    ctx.strokeStyle = 'rgba(18, 34, 44, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i += 1) {
      const ly = -sheet.h / 2 + 8 + i * 7;
      ctx.beginPath();
      ctx.moveTo(-sheet.w / 2 + 7, ly);
      ctx.lineTo(sheet.w / 2 - 9, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.strokeStyle = '#1b2328';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(392, 362);
  ctx.lineTo(420, 376);
  ctx.stroke();
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(420, 376);
  ctx.lineTo(424, 378);
  ctx.stroke();

  ctx.fillStyle = '#101c20';
  rr(ctx, 466, 362, 16, 20, 3);
  ctx.fill();
  ctx.fillStyle = '#1d3138';
  ctx.fillRect(471, 357, 6, 6);
  ctx.fillStyle = 'rgba(160, 210, 220, 0.18)';
  ctx.fillRect(469, 365, 2, 12);
}

function officeLantern(ctx, state, time, still) {
  const lit = state.lanternLit;
  const cx = 188;
  const flameY = 330;
  const flicker = still ? 1 : 1 + 0.035 * Math.sin(time / 90) + 0.018 * Math.sin(time / 37);

  if (lit) {
    const halo = ctx.createRadialGradient(cx, flameY, 6, cx, flameY, 390);
    halo.addColorStop(0, `rgba(255, 226, 164, ${0.5 * flicker})`);
    halo.addColorStop(0.16, 'rgba(255, 196, 108, 0.34)');
    halo.addColorStop(0.46, 'rgba(255, 164, 72, 0.16)');
    halo.addColorStop(1, 'rgba(255, 150, 60, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const wash = ctx.createRadialGradient(cx, flameY, 40, cx, flameY, 620);
    wash.addColorStop(0, 'rgba(255, 176, 88, 0.13)');
    wash.addColorStop(0.5, 'rgba(255, 168, 78, 0.05)');
    wash.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    softEllipse(ctx, cx, 392, 56, 9, 'rgba(255, 180, 90, 0.22)');
  }

  ctx.globalAlpha = lit ? 1 : 0.72;

  ctx.strokeStyle = '#7a5c28';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(166, 292);
  ctx.quadraticCurveTo(188, 226, 210, 292);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240, 211, 138, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(166, 292);
  ctx.quadraticCurveTo(188, 228, 210, 292);
  ctx.stroke();
  for (const ex of [166, 210]) {
    ctx.beginPath();
    ctx.arc(ex, 294, 3, 0, TAU);
    ctx.fillStyle = '#b08a3e';
    ctx.fill();
  }

  ctx.fillStyle = '#b08a3e';
  rr(ctx, 184, 268, 8, 7, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(188, 267, 4, 0, TAU);
  ctx.fill();

  poly(ctx, [
    [172, 276],
    [204, 276],
    [216, 292],
    [160, 292],
  ]);
  const cap = ctx.createLinearGradient(160, 276, 216, 292);
  cap.addColorStop(0, '#f0d38a');
  cap.addColorStop(0.45, '#c9a24a');
  cap.addColorStop(1, '#7a5c28');
  ctx.fillStyle = cap;
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 32, 10, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70, 46, 16, 0.55)';
  ctx.lineWidth = 1.5;
  for (const vx of [174, 184, 194, 204]) {
    ctx.beginPath();
    ctx.moveTo(vx, 279);
    ctx.lineTo(vx + (vx - 188) * 0.18, 289);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(166, 292, 44, 8);
  ctx.fillStyle = 'rgba(255, 235, 190, 0.22)';
  ctx.fillRect(166, 292, 44, 1.5);

  ctx.beginPath();
  ctx.moveTo(167, 344);
  ctx.bezierCurveTo(161, 330, 163, 306, 171, 300);
  ctx.lineTo(205, 300);
  ctx.bezierCurveTo(213, 306, 215, 330, 209, 344);
  ctx.closePath();
  if (lit) {
    const glass = ctx.createLinearGradient(0, 300, 0, 344);
    glass.addColorStop(0, 'rgba(255, 246, 212, 0.88)');
    glass.addColorStop(0.45, 'rgba(255, 218, 138, 0.84)');
    glass.addColorStop(1, 'rgba(255, 172, 72, 0.72)');
    ctx.fillStyle = glass;
  } else {
    ctx.fillStyle = '#122a31';
  }
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 46, 16, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (lit) {
    softEllipse(ctx, cx, 332, 18, 17, 'rgba(255, 240, 188, 0.68)');
    ctx.beginPath();
    ctx.moveTo(cx, flameY - 16 * flicker);
    ctx.bezierCurveTo(cx - 6, flameY - 5, cx - 5, flameY + 7, cx, flameY + 12);
    ctx.bezierCurveTo(cx + 5, flameY + 7, cx + 6, flameY - 5, cx, flameY - 16 * flicker);
    ctx.closePath();
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, flameY - 8);
    ctx.quadraticCurveTo(cx - 3, flameY, cx, flameY + 7);
    ctx.quadraticCurveTo(cx + 3, flameY, cx, flameY - 8);
    ctx.fillStyle = '#fffef8';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, flameY + 11, 3.2, 1.4, 0, 0, TAU);
    ctx.fillStyle = 'rgba(70, 44, 18, 0.45)';
    ctx.fill();
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, flameY + 12);
    ctx.lineTo(cx, flameY + 16);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(180, 215, 225, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(173, 305);
    ctx.lineTo(172, 340);
    ctx.stroke();
  }

  if (lit) {
    ctx.strokeStyle = 'rgba(255, 255, 245, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(174, 306);
    ctx.lineTo(173, 338);
    ctx.stroke();
  }

  for (const gx of [168, 208]) {
    ctx.strokeStyle = '#6f5324';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, 300);
    ctx.lineTo(gx, 346);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 211, 138, 0.4)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(gx - 0.5, 300);
    ctx.lineTo(gx - 0.5, 346);
    ctx.stroke();
  }

  ctx.fillStyle = '#8a6a2f';
  ctx.fillRect(166, 344, 44, 8);
  poly(ctx, [
    [164, 352],
    [212, 352],
    [208, 376],
    [168, 376],
  ]);
  const font = ctx.createLinearGradient(164, 352, 212, 376);
  font.addColorStop(0, '#e6c274');
  font.addColorStop(0.45, '#b08a3e');
  font.addColorStop(1, '#6f5324');
  ctx.fillStyle = font;
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 32, 10, 0.45)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(50, 32, 10, 0.3)';
  ctx.beginPath();
  ctx.moveTo(168, 362);
  ctx.lineTo(208, 362);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 240, 210, 0.18)';
  ctx.fillRect(169, 354, 2, 20);

  ctx.strokeStyle = '#6f5324';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(212, 366);
  ctx.lineTo(219, 366);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(222, 366, 3.4, 0, TAU);
  ctx.fillStyle = '#b08a3e';
  ctx.fill();
  ctx.strokeStyle = 'rgba(50, 32, 10, 0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();

  poly(ctx, [
    [158, 376],
    [218, 376],
    [214, 384],
    [162, 384],
  ]);
  const foot = ctx.createLinearGradient(158, 376, 218, 384);
  foot.addColorStop(0, '#c9a24a');
  foot.addColorStop(1, '#6f5324');
  ctx.fillStyle = foot;
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 235, 190, 0.28)';
  ctx.fillRect(160, 376, 56, 1.4);

  ctx.strokeStyle = 'rgba(255, 240, 205, 0.3)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(165, 344);
  ctx.lineTo(170, 302);
  ctx.stroke();

  ctx.globalAlpha = 1;
}

function officeHatch(ctx, state) {
  const { x, y, w, h } = OFFICE.hatch;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  poly(ctx, [
    [x - 34, y + 6],
    [x + 10, y + 2],
    [x + 18, y + h + 6],
    [x - 26, y + h + 10],
  ]);
  ctx.fill();

  poly(ctx, [
    [x - 26, y - 12],
    [x + w + 26, y - 12],
    [x + w + 36, y + h + 12],
    [x - 36, y + h + 12],
  ]);
  ctx.fillStyle = '#26383f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 180, 195, 0.12)';
  ctx.lineWidth = 1;
  ctx.stroke();

  poly(ctx, [
    [x - 10, y + 2],
    [x + w + 10, y + 2],
    [x + w + 18, y + h - 2],
    [x - 18, y + h - 2],
  ]);
  ctx.fillStyle = '#04090c';
  ctx.fill();

  if (!state.hatchOpen) {
    poly(ctx, [
      [x + 14, y + 12],
      [x + w - 14, y + 12],
      [x + w - 4, y + h - 14],
      [x + 4, y + h - 14],
    ]);
    const lid = ctx.createLinearGradient(x, y, x + w, y + h);
    lid.addColorStop(0, '#e8c677');
    lid.addColorStop(0.35, '#c9a24a');
    lid.addColorStop(0.8, '#8a6a2f');
    lid.addColorStop(1, '#6a4f22');
    ctx.fillStyle = lid;
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 26, 10, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    poly(ctx, [
      [x + 20, y + 18],
      [x + w - 20, y + 18],
      [x + w - 12, y + h - 20],
      [x + 12, y + h - 20],
    ]);
    ctx.strokeStyle = 'rgba(255, 235, 180, 0.18)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(80, 52, 18, 0.4)';
    ctx.lineWidth = 1.2;
    for (const t of [0.25, 0.5, 0.75]) {
      const farX = x + 14 + (w - 28) * t;
      const nearX = x + 4 + (w - 8) * t;
      ctx.beginPath();
      ctx.moveTo(farX, y + 13);
      ctx.lineTo(nearX, y + h - 15);
      ctx.stroke();
    }

    for (let i = 0; i < 6; i += 1) {
      const t = (i + 0.5) / 6;
      const farX = x + 22 + (w - 44) * t;
      const nearX = x + 12 + (w - 24) * t;
      for (const [rx, ry] of [
        [farX, y + 19],
        [nearX, y + h - 21],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.1, 0, TAU);
        ctx.fillStyle = '#f0d38a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rx + 0.7, ry + 0.9, 1.3, 0, TAU);
        ctx.fillStyle = 'rgba(60, 40, 12, 0.5)';
        ctx.fill();
      }
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    rr(ctx, x + 76, y + 34, 38, 20, 5);
    ctx.fill();
    rr(ctx, x + 74, y + 32, 38, 20, 5);
    ctx.fillStyle = '#6f5324';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 235, 190, 0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 93, y + 42, 9, 0, TAU);
    ctx.strokeStyle = '#f0d38a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 93, y + 42, 9, 0, TAU);
    ctx.strokeStyle = 'rgba(70, 46, 16, 0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (const hx of [x + 38, x + w - 66]) {
      rr(ctx, hx, y + 6, 28, 9, 2);
      ctx.fillStyle = '#3a2a16';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 220, 160, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + 4, y + 10.5, 1.8, 0, TAU);
      ctx.fillStyle = '#c9a24a';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx + 24, y + 10.5, 1.8, 0, TAU);
      ctx.fill();
    }

    text(ctx, 'T.W. 9', x + 22, y + 30, 9, 'rgba(60, 40, 12, 0.55)', 'Georgia, serif');

    ctx.fillStyle = 'rgba(255, 235, 180, 0.12)';
    poly(ctx, [
      [x + 18, y + 14],
      [x + 54, y + 14],
      [x + 44, y + h - 16],
      [x + 8, y + h - 16],
    ]);
    ctx.fill();
  } else {
    poly(ctx, [
      [x - 6, y + 6],
      [x + w + 6, y + 6],
      [x + w + 14, y + h - 6],
      [x - 14, y + h - 6],
    ]);
    ctx.fillStyle = '#04090c';
    ctx.fill();

    for (let i = 0; i < 3; i += 1) {
      const sy = y + h - 34 + i * 10;
      ctx.fillStyle = `rgba(70, 95, 105, ${0.18 - i * 0.04})`;
      ctx.fillRect(x + 24 + i * 10, sy, w - 48 - i * 20, 4);
    }

    poly(ctx, [
      [x + 14, y + 10],
      [x + w - 14, y + 10],
      [x + w - 26, y - 56],
      [x + 26, y - 56],
    ]);
    const lid = ctx.createLinearGradient(0, y - 56, 0, y + 10);
    lid.addColorStop(0, '#7a5c28');
    lid.addColorStop(0.55, '#b08a3e');
    lid.addColorStop(1, '#d9b45e');
    ctx.fillStyle = lid;
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 18, 8, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(50, 32, 10, 0.35)';
    ctx.lineWidth = 1.2;
    for (const t of [0.3, 0.5, 0.7]) {
      const fx = x + 20 + (w - 40) * t;
      const bx = x + 32 + (w - 64) * t;
      ctx.beginPath();
      ctx.moveTo(fx, y + 8);
      ctx.lineTo(bx, y - 54);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(x + 95, y - 22, 8, 0, TAU);
    ctx.strokeStyle = '#f0d38a';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(30, 18, 8, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 16, y + 10);
    ctx.lineTo(x + w - 16, y + 10);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- cellar

function paintCellar(ctx, state, time, still) {
  cellarWall(ctx);
  cellarStairs(ctx);
  cellarFloor(ctx);
  cellarCrates(ctx);
  cellarSafe(ctx, state);
  cellarBell(ctx, time, still);
  paintMira(ctx, {
    x: CELLAR.miraX,
    floorY: FLOOR_Y,
    lit: true,
    flip: true,
    time,
  });
}

function cellarWall(ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, '#081722');
  wall.addColorStop(0.5, '#0e2531');
  wall.addColorStop(1, '#0a1b24');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW.width, FLOOR_Y);

  const rnd = mulberry32(0x5701);
  let row = 0;
  for (let y = 66; y < FLOOR_Y; y += 46) {
    const offset = row % 2 === 0 ? 0 : 55;
    for (let x = -60 + offset; x < VIEW.width + 60; x += 110) {
      const bw = 96 + rnd() * 26;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.006 + rnd() * 0.016})`;
      ctx.fillRect(x, y, bw, 40);
      ctx.strokeStyle = 'rgba(2, 8, 12, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - 0.5, y - 0.5, bw + 1, 41);
    }
    row += 1;
  }

  softEllipse(ctx, 250, 430, 270, 90, 'rgba(20, 44, 38, 0.20)');
  softEllipse(ctx, 1060, 400, 230, 80, 'rgba(18, 40, 40, 0.18)');

  ctx.fillStyle = '#0c1d24';
  ctx.fillRect(0, 34, VIEW.width, 10);
  ctx.fillStyle = 'rgba(150, 190, 200, 0.09)';
  ctx.fillRect(0, 34, VIEW.width, 2);
  for (const bx of [180, 640, 1100]) {
    ctx.fillStyle = '#0a171d';
    ctx.fillRect(bx, 28, 12, 22);
  }

  ctx.strokeStyle = 'rgba(200, 220, 225, 0.09)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(1240, 40);
    ctx.lineTo(1170 - i * 12, 92 + i * 14);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(1240, 40, 34 + i * 24, 2.2, 2.9);
    ctx.stroke();
  }
}

function cellarStairs(ctx) {
  const { x, y, w, h } = CELLAR.stairs;

  rr(ctx, x - 14, y - 14, w + 28, h + 20, 6);
  ctx.fillStyle = '#1a313b';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#040d11';
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = 'rgba(3, 9, 12, 0.65)';
  poly(ctx, [
    [x, y],
    [x + 22, y],
    [x + 32, FLOOR_Y],
    [x, FLOOR_Y],
  ]);
  ctx.fill();
  poly(ctx, [
    [x + w, y],
    [x + w - 22, y],
    [x + w - 32, FLOOR_Y],
    [x + w, FLOOR_Y],
  ]);
  ctx.fill();

  const dx = x + 46;
  const dy = y + 18;
  const dw = w - 92;
  const dh = 74;
  const frame = 5;
  ctx.fillStyle = '#191009';
  ctx.fillRect(dx - frame, dy - frame, dw + frame * 2, dh + frame * 2);
  const door = ctx.createLinearGradient(0, dy, 0, dy + dh);
  door.addColorStop(0, '#ffe0a6');
  door.addColorStop(0.35, '#e0a862');
  door.addColorStop(1, '#8a4a28');
  ctx.fillStyle = door;
  ctx.fillRect(dx, dy, dw, dh);
  const core = ctx.createRadialGradient(dx + dw / 2, dy + dh * 0.7, 4, dx + dw / 2, dy + dh * 0.7, 90);
  core.addColorStop(0, 'rgba(255, 240, 200, 0.55)');
  core.addColorStop(1, 'rgba(255, 220, 160, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = 'rgba(60, 30, 14, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(dx + dw / 2, dy + 4);
  ctx.lineTo(dx + dw / 2, dy + dh - 4);
  ctx.stroke();

  ctx.fillStyle = '#2a2018';
  ctx.fillRect(dx - 6, dy + dh, dw + 12, 10);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.18)';
  ctx.fillRect(dx - 6, dy + dh, dw + 12, 2);

  const steps = 9;
  const top = dy + dh + 12;
  const bottom = FLOOR_Y;
  const stepH = (bottom - top) / steps;
  const treadH = 9;
  for (let i = 0; i < steps; i += 1) {
    const sy = top + i * stepH;
    const inset = 22 + (steps - i) * 1.8;
    const sx = x + inset;
    const sw = w - inset * 2;
    const riser = ctx.createLinearGradient(0, sy + treadH, 0, sy + stepH);
    riser.addColorStop(0, '#4a3829');
    riser.addColorStop(1, '#19130e');
    ctx.fillStyle = riser;
    ctx.fillRect(sx, sy + treadH, sw, stepH - treadH);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(sx, sy + treadH, sw, 3);
    const tread = ctx.createLinearGradient(0, sy, 0, sy + treadH);
    tread.addColorStop(0, i < 3 ? '#a17d54' : '#6d543a');
    tread.addColorStop(1, '#433321');
    ctx.fillStyle = tread;
    ctx.fillRect(sx - 2, sy, sw + 4, treadH);
    ctx.fillStyle = `rgba(255, 208, 145, ${0.34 - i * 0.026})`;
    ctx.fillRect(sx - 2, sy, sw + 4, 2);
    ctx.fillStyle = `rgba(255, 180, 100, ${0.14 - i * 0.013})`;
    ctx.fillRect(sx, sy + treadH, sw, stepH - treadH);
    ctx.fillStyle = 'rgba(255, 220, 160, 0.12)';
    ctx.fillRect(sx - 2, sy, 2, stepH);
  }

  const cone = ctx.createLinearGradient(0, top, 0, bottom);
  cone.addColorStop(0, 'rgba(255, 196, 120, 0.20)');
  cone.addColorStop(0.55, 'rgba(255, 170, 90, 0.06)');
  cone.addColorStop(1, 'rgba(255, 170, 90, 0)');
  ctx.fillStyle = cone;
  poly(ctx, [
    [dx, dy + dh],
    [dx + dw, dy + dh],
    [x + w - 30, bottom],
    [x + 30, bottom],
  ]);
  ctx.fill();

  ctx.strokeStyle = '#0a1419';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + w - 46, top + 8);
  ctx.lineTo(x + w - 56, bottom - 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150, 110, 70, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + w - 47, top + 8);
  ctx.lineTo(x + w - 57, bottom - 26);
  ctx.stroke();
  ctx.strokeStyle = '#0a1419';
  ctx.lineWidth = 3;
  for (const ty of [top + 40, top + 120, top + 200]) {
    ctx.beginPath();
    ctx.moveTo(x + w - 34, ty);
    ctx.lineTo(x + w - 48, ty + 4);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(40, 60, 40, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 24, bottom - 8, 30, 8, -0.2, 0, TAU);
  ctx.fill();
}


function cellarFloor(ctx) {
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW.height);
  floor.addColorStop(0, '#1a2827');
  floor.addColorStop(0.6, '#111c1e');
  floor.addColorStop(1, '#080f11');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);

  const vpX = 640;
  const vpY = 240;
  const k = (FLOOR_Y - vpY) / (VIEW.height - vpY);
  ctx.strokeStyle = 'rgba(3, 9, 11, 0.5)';
  ctx.lineWidth = 1;
  for (let bx = -500; bx <= 1800; bx += 160) {
    const topX = vpX + (bx - vpX) * k;
    ctx.beginPath();
    ctx.moveTo(topX, FLOOR_Y);
    ctx.lineTo(bx, VIEW.height);
    ctx.stroke();
  }
  for (const jy of [506, 552, 612, 690]) {
    ctx.beginPath();
    ctx.moveTo(0, jy + 0.5);
    ctx.lineTo(VIEW.width, jy + 0.5);
    ctx.stroke();
  }

  const rnd = mulberry32(0x5a3);
  ctx.strokeStyle = 'rgba(160, 135, 62, 0.42)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 44; i += 1) {
    const sx = 270 + rnd() * 260;
    const sy = 498 + rnd() * 76;
    const len = 5 + rnd() * 14;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + len, sy - 3 + rnd() * 6);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i += 1) {
    const sx = 720 + rnd() * 140;
    const sy = 520 + rnd() * 60;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 5 + rnd() * 10, sy - 2 + rnd() * 4);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.ellipse(700, 520, 92, 16, 0, 0, TAU);
  ctx.fillStyle = 'rgba(8, 20, 26, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 170, 190, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 190, 110, 0.18)';
  ctx.fillRect(660, 515, 44, 2);
  ctx.fillRect(688, 522, 26, 1.5);
  ctx.strokeStyle = 'rgba(180, 210, 220, 0.10)';
  ctx.beginPath();
  ctx.ellipse(700, 520, 48, 7, 0, 0, TAU);
  ctx.stroke();

  softEllipse(ctx, 180, 522, 230, 84, 'rgba(255, 180, 90, 0.09)');
  softEllipse(ctx, 390, 542, 180, 60, 'rgba(255, 180, 90, 0.06)');
}

function cellarCrates(ctx) {
  for (const crate of CELLAR.crates) paintCrate(ctx, crate);
}

function paintCrate(ctx, { x, y, s }) {
  const topH = Math.round(s * 0.16);
  const depth = Math.round(s * 0.1);
  softEllipse(ctx, x + s / 2, y + s - 2, s * 0.7, s * 0.12, 'rgba(0, 0, 0, 0.45)');

  poly(ctx, [
    [x + depth, y - topH],
    [x + s + depth * 0.4, y - topH],
    [x + s, y],
    [x, y],
  ]);
  ctx.fillStyle = '#4a3524';
  ctx.fill();

  const wood = ctx.createLinearGradient(x, y, x + s, y + s);
  wood.addColorStop(0, '#5c422a');
  wood.addColorStop(0.5, '#3f2c1c');
  wood.addColorStop(1, '#241810');
  ctx.fillStyle = wood;
  ctx.fillRect(x, y, s, s);

  ctx.strokeStyle = 'rgba(20, 10, 6, 0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 3; i += 1) {
    const py = y + (s / 3) * i;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + s, py);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(12, 7, 4, 0.7)';
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);

  ctx.strokeStyle = 'rgba(94, 68, 42, 0.85)';
  ctx.lineWidth = Math.max(3, s * 0.05);
  ctx.beginPath();
  ctx.moveTo(x + 4, y + s - 4);
  ctx.lineTo(x + s - 4, y + 4);
  ctx.stroke();

  for (const [nx, ny] of [
    [x + 7, y + 7],
    [x + s - 7, y + 7],
    [x + 7, y + s - 7],
    [x + s - 7, y + s - 7],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 1.6, 0, TAU);
    ctx.fillStyle = 'rgba(20, 12, 7, 0.8)';
    ctx.fill();
  }

  text(
    ctx,
    'T.W.',
    x + s / 2,
    y + s * 0.62,
    Math.max(7, Math.round(s * 0.11)),
    'rgba(217, 203, 176, 0.38)',
    'Georgia, serif',
    'center',
  );

  ctx.fillStyle = 'rgba(255, 190, 110, 0.12)';
  ctx.fillRect(x, y, 2, s);
}

function cellarSafe(ctx, state) {
  const { x, y, h } = CELLAR.safe;
  const front = { x: x + 40, y: y + 22, w: 200, h: h - 2 };

  softEllipse(ctx, x + 120, y + h + 10, 160, 20, 'rgba(0, 0, 0, 0.5)');

  ctx.fillStyle = '#0c181d';
  ctx.fillRect(front.x + 12, y + h - 4, 24, 14);
  ctx.fillRect(front.x + front.w - 36, y + h - 4, 24, 14);

  poly(ctx, [
    [x, y],
    [x + 200, y],
    [front.x + 200, front.y],
    [front.x, front.y],
  ]);
  const topFace = ctx.createLinearGradient(x, y, x + 200, front.y);
  topFace.addColorStop(0, '#243741');
  topFace.addColorStop(1, '#16262e');
  ctx.fillStyle = topFace;
  ctx.fill();

  poly(ctx, [
    [x, y],
    [front.x, front.y],
    [front.x, front.y + front.h],
    [x, y + h - 20],
  ]);
  ctx.fillStyle = '#1b2b33';
  ctx.fill();

  const skin = ctx.createLinearGradient(front.x, front.y, front.x + front.w, front.y + front.h);
  skin.addColorStop(0, '#4d6772');
  skin.addColorStop(0.5, '#3f5661');
  skin.addColorStop(1, '#2e444e');
  ctx.fillStyle = skin;
  ctx.fillRect(front.x, front.y, front.w, front.h);

  ctx.strokeStyle = '#22343c';
  ctx.lineWidth = 8;
  ctx.strokeRect(front.x + 7, front.y + 7, front.w - 14, front.h - 14);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.strokeRect(front.x + 3, front.y + 3, front.w - 6, front.h - 6);

  for (let i = 0; i < 8; i += 1) {
    const rx = front.x + 22 + i * 22;
    for (const ry of [front.y + 15, front.y + front.h - 15]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.9, 0, TAU);
      ctx.fillStyle = '#6d838c';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx + 0.6, ry + 0.7, 1.2, 0, TAU);
      ctx.fillStyle = 'rgba(10, 20, 24, 0.6)';
      ctx.fill();
    }
  }

  ctx.fillStyle = 'rgba(255, 190, 110, 0.30)';
  ctx.fillRect(front.x, front.y, 3, front.h);
  const rim = ctx.createLinearGradient(front.x, 0, front.x + 44, 0);
  rim.addColorStop(0, 'rgba(255, 190, 110, 0.12)');
  rim.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = rim;
  ctx.fillRect(front.x, front.y, 44, front.h);

  for (const hy of [front.y + 30, front.y + 150]) {
    ctx.fillStyle = '#16262e';
    rr(ctx, front.x + front.w - 10, hy, 16, 32, 4);
    ctx.fill();
    ctx.fillStyle = '#5a7480';
    ctx.fillRect(front.x + front.w - 7, hy + 4, 3, 24);
  }

  if (!state.safeOpen) {
    for (let i = 0; i < 3; i += 1) {
      const cx = front.x + 52 + i * 48;
      const cy = front.y + 38;
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, TAU);
      ctx.fillStyle = '#0b171c';
      ctx.fill();
      ctx.strokeStyle = '#d9b45e';
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let t = 0; t < 12; t += 1) {
        const a = (t / 12) * TAU;
        ctx.strokeStyle = 'rgba(240, 211, 138, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9);
        ctx.lineTo(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12);
        ctx.stroke();
      }
      const pointer = [-0.6, 0.4, -0.2][i] - Math.PI / 2;
      ctx.strokeStyle = '#ffe7b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(pointer) * 10, cy + Math.sin(pointer) * 10);
      ctx.stroke();
      poly(ctx, [
        [cx - 3, cy - 21],
        [cx + 3, cy - 21],
        [cx, cy - 16],
      ]);
      ctx.fillStyle = '#c9a24a';
      ctx.fill();
    }

    const wx = front.x + 100;
    const wy = front.y + 116;
    ctx.beginPath();
    ctx.arc(wx, wy, 38, 0, TAU);
    ctx.fillStyle = '#22343c';
    ctx.fill();
    ctx.strokeStyle = '#c9a24a';
    ctx.lineWidth = 5;
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * TAU + 0.3;
      ctx.strokeStyle = '#b08a3e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * 33, wy + Math.sin(a) * 33);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(wx, wy, 8, 0, TAU);
    ctx.fillStyle = '#d9b45e';
    ctx.fill();

    rr(ctx, front.x + 60, front.y + 158, 80, 16, 2);
    ctx.fillStyle = '#8a6a2f';
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 18, 8, 0.6)';
    ctx.fillRect(front.x + 66, front.y + 163, 68, 1);
    ctx.fillRect(front.x + 66, front.y + 167, 52, 1);
    return;
  }

  const inner = { x: front.x + 12, y: front.y + 12, w: front.w - 24, h: front.h - 24 };
  ctx.fillStyle = '#050f14';
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);

  const back = ctx.createLinearGradient(inner.x, 0, inner.x + inner.w, 0);
  back.addColorStop(0, 'rgba(60, 84, 94, 0.35)');
  back.addColorStop(0.45, 'rgba(16, 28, 34, 0.2)');
  back.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
  ctx.fillStyle = back;
  ctx.fillRect(inner.x + 10, inner.y + 8, inner.w - 20, inner.h - 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(inner.x, inner.y, inner.w, 14);
  ctx.fillRect(inner.x, inner.y, 10, inner.h);
  ctx.fillRect(inner.x + inner.w - 10, inner.y, 10, inner.h);

  for (const sy of [inner.y + 84, inner.y + 150]) {
    const shelf = ctx.createLinearGradient(0, sy, 0, sy + 7);
    shelf.addColorStop(0, '#43565e');
    shelf.addColorStop(1, '#16262e');
    ctx.fillStyle = shelf;
    ctx.fillRect(inner.x + 8, sy, inner.w - 16, 7);
    ctx.fillStyle = 'rgba(255, 220, 160, 0.14)';
    ctx.fillRect(inner.x + 8, sy, inner.w - 16, 1.5);
  }

  const glow = ctx.createRadialGradient(inner.x + 18, inner.y + 70, 6, inner.x + 18, inner.y + 70, 150);
  glow.addColorStop(0, 'rgba(255, 190, 110, 0.24)');
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(inner.x, inner.y, inner.w, inner.h);

  const chartX = inner.x + 30;
  const chartY = inner.y + 126;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(chartX + 38, chartY + 26, 44, 5, 0, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(chartX - 2, chartY + 12, 7, 12, 0, 0, TAU);
  ctx.fillStyle = '#b8aa8e';
  ctx.fill();
  ctx.fillStyle = '#d9cbb0';
  ctx.fillRect(chartX - 2, chartY, 78, 24);
  ctx.beginPath();
  ctx.ellipse(chartX + 76, chartY + 12, 7, 12, 0, 0, TAU);
  ctx.fillStyle = '#cbbd9f';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 96, 66, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(chartX + 8, chartY + 7);
  ctx.lineTo(chartX + 68, chartY + 7);
  ctx.stroke();
  ctx.strokeStyle = '#a8342f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(chartX + 34, chartY);
  ctx.lineTo(chartX + 34, chartY + 24);
  ctx.stroke();

  poly(ctx, [
    [front.x, front.y],
    [front.x - 60, front.y + 24],
    [front.x - 60, front.y + 192],
    [front.x, front.y + front.h],
  ]);
  const door = ctx.createLinearGradient(front.x - 60, front.y, front.x, front.y + front.h);
  door.addColorStop(0, '#334c56');
  door.addColorStop(0.5, '#2a3f48');
  door.addColorStop(1, '#1b2b33');
  ctx.fillStyle = door;
  ctx.fill();
  ctx.strokeStyle = '#16262e';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = 'rgba(150, 185, 195, 0.22)';
  ctx.fillRect(front.x - 60, front.y + 26, 5, 164);

  const wx = front.x - 32;
  const wy = front.y + 112;
  ctx.beginPath();
  ctx.arc(wx, wy, 20, 0, TAU);
  ctx.fillStyle = '#16262e';
  ctx.fill();
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU + 0.3;
    ctx.strokeStyle = '#8a6a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(a) * 16, wy + Math.sin(a) * 16);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(wx, wy, 4.5, 0, TAU);
  ctx.fillStyle = '#d9b45e';
  ctx.fill();

  for (const [bx, by] of [
    [front.x - 44, front.y + 46],
    [front.x - 16, front.y + 58],
    [front.x - 44, front.y + 170],
    [front.x - 16, front.y + 178],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 2.6, 0, TAU);
    ctx.fillStyle = '#6d838c';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx + 0.6, by + 0.7, 1.6, 0, TAU);
    ctx.fillStyle = 'rgba(10, 20, 24, 0.6)';
    ctx.fill();
  }

  rr(ctx, front.x + 58, front.y + front.h - 26, 84, 14, 2);
  ctx.fillStyle = '#8a6a2f';
  ctx.fill();
  ctx.fillStyle = 'rgba(30, 18, 8, 0.55)';
  ctx.fillRect(front.x + 64, front.y + front.h - 21, 72, 1);
  ctx.fillRect(front.x + 64, front.y + front.h - 17, 54, 1);
}


function cellarBell(ctx, time, still) {
  const beam = ctx.createLinearGradient(0, 52, 0, 84);
  beam.addColorStop(0, '#3c2b1d');
  beam.addColorStop(0.4, '#2a1d13');
  beam.addColorStop(1, '#16100a');
  ctx.fillStyle = beam;
  ctx.fillRect(830, 52, 260, 32);
  ctx.fillStyle = 'rgba(255, 220, 170, 0.10)';
  ctx.fillRect(830, 52, 260, 2);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.lineWidth = 1;
  for (const gy of [62, 72]) {
    ctx.beginPath();
    ctx.moveTo(830, gy);
    ctx.lineTo(1090, gy);
    ctx.stroke();
  }

  for (const bx of [864, 1046]) {
    ctx.fillStyle = '#1a2a30';
    ctx.fillRect(bx, 50, 14, 36);
    ctx.fillStyle = 'rgba(150, 180, 185, 0.12)';
    ctx.fillRect(bx, 50, 2, 36);
  }

  ctx.strokeStyle = '#0a1419';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(960, 84);
  ctx.lineTo(960, 96);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(960, 90, 13, Math.PI, TAU);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(944, 96);
  ctx.bezierCurveTo(940, 108, 932, 118, 926, 132);
  ctx.bezierCurveTo(920, 142, 916, 150, 916, 154);
  ctx.bezierCurveTo(940, 166, 980, 166, 1004, 154);
  ctx.bezierCurveTo(1004, 150, 1000, 142, 994, 132);
  ctx.bezierCurveTo(988, 118, 980, 108, 976, 96);
  ctx.closePath();
  const bell = ctx.createLinearGradient(916, 0, 1004, 0);
  bell.addColorStop(0, '#e6c274');
  bell.addColorStop(0.35, '#c09a45');
  bell.addColorStop(0.75, '#7a5c28');
  bell.addColorStop(1, '#4a3414');
  ctx.fillStyle = bell;
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 18, 8, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#b08a3e';
  rr(ctx, 948, 88, 24, 10, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(960, 86, 5, 0, TAU);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(960, 154, 44, 10, 0, 0, TAU);
  ctx.fillStyle = '#3a2a12';
  ctx.fill();
  ctx.strokeStyle = '#e6c274';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(960, 152, 34, 6, 0, 0, TAU);
  ctx.fillStyle = 'rgba(10, 8, 4, 0.7)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(960, 158, 5, 0, TAU);
  ctx.fillStyle = '#6f5324';
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 236, 190, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(944, 100);
  ctx.bezierCurveTo(936, 116, 926, 132, 920, 150);
  ctx.stroke();

  const sway = still ? 0.02 : Math.sin(time / 1200) * 0.028;
  ctx.save();
  ctx.translate(960, 158);
  ctx.rotate(sway);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(6, 202);
  ctx.stroke();
  ctx.strokeStyle = '#c7b18a';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 202);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 70, 45, 0.5)';
  ctx.lineWidth = 1.2;
  for (let y = 8; y < 194; y += 7) {
    ctx.beginPath();
    ctx.moveTo(-3, y);
    ctx.lineTo(3, y + 4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(0, 142, 10, 15, 0, 0, TAU);
  ctx.strokeStyle = '#c7b18a';
  ctx.lineWidth = 4.5;
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = -0.5 + i * 0.2;
    ctx.strokeStyle = '#c7b18a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.lineTo(Math.sin(a) * 9, 200 + 12);
    ctx.stroke();
  }
  ctx.restore();
}


// ---------------------------------------------------------------- Mira

function paintMira(ctx, { x, floorY, lit, flip, time }) {
  ctx.save();
  ctx.translate(x, floorY);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(0.95, 0.95);

  softEllipse(ctx, 0, 0, 70, 13, 'rgba(0, 0, 0, 0.55)');

  ctx.fillStyle = '#17262b';
  rr(ctx, -17, -130, 15, 114, 4);
  ctx.fill();
  rr(ctx, 4, -130, 15, 114, 4);
  ctx.fill();
  ctx.fillStyle = '#1b1511';
  rr(ctx, -23, -26, 23, 14, 5);
  ctx.fill();
  rr(ctx, 2, -26, 23, 14, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 160, 0.10)';
  rr(ctx, -22, -25, 20, 3, 2);
  ctx.fill();
  rr(ctx, 3, -25, 20, 3, 2);
  ctx.fill();

  poly(ctx, [
    [-28, -244],
    [28, -240],
    [33, -206],
    [27, -150],
    [41, -26],
    [34, -12],
    [12, -10],
    [7, -120],
    [-7, -120],
    [-12, -10],
    [-34, -12],
    [-41, -26],
    [-27, -150],
    [-33, -206],
  ]);
  const coat = ctx.createLinearGradient(-40, -240, 40, -20);
  coat.addColorStop(0, '#2b6e75');
  coat.addColorStop(0.45, '#1f5560');
  coat.addColorStop(1, '#123a44');
  ctx.fillStyle = coat;
  ctx.fill();

  ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(5, -238);
  ctx.lineTo(2, -24);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  poly(ctx, [
    [28, -238],
    [33, -206],
    [27, -150],
    [41, -26],
    [34, -12],
    [19, -12],
    [25, -150],
  ]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 200, 130, 0.30)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-28, -240);
  ctx.lineTo(-33, -206);
  ctx.lineTo(-27, -150);
  ctx.lineTo(-41, -26);
  ctx.stroke();

  ctx.fillStyle = '#2b1c13';
  rr(ctx, -31, -162, 62, 13, 2);
  ctx.fill();
  ctx.fillStyle = '#c9a24a';
  rr(ctx, -8, -160, 16, 9, 1);
  ctx.fill();
  ctx.fillStyle = '#6f5324';
  ctx.fillRect(-2, -159, 4, 7);

  for (const by of [-214, -194, -176]) {
    ctx.beginPath();
    ctx.arc(8, by, 2.2, 0, TAU);
    ctx.fillStyle = '#d9b45e';
    ctx.fill();
  }

  ctx.fillStyle = '#2a6d74';
  poly(ctx, [
    [-28, -244],
    [-4, -236],
    [-16, -206],
  ]);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 230, 180, 0.10)';
  poly(ctx, [
    [28, -240],
    [6, -236],
    [14, -208],
  ]);
  ctx.fill();

  // arms
  ctx.strokeStyle = '#1f5560';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-24, -230);
  ctx.quadraticCurveTo(-38, -196, -43, -164);
  ctx.stroke();
  ctx.strokeStyle = '#123a44';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(24, -230);
  ctx.lineTo(21, -170);
  ctx.stroke();
  ctx.fillStyle = '#123a44';
  ctx.beginPath();
  ctx.ellipse(21, -166, 7, 9, 0.2, 0, TAU);
  ctx.fill();

  // scarf
  ctx.fillStyle = '#a8342f';
  poly(ctx, [
    [-24, -252],
    [24, -248],
    [20, -232],
    [-19, -236],
  ]);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, -237, 9, 7, -0.3, 0, TAU);
  ctx.fillStyle = '#b83e36';
  ctx.fill();
  ctx.fillStyle = '#8f2b28';
  const sway = Math.sin(time / 900) * 2;
  poly(ctx, [
    [-10, -233],
    [-2, -231],
    [-8 + sway, -186],
    [-16 + sway, -190],
  ]);
  ctx.fill();

  // neck and head
  ctx.fillStyle = '#c08a67';
  ctx.fillRect(-8, -268, 16, 24);

  // hair mass first, then the profile drawn over it, so the face always reads
  ctx.fillStyle = '#2a1a17';
  ctx.beginPath();
  ctx.ellipse(4, -282, 25, 29, 0.04, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(25, -259, 13, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-19, -302);
  ctx.bezierCurveTo(-23, -296, -26, -289, -26, -284);
  ctx.lineTo(-29, -277);
  ctx.lineTo(-24, -272);
  ctx.lineTo(-26, -268);
  ctx.lineTo(-22, -262);
  ctx.bezierCurveTo(-20, -256, -14, -252, -8, -250);
  ctx.bezierCurveTo(2, -249, 9, -254, 11, -262);
  ctx.bezierCurveTo(12, -280, 2, -298, -10, -302);
  ctx.closePath();
  ctx.fillStyle = '#e8b891';
  ctx.fill();

  ctx.strokeStyle = 'rgba(176, 122, 88, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-17, -260);
  ctx.quadraticCurveTo(-8, -252, 2, -252);
  ctx.stroke();
  ctx.fillStyle = 'rgba(150, 96, 66, 0.30)';
  ctx.beginPath();
  ctx.ellipse(-2, -248.5, 11, 3.5, 0, 0, TAU);
  ctx.fill();

  ctx.fillStyle = '#2a1a17';
  ctx.beginPath();
  ctx.moveTo(-19, -302);
  ctx.bezierCurveTo(-10, -308, 6, -309, 12, -302);
  ctx.bezierCurveTo(2, -302, -6, -298, -10, -292);
  ctx.bezierCurveTo(-14, -294, -17, -297, -19, -302);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(77, 45, 37, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(25, -259, 9, -1.5, 0.35);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(42, 26, 23, 0.7)';
  ctx.lineWidth = 1.2;
  for (const [sx, sy, ex, ey] of [
    [24, -274, 27, -264],
    [8, -250, 10, -244],
    [-16, -291, -19, -282],
  ]) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2 + 2, (sy + ey) / 2, ex, ey);
    ctx.stroke();
  }

  ctx.strokeStyle = '#2a1a17';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-22, -287);
  ctx.quadraticCurveTo(-17, -290, -12, -288);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-17, -281, 3.4, 2.3, 0, 0, TAU);
  ctx.fillStyle = '#1b2b30';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-18, -282, 0.8, 0, TAU);
  ctx.fillStyle = 'rgba(255, 240, 210, 0.8)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(176, 122, 88, 0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-20, -278);
  ctx.quadraticCurveTo(-16, -276.5, -13, -278);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(192, 138, 103, 0.95)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-29, -277);
  ctx.lineTo(-24, -272);
  ctx.lineTo(-26, -268);
  ctx.stroke();
  ctx.fillStyle = 'rgba(120, 70, 50, 0.5)';
  ctx.beginPath();
  ctx.arc(-24.5, -271, 0.9, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#8a4a44';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-25, -263);
  ctx.quadraticCurveTo(-22, -261.5, -19, -263);
  ctx.stroke();
  softEllipse(ctx, -17, -270, 7, 5, 'rgba(190, 90, 70, 0.08)');
  ctx.fillStyle = 'rgba(255, 226, 196, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-22, -284, 3.5, 6, -0.2, 0, TAU);
  ctx.fill();

  // the hand lamp, held low on the lamp side
  const lampX = -54;
  const lampTop = -146;
  if (lit) softEllipse(ctx, lampX, lampTop + 16, 78, 78, 'rgba(255, 190, 100, 0.17)');

  ctx.strokeStyle = '#8a6a2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lampX - 7, lampTop);
  ctx.quadraticCurveTo(lampX, lampTop - 10, lampX + 7, lampTop);
  ctx.stroke();
  poly(ctx, [
    [lampX - 8, lampTop],
    [lampX + 8, lampTop],
    [lampX + 6, lampTop + 5],
    [lampX - 6, lampTop + 5],
  ]);
  ctx.fillStyle = '#c9a24a';
  ctx.fill();
  rr(ctx, lampX - 5, lampTop + 5, 10, 15, 2);
  ctx.fillStyle = lit ? 'rgba(255, 205, 120, 0.95)' : '#142c33';
  ctx.fill();
  if (lit) {
    ctx.beginPath();
    ctx.ellipse(lampX, lampTop + 13, 2.4, 4.2, 0, 0, TAU);
    ctx.fillStyle = '#fff3cf';
    ctx.fill();
  }
  poly(ctx, [
    [lampX - 7, lampTop + 20],
    [lampX + 7, lampTop + 20],
    [lampX + 8, lampTop + 26],
    [lampX - 8, lampTop + 26],
  ]);
  ctx.fillStyle = '#6f5324';
  ctx.fill();

  ctx.fillStyle = '#e8b891';
  ctx.beginPath();
  ctx.ellipse(-46, -152, 5.5, 4, 0.3, 0, TAU);
  ctx.fill();

  if (lit) {
    const lampGlow = ctx.createRadialGradient(lampX, lampTop + 14, 2, lampX, lampTop + 14, 36);
    lampGlow.addColorStop(0, 'rgba(255, 225, 160, 0.5)');
    lampGlow.addColorStop(1, 'rgba(255, 190, 100, 0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath();
    ctx.arc(lampX, lampTop + 14, 36, 0, TAU);
    ctx.fill();
  }

  // the other hand rests in the coat pocket
  ctx.strokeStyle = 'rgba(6, 28, 34, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -156);
  ctx.lineTo(28, -154);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(140, 190, 210, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, -236);
  ctx.lineTo(34, -24);
  ctx.stroke();

  ctx.restore();
}

// ---------------------------------------------------------------- interface

function paintHotspots(ctx, world, time, still) {
  for (const spot of world.hotspots()) {
    const ring = spot.ring;
    const hover = world.state.hover === spot.id;
    const pulse = still ? 0.5 : 0.5 + 0.5 * Math.sin(time / 900 + spot.phase);
    const cx = ring.x + ring.w / 2;
    const cy = ring.y + ring.h / 2;

    rr(ctx, ring.x, ring.y, ring.w, ring.h, ring.r);
    ctx.setLineDash(hover ? [] : [7, 8]);
    ctx.lineDashOffset = still ? 0 : -time * 0.018;
    ctx.lineWidth = hover ? 2 : 1.5;
    ctx.strokeStyle = `rgba(255, 200, 103, ${hover ? 0.95 : 0.34 + 0.22 * pulse})`;
    ctx.stroke();
    ctx.setLineDash([]);

    const dot = hover ? 6 : 2.4 + 1.6 * pulse;
    ctx.beginPath();
    ctx.arc(cx, cy, dot, 0, TAU);
    ctx.fillStyle = hover ? '#ffd98a' : `rgba(255, 200, 103, ${0.6 + 0.3 * pulse})`;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, dot + 5, 0, TAU);
    ctx.strokeStyle = `rgba(255, 200, 103, ${0.16 + 0.12 * pulse})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (hover) {
      ctx.save();
      ctx.font = '500 12px "Segoe UI", system-ui, sans-serif';
      const labelW = ctx.measureText(spot.hint).width + 26;
      const px = clamp(cx - labelW / 2, 16, VIEW.width - 16 - labelW);
      let py = ring.y - 38;
      if (py < 12) py = ring.y + ring.h + 14;
      rr(ctx, px, py, labelW, 26, 13);
      ctx.fillStyle = 'rgba(7, 20, 27, 0.96)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 200, 103, 0.8)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffe7b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spot.hint, px + labelW / 2, py + 13.5);
      ctx.restore();
    }
  }
}

function panel(ctx, area) {
  rr(ctx, area.x, area.y, area.w, area.h, 10);
  ctx.fillStyle = 'rgba(7, 20, 27, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  rr(ctx, area.x + 3, area.y + 3, area.w - 6, area.h - 6, 8);
  ctx.strokeStyle = 'rgba(255, 235, 200, 0.05)';
  ctx.stroke();
  const sheen = ctx.createLinearGradient(0, area.y, 0, area.y + 30);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.035)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  rr(ctx, area.x + 2, area.y + 2, area.w - 4, 30, 8);
  ctx.fillStyle = sheen;
  ctx.fill();
}

function paintInterface(ctx, world, time, still) {
  const state = world.state;
  const d = UI.dialogue;
  panel(ctx, d);

  if (state.line) {
    smallCaps(ctx, state.line.speaker, d.x + 30, d.y + 26, 11, '#e8b25a', 2.2);
    ctx.fillStyle = 'rgba(201, 162, 74, 0.28)';
    ctx.fillRect(d.x + 30, d.y + 34, 46, 1);
    ctx.save();
    ctx.fillStyle = C.ui;
    ctx.font = '20px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    wrapText(ctx, state.line.text, d.x + 30, d.y + 64, d.w - 120, 25, 2);
    ctx.restore();

    const blink = still ? 0.75 : 0.45 + 0.4 * Math.sin(time / 600);
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#e8b25a';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.2px';
    ctx.fillText('CLICK TO GO ON', d.x + d.w - 22, d.y + d.h - 12);
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(d.x + d.w - 14, d.y + d.h - 30);
    ctx.lineTo(d.x + d.w - 8, d.y + d.h - 26);
    ctx.lineTo(d.x + d.w - 14, d.y + d.h - 22);
    ctx.strokeStyle = 'rgba(232, 178, 90, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    ctx.save();
    ctx.fillStyle = 'rgba(242, 236, 224, 0.5)';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.fillText('The office waits. Click what glows.', d.x + 30, d.y + 62);
    ctx.restore();
  }

  const p = UI.pockets;
  panel(ctx, p);
  smallCaps(ctx, 'Pockets', p.x + 20, p.y + 24, 11, '#e8b25a', 2.2);

  const width = UI.slots * UI.chip + (UI.slots - 1) * UI.chipGap;
  const left = p.x + (p.w - width) / 2;
  const top = p.y + 30;
  for (let slot = 0; slot < UI.slots; slot += 1) {
    const cx = left + slot * (UI.chip + UI.chipGap);
    const item = state.inventory[slot];
    if (!item) {
      rr(ctx, cx + 0.5, top + 0.5, UI.chip - 1, UI.chip - 1, 7);
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(201, 162, 74, 0.20)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      continue;
    }
    const selected = state.selected === item;
    const lift = selected ? 2 : 0;
    if (selected) {
      rr(ctx, cx - 2, top - lift - 2, UI.chip + 4, UI.chip + 4, 9);
      ctx.strokeStyle = 'rgba(255, 200, 103, 0.25)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    rr(ctx, cx, top - lift, UI.chip, UI.chip, 7);
    ctx.fillStyle = selected ? '#1d3c44' : '#0f242c';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffc867' : 'rgba(201, 162, 74, 0.5)';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();
    drawItemIcon(ctx, item, cx + UI.chip / 2, top + UI.chip / 2 - lift, 34);
    ctx.save();
    ctx.fillStyle = selected ? '#ffe7b8' : 'rgba(217, 203, 176, 0.82)';
    ctx.font = '10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ITEMS[item].name, cx + UI.chip / 2, top + UI.chip + 12);
    ctx.restore();
  }
}

function drawItemIcon(ctx, id, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 40, size / 40);
  ctx.translate(-20, -20);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (id === 'matches') {
    rr(ctx, 7, 18, 26, 15, 2);
    ctx.fillStyle = '#8a3a2f';
    ctx.fill();
    rr(ctx, 10, 21, 20, 9, 1);
    ctx.fillStyle = '#d9cbb0';
    ctx.fill();
    ctx.fillStyle = '#5a1f1a';
    ctx.fillRect(10, 31, 20, 2);
    ctx.strokeStyle = '#d9cbb0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 18);
    ctx.lineTo(30, 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(31, 6, 2, 0, TAU);
    ctx.fillStyle = '#c0392b';
    ctx.fill();
  } else if (id === 'key') {
    ctx.strokeStyle = '#d9b45e';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(13, 13, 6, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(17.5, 17.5);
    ctx.lineTo(31, 31);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.lineTo(31, 21);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.lineTo(34, 26);
    ctx.stroke();
  } else if (id === 'manifest') {
    poly(ctx, [
      [9, 7],
      [28, 7],
      [33, 13],
      [33, 33],
      [9, 33],
    ]);
    ctx.fillStyle = '#d9cbb0';
    ctx.fill();
    poly(ctx, [
      [28, 7],
      [28, 13],
      [33, 13],
    ]);
    ctx.fillStyle = '#b8aa8e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(18, 34, 44, 0.5)';
    ctx.lineWidth = 1;
    for (const ly of [18, 22, 26]) {
      ctx.beginPath();
      ctx.moveTo(14, ly);
      ctx.lineTo(28, ly);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(26, 30, 2.6, 0, TAU);
    ctx.fillStyle = '#a8342f';
    ctx.fill();
  } else if (id === 'chart') {
    rr(ctx, 7, 11, 26, 22, 2);
    ctx.fillStyle = '#cfc0a4';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7, 22, 3.5, 11, 0, 0, TAU);
    ctx.fillStyle = '#b8aa8e';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(33, 22, 3.5, 11, 0, 0, TAU);
    ctx.fillStyle = '#b8aa8e';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 80, 100, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(11, 18);
    ctx.quadraticCurveTo(16, 15, 21, 18);
    ctx.quadraticCurveTo(26, 21, 30, 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(11, 25);
    ctx.quadraticCurveTo(17, 22, 22, 25);
    ctx.quadraticCurveTo(27, 28, 30, 25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(15, 22, 2, 0, TAU);
    ctx.fillStyle = 'rgba(168, 52, 47, 0.7)';
    ctx.fill();
  }

  ctx.restore();
}

function paintPointer(ctx, world) {
  const state = world.state;
  const mouse = state.mouse;
  if (state.selected) {
    const hx = mouse.x + 26;
    const hy = mouse.y + 26;
    ctx.beginPath();
    ctx.arc(hx, hy, 19, 0, TAU);
    ctx.fillStyle = 'rgba(7, 20, 27, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#ffc867';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawItemIcon(ctx, state.selected, hx, hy, 26);
  }
  const hot = Boolean(state.hover);
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, hot ? 9 : 4, 0, TAU);
  ctx.strokeStyle = hot ? '#ffc867' : 'rgba(255, 240, 210, 0.8)';
  ctx.lineWidth = hot ? 2 : 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mouse.x, mouse.y, hot ? 2 : 1.2, 0, TAU);
  ctx.fillStyle = hot ? '#ffd98a' : '#fff0d2';
  ctx.fill();
}

function paintGrain(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.drawImage(grain(), 0, 0);
  ctx.restore();
}

function paintVignette(ctx) {
  const v = ctx.createRadialGradient(640, 320, 240, 640, 320, 830);
  v.addColorStop(0, 'rgba(4, 10, 14, 0)');
  v.addColorStop(1, 'rgba(4, 10, 14, 0.62)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const top = ctx.createLinearGradient(0, 0, 0, 90);
  top.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
  top.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, VIEW.width, 90);
}

function paintTitle(ctx, time, still) {
  ctx.fillStyle = 'rgba(5, 12, 17, 0.74)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const glow = ctx.createRadialGradient(640, 300, 30, 640, 300, 430);
  glow.addColorStop(0, 'rgba(255, 190, 100, 0.13)');
  glow.addColorStop(1, 'rgba(255, 190, 100, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  smallCaps(ctx, 'A point and click mystery', 640, 236, 13, '#e8b25a', 5.5, 'center');

  ctx.save();
  ctx.fillStyle = '#f2ece0';
  ctx.font = '64px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tidewater Ledger', 640, 312);
  ctx.restore();

  ctx.strokeStyle = 'rgba(201, 162, 74, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(560, 338);
  ctx.lineTo(720, 338);
  ctx.stroke();

  ctx.save();
  ctx.fillStyle = 'rgba(217, 203, 176, 0.88)';
  ctx.font = '20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Kestrel never rang the bell.', 640, 386);
  ctx.fillText('Light the lamp, read the ledger, and bring her in.', 640, 416);
  ctx.restore();

  const pulse = still ? 0.8 : 0.52 + 0.34 * Math.sin(time / 650);
  ctx.save();
  ctx.globalAlpha = pulse;
  smallCaps(ctx, 'Click to begin', 640, 522, 15, '#ffd98a', 3.4, 'center');
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(159, 176, 177, 0.6)';
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mouse, or keys 1–4 to take an item · Esc puts it down', 640, 652);
  ctx.restore();
}

function paintEnding(ctx, time, still) {
  ctx.fillStyle = 'rgba(4, 10, 14, 0.8)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const x = 260;
  const y = 210;
  const w = 760;
  const h = 300;

  rr(ctx, x + 8, y + 10, w, h, 16);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();
  rr(ctx, x, y, w, h, 16);
  const card = ctx.createLinearGradient(0, y, 0, y + h);
  card.addColorStop(0, '#0f2630');
  card.addColorStop(1, '#081820');
  ctx.fillStyle = card;
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 162, 74, 0.72)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 12);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 200, 103, 0.85)';
  ctx.fillRect(x + 60, y + 1, w - 120, 1.5);

  drawBellGlyph(ctx, 640, y + 54);

  smallCaps(ctx, LINES.endingTitle, 640, y + 112, 30, '#ffd98a', 4.5, 'center');

  ctx.save();
  ctx.fillStyle = 'rgba(242, 236, 224, 0.9)';
  ctx.font = '18px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  wrapText(ctx, LINES.endingLine, 640, y + 154, 560, 25, 2);
  ctx.restore();

  ctx.save();
  ctx.fillStyle = 'rgba(159, 176, 177, 0.75)';
  ctx.font = '14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(LINES.endingFooter, 640, y + 232);
  ctx.restore();

  const pulse = still ? 0.85 : 0.55 + 0.35 * Math.sin(time / 620);
  ctx.save();
  ctx.globalAlpha = pulse;
  smallCaps(ctx, 'Click to play again', 640, y + 270, 13, '#ffd98a', 2.8, 'center');
  ctx.restore();
}

function drawBellGlyph(ctx, cx, cy) {
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 40);
  halo.addColorStop(0, 'rgba(255, 200, 110, 0.22)');
  halo.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 40, 0, TAU);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx - 12, cy - 18);
  ctx.quadraticCurveTo(cx - 13, cy - 4, cx - 19, cy + 5);
  ctx.quadraticCurveTo(cx - 22, cy + 10, cx - 24, cy + 12);
  ctx.quadraticCurveTo(cx, cy + 20, cx + 24, cy + 12);
  ctx.quadraticCurveTo(cx + 22, cy + 10, cx + 19, cy + 5);
  ctx.quadraticCurveTo(cx + 13, cy - 4, cx + 12, cy - 18);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - 20, 0, cx + 20, 0);
  g.addColorStop(0, '#e2bd68');
  g.addColorStop(0.45, '#a8802f');
  g.addColorStop(1, '#5c4017');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 226, 160, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 10);
  ctx.quadraticCurveTo(cx, cy + 18, cx + 20, cy + 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy + 14, 3, 0, TAU);
  ctx.fillStyle = '#5c4017';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy - 20, 3, 0, TAU);
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 2;
  ctx.stroke();
}
