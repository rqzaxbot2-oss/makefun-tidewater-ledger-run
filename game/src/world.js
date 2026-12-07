// Tidewater Ledger — the state of the night and the one chain that ends it.
import { HOTSPOTS, LINES, START_ITEMS, UI, VIEW } from './config.js';

function blankState() {
  return {
    started: false,
    room: 'office',
    inventory: [...START_ITEMS],
    selected: null,
    lanternLit: false,
    ledgerRead: false,
    hatchOpen: false,
    safeOpen: false,
    chartTaken: false,
    rangBell: false,
    ended: false,
    hover: null,
    mouse: { x: -1, y: -1, inside: false },
    line: null,
    queue: [],
  };
}

function copyLine(key) {
  const line = LINES[key];
  if (!line) throw new Error(`Tidewater Ledger: no line named "${key}"`);
  return { speaker: line.speaker, text: line.text };
}

export function createWorld() {
  const state = blankState();

  const has = (id) => state.inventory.includes(id);

  const take = (id) => {
    if (!has(id)) state.inventory.push(id);
  };

  const drop = (id) => {
    state.inventory = state.inventory.filter((held) => held !== id);
    if (state.selected === id) state.selected = null;
  };

  const say = (key) => {
    state.line = copyLine(key);
    state.queue = [];
  };

  const queue = (key) => {
    state.queue.push(copyLine(key));
  };

  function hintFor(id) {
    switch (id) {
      case 'lantern':
        return state.lanternLit ? 'Lantern — burning' : 'Lantern — strike a match';
      case 'ledger':
        if (!state.lanternLit) return 'Ledger — too dark to read';
        return state.ledgerRead ? 'Ledger — read' : 'Ledger — read it';
      case 'hatch':
        return state.hatchOpen ? 'Hatch — go down' : 'Hatch — locked';
      case 'stairs':
        return 'Stairs — up to the office';
      case 'safe':
        return state.safeOpen ? 'Safe — open' : 'Safe — three dials';
      case 'rope':
        return state.rangBell ? 'Bell — rung' : 'Bell rope — pull';
      default:
        return id;
    }
  }

  function hotspots() {
    return HOTSPOTS[state.room].map((spot) => ({ ...spot, hint: hintFor(spot.id) }));
  }

  function hotspotAt(x, y) {
    for (const spot of HOTSPOTS[state.room]) {
      const r = spot.rect;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return spot.id;
    }
    return null;
  }

  function insidePanel(panel, x, y) {
    return x >= panel.x && x <= panel.x + panel.w && y >= panel.y && y <= panel.y + panel.h;
  }

  function chipAt(x, y) {
    const panel = UI.pockets;
    if (!insidePanel(panel, x, y)) return null;
    const width = UI.slots * UI.chip + (UI.slots - 1) * UI.chipGap;
    const left = panel.x + (panel.w - width) / 2;
    const top = panel.y + 30;
    for (let slot = 0; slot < UI.slots; slot += 1) {
      const cx = left + slot * (UI.chip + UI.chipGap);
      if (x >= cx && x <= cx + UI.chip && y >= top && y <= top + UI.chip) {
        return state.inventory[slot] ?? null;
      }
    }
    return null;
  }

  function selectItem(id) {
    if (!has(id) || state.ended || !state.started) return;
    state.selected = state.selected === id ? null : id;
  }

  function selectSlot(index) {
    const id = state.inventory[index];
    if (id) selectItem(id);
  }

  function deselect() {
    state.selected = null;
  }

  function nextLine() {
    state.line = state.queue.length > 0 ? state.queue.shift() : null;
  }

  function interact(id) {
    if (state.ended) return;
    switch (id) {
      case 'lantern':
        if (state.lanternLit) {
          say('lampAlready');
        } else if (state.selected === 'matches') {
          state.lanternLit = true;
          drop('matches');
          say('lamp');
          queue('lampNarr');
        } else if (has('matches')) {
          say('matchHint');
        } else {
          say('noMatch');
        }
        return;
      case 'ledger':
        if (!state.lanternLit) {
          say('dark');
        } else if (!state.ledgerRead) {
          state.ledgerRead = true;
          say('ledger');
          queue('ledgerHint');
        } else {
          say('ledgerAgain');
        }
        return;
      case 'hatch':
        if (!state.hatchOpen) {
          if (state.selected === 'key') {
            state.hatchOpen = true;
            state.selected = null;
            say('keyTurns');
          } else if (has('key')) {
            say('hatchLocked');
          } else {
            say('hatchBare');
          }
          return;
        }
        state.room = 'cellar';
        state.selected = null;
        say('cellarIntro');
        queue('cellarHint');
        return;
      case 'stairs':
        state.room = 'office';
        state.selected = null;
        say('stairs');
        return;
      case 'safe':
        if (!state.safeOpen) {
          if (state.ledgerRead) {
            state.safeOpen = true;
            take('manifest');
            say('safeOpen');
          } else {
            say('safeLocked');
          }
          return;
        }
        if (!state.chartTaken) {
          state.chartTaken = true;
          take('chart');
          say('chart');
        } else {
          say('safeEmpty');
        }
        return;
      case 'rope':
        if (!state.safeOpen) {
          say('ropeStiff');
          return;
        }
        state.rangBell = true;
        state.ended = true;
        state.selected = null;
        state.queue = [];
        say('ropePull');
        return;
      default:
        return;
    }
  }

  function begin() {
    if (state.started) return;
    state.started = true;
    say('intro');
  }

  function restart() {
    const mouse = state.mouse;
    Object.assign(state, blankState(), { started: true, mouse });
    say('intro');
  }

  function stage(pose) {
    Object.assign(state, blankState(), {
      started: pose.started !== false,
      room: pose.room ?? 'office',
      lanternLit: Boolean(pose.lanternLit),
      ledgerRead: Boolean(pose.ledgerRead),
      hatchOpen: Boolean(pose.hatchOpen),
      safeOpen: Boolean(pose.safeOpen),
      chartTaken: Boolean(pose.chartTaken),
      rangBell: Boolean(pose.rangBell),
      ended: Boolean(pose.ended),
      inventory: [...(pose.inventory ?? START_ITEMS)],
      line: pose.line ? copyLine(pose.line) : null,
    });
  }

  function pointer(x, y) {
    state.mouse.x = x;
    state.mouse.y = y;
    state.mouse.inside = x >= 0 && x <= VIEW.width && y >= 0 && y <= VIEW.height;
    state.hover = state.started && !state.ended ? hotspotAt(x, y) : null;
  }

  function pointerOut() {
    state.mouse.inside = false;
    state.hover = null;
  }

  return {
    state,
    has,
    hotspots,
    hotspotAt,
    chipAt,
    insidePockets: (x, y) => insidePanel(UI.pockets, x, y),
    insideDialogue: (x, y) => insidePanel(UI.dialogue, x, y),
    selectItem,
    selectSlot,
    deselect,
    nextLine,
    interact,
    begin,
    restart,
    stage,
    pointer,
    pointerOut,
  };
}
