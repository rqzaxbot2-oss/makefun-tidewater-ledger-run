// Tidewater Ledger — input, the frame loop, and the three staged capture poses.
import { VIEW, POSES } from './config.js';
import { createWorld } from './world.js';
import { paint } from './paint.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });
const world = createWorld();

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const pose = shotName && Object.hasOwn(POSES, shotName) ? POSES[shotName] : null;
const still = Boolean(pose);
let shotFrames = pose ? 2 : 0;
let view = { dpr: 1, scale: 1, ox: 0, oy: 0 };

if (pose) world.stage(pose);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(window.innerWidth * dpr));
  const height = Math.max(1, Math.round(window.innerHeight * dpr));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const scale = Math.min(width / VIEW.width, height / VIEW.height);
  view = {
    dpr,
    scale,
    ox: (width - VIEW.width * scale) / 2,
    oy: (height - VIEW.height * scale) / 2,
  };
}

function toLogical(clientX, clientY) {
  return {
    x: (clientX * view.dpr - view.ox) / view.scale,
    y: (clientY * view.dpr - view.oy) / view.scale,
  };
}

function handleClick(x, y) {
  const state = world.state;
  if (!state.started) {
    world.begin();
    return;
  }
  if (state.ended) {
    world.restart();
    return;
  }
  const chip = world.chipAt(x, y);
  if (chip) {
    world.selectItem(chip);
    return;
  }
  if (world.insidePockets(x, y)) return;
  if (world.insideDialogue(x, y)) {
    world.nextLine();
    return;
  }
  const spot = world.hotspotAt(x, y);
  if (spot) {
    world.interact(spot);
    return;
  }
  if (state.selected) {
    world.deselect();
    return;
  }
  world.nextLine();
}

canvas.addEventListener('mousemove', (event) => {
  const point = toLogical(event.clientX, event.clientY);
  world.pointer(point.x, point.y);
});

canvas.addEventListener('mouseleave', () => world.pointerOut());

canvas.addEventListener('mousedown', (event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  const point = toLogical(event.clientX, event.clientY);
  world.pointer(point.x, point.y);
  handleClick(point.x, point.y);
});

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

window.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const state = world.state;
  if (event.key === 'Escape') {
    world.deselect();
    return;
  }
  if (event.key >= '1' && event.key <= '4') {
    world.selectSlot(Number(event.key) - 1);
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    if (!state.started) world.begin();
    else if (state.ended) world.restart();
    else world.nextLine();
    return;
  }
  if ((event.key === 'r' || event.key === 'R') && state.ended) world.restart();
});

window.addEventListener('resize', resize);
resize();

// The capture and click-through tools read this handle; the game itself never needs it.
window.__ledger = world;

function frame(now) {
  paint(ctx, world, {
    w: canvas.width,
    h: canvas.height,
    time: still ? 1400 : now,
    still,
  });
  if (shotFrames > 0) {
    shotFrames -= 1;
    if (shotFrames === 0) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
