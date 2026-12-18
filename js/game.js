// Input, game flow and tuning panel. Rules live in physics.js, drawing in render.js.
(function () {
  'use strict';
  const { VIEW_H, STEP, DEFAULTS } = Sim;
  const view = createRenderer(document.getElementById('game'));

  const load = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

  const params = {};
  // Each climber has their own physics, plus whatever you changed for them in the tuning panel.
  const baseFor = (id) => Object.assign({}, DEFAULTS, CHARACTERS[id].params);
  const tuned = (id) => Object.assign(baseFor(id), load('spire.tune.' + id, {}));
  let who = load('spire.who', 'pip');
  if (!CHARACTERS[who]) who = 'pip';
  let best = load('spire.best', { score: 0, floor: 0, combo: 0 });
  let hitstop = 0; // brief freeze that sells the flight's take-off
  let game, mode = 'title', prev = { x: 0, y: 0, cam: 0 }, run = 0;

  function newGame() {
    Object.assign(params, tuned(who));
    game = Sim.createGame((Date.now() + run++) >>> 0, params);
    Sim.ensurePlatforms(game, VIEW_H);
    view.reset();
    snapshot();
  }
  function snapshot() { prev.x = game.player.x; prev.y = game.player.y; prev.cam = game.camY; }
  newGame();

  // ---- input ----
  const held = new Set(), tapped = new Set();
  const KEYS = {
    left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], jump: ['ArrowUp', 'KeyW'], berry: ['Space'], shoot: ['KeyX'],
    down: ['ArrowDown', 'KeyS'],
  };
  // A key tapped and released between two physics steps still counts once.
  const any = (codes) => codes.some((c) => held.has(c) || tapped.has(c));

  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    if (e.target.tagName === 'INPUT') e.target.blur();
    e.preventDefault();
    if (e.repeat) return;
    held.add(e.code); tapped.add(e.code);
    Chip.start();
    if (e.code === 'KeyM') Chip.toggleMusic();
    if (e.code === 'KeyT') document.getElementById('panel').classList.toggle('open');
    if (e.code === 'KeyF') fullscreen();
    if (mode === 'title') {
      const ids = Object.keys(CHARACTERS), at = ids.indexOf(who);
      if (KEYS.left.includes(e.code)) choose(ids[(at + ids.length - 1) % ids.length]);
      else if (KEYS.right.includes(e.code)) choose(ids[(at + 1) % ids.length]);
      else if (e.code === 'Enter' || e.code === 'Space') begin();
      else if (e.code === 'KeyB') { begin(); Sim.practiceBoss(game); snapshot(); handleEvents(); }
    }
    else if (e.code === 'KeyC' && (mode === 'dead' || mode === 'pause')) menu();
    else if (mode === 'dead' && (e.code === 'Enter' || e.code === 'KeyR')) begin();
    else if (mode === 'play' && (e.code === 'KeyP' || e.code === 'Escape')) pause(true);
    else if (mode === 'pause' && (e.code === 'KeyP' || e.code === 'Escape')) pause(false);
    else if (e.code === 'KeyR' && mode !== 'title') begin();
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => { held.clear(); if (mode === 'play') pause(true); });

  function choose(id) {
    who = id;
    save('spire.who', id);
    Chip.setSong(CHARACTERS[id].song);
    newGame();
    buildPanel();
  }
  function menu() { mode = 'title'; Chip.pause(false); Chip.setSong(CHARACTERS[who].song); newGame(); }
  addEventListener('pointerdown', (e) => {
    const id = mode === 'title' && e.target.id === 'game' && view.hit(e.clientX, e.clientY);
    if (!id) return;
    Chip.start();
    if (id === 'go' || id === who) begin(); else choose(id);
  });
  function begin() { newGame(); mode = 'play'; Chip.pause(false); Chip.setSong(CHARACTERS[who].song); Chip.restart(); }
  function pause(p) { mode = p ? 'pause' : 'play'; Chip.pause(p); }
  function fullscreen() {
    const app = window.webkit?.messageHandlers?.app; // the Mac app handles its own window
    if (app) app.postMessage('fullscreen');
    else if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  }

  // ---- tuning panel ----
  const SLIDERS = [
    ['runSpeed', 200, 700, 10], ['burstAccel', 500, 4000, 50], ['burstSpeed', 0, 400, 10], ['runAccel', 200, 2000, 20],
    ['turnAccel', 500, 4000, 50], ['friction', 200, 3000, 50], ['airAccel', 0, 2000, 25], ['airTurn', 0, 3500, 50],
    ['gravity', 700, 2600, 25], ['apexHang', 0.3, 1, 0.05], ['jumpSpeed', 440, 800, 5], ['speedBonus', 0, 2.5, 0.05],
    ['flowBoost', 0, 0.6, 0.02], ['doubleJump', 0, 900, 20], ['airJumps', 1, 99, 1], 
    ['jumpCut', 1, 4, 0.1], ['fastFall', 1, 4, 0.1], ['wallBounce', 0.3, 1.1, 0.05],
    ['coyote', 0, 0.2, 0.01], ['buffer', 0, 0.25, 0.01], ['ledge', 0, 12, 1],
  ];
  const rows = document.getElementById('sliders');
  function buildPanel() {
    rows.textContent = '';
    for (const [key, min, max, stepSize] of SLIDERS) {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: stepSize, value: params[key] });
      const out = document.createElement('b');
      out.textContent = params[key];
      input.oninput = () => { params[key] = +input.value; out.textContent = input.value; save('spire.tune.' + who, params); };
      input.onchange = () => input.blur();
      label.append(key, out, input);
      rows.append(label);
    }
  }
  Chip.setSong(CHARACTERS[who].song);
  buildPanel();
  document.getElementById('reset').onclick = (e) => {
    Object.assign(params, baseFor(who)); save('spire.tune.' + who, {}); buildPanel(); e.target.blur();
  };

  // ---- loop: fixed 120 Hz physics, rendering interpolates ----
  let last = performance.now(), acc = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    if (hitstop > 0) { hitstop -= dt; view.update(dt * 0.25); } else acc += dt;
    last = now;
    while (acc >= STEP && hitstop <= 0) {
      acc -= STEP;
      if (mode !== 'play') continue;
      snapshot();
      Sim.step(game, {
        left: any(KEYS.left), right: any(KEYS.right), jump: any(KEYS.jump),
        down: any(KEYS.down), berry: any(KEYS.berry), shoot: any(KEYS.shoot),
      });
      handleEvents();
      tapped.clear();
      view.update(STEP, game);
    }
    if (mode !== 'play' && mode !== 'pause') view.update(dt);
    const a = mode === 'play' ? acc / STEP : 1;
    const p = game.player;
    view.draw({
      game, mode, best, who,
      px: prev.x + (p.x - prev.x) * a,
      py: prev.y + (p.y - prev.y) * a,
      cam: prev.cam + (game.camY - prev.cam) * a,
    });
    requestAnimationFrame(frame);
  }

  function handleEvents() {
    for (const e of game.events) {
      view.event(e, game);
      if (e.type === 'jump') Chip.sfx('jump', e.power);
      else if (e.type === 'comboEnd') Chip.sfx('combo');
      else if (e.type === 'hurry') { Chip.sfx('hurry'); Chip.setLevel(e.level); }
      else if (e.type === 'coin') Chip.sfx(e.kind);
      else if (e.type === 'berry') Chip.sfx('berry', e.count);
      else Chip.sfx(e.type);
      if (e.type === 'blast') hitstop = 0.14;
      if (e.type === 'bossStart') Chip.setSong('boss');
      if (e.type === 'bossGone') Chip.setSong(CHARACTERS[who].song);
      if (e.type === 'die') {
        mode = 'dead';
        if (game.practice) continue;
        best = { score: Math.max(best.score, Sim.score(game)), floor: Math.max(best.floor, game.highest), combo: Math.max(best.combo, game.bestCombo) };
        save('spire.best', best);
      }
    }
    game.events.length = 0;
  }

  window.spire = { get game() { return game; } }; // developer peek

  requestAnimationFrame(frame);
})();
