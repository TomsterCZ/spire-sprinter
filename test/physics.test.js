// Run: node --test
const test = require('node:test');
const assert = require('node:assert');
const Sim = require('../js/physics.js');
const { MELODY, BASS, WALTZ, HARP, JINGLE, OOM, LULL, PADS } = require('../js/music.js');
const CHARACTERS = require('../js/characters.js');

const idle = { left: false, right: false, jump: false };
const jump = { left: false, right: false, jump: true };
const berry = { left: false, right: false, jump: false, berry: true };
const right = { left: false, right: true, jump: false };

// An empty tower: only the ground, so arcs can be measured.
function openAir() {
  const g = Sim.createGame(1);
  Sim.ensurePlatforms(g, 6400);
  g.platforms.forEach((p) => { if (p.n) { p.x0 = p.x1 = -999; } });
  return g;
}
function apex(g, input) {
  let top = 0;
  for (let i = 0; i < 240; i++) { Sim.step(g, input); top = Math.max(top, g.player.y); }
  return top;
}

test('standing jump clears one floor but not two', () => {
  const g = openAir();
  let top = 0;
  for (let i = 0; i < 80; i++) { Sim.step(g, jump); top = Math.max(top, g.player.y); }
  assert.ok(top > Sim.FLOOR_GAP + 15 && top < Sim.FLOOR_GAP * 2, `apex ${top}`);
});

test('running jump goes at least four floors', () => {
  const g = openAir();
  g.player.vx = g.P.runSpeed;
  assert.ok(apex(g, { left: false, right: true, jump: true }) > Sim.FLOOR_GAP * 4);
});

test('releasing jump early gives a lower arc', () => {
  const a = openAir(), b = openAir();
  Sim.step(a, jump); Sim.step(b, jump);
  assert.ok(apex(b, idle) < apex(a, jump));
});

test('wall bounce keeps speed and reverses it', () => {
  const g = openAir();
  g.player.x = Sim.WIDTH - Sim.HALF_W - 1;
  g.player.vx = 400;
  g.player.grounded = false; g.player.y = 500;
  Sim.step(g, idle);
  assert.strictEqual(g.player.vx, -400);
  assert.ok(g.player.x <= Sim.WIDTH - Sim.HALF_W);
});

test('a jump pressed just before landing still fires', () => {
  const g = openAir();
  Object.assign(g.player, { y: 30, vy: -300, grounded: false });
  Sim.step(g, jump);
  let jumped = false;
  for (let i = 0; i < 20; i++) { Sim.step(g, idle); jumped ||= g.player.vy > 0; }
  assert.ok(jumped);
});

test('coyote time: can jump shortly after leaving a ledge, not later', () => {
  for (const [wait, ok] of [[5, true], [20, false]]) {
    const g = openAir();
    g.platforms[0].x1 = 200;
    g.player.x = 212; g.player.vx = 100;
    while (g.player.grounded) Sim.step(g, right);
    for (let i = 0; i < wait; i++) Sim.step(g, right);
    Sim.step(g, jump);
    // Too late for a ground jump, the press spends the double jump instead.
    assert.strictEqual(g.airJumps, g.P.airJumps - (ok ? 0 : 1), `wait ${wait}`);
  }
});

test('max fall speed never tunnels through a platform', () => {
  const g = Sim.createGame(3);
  Sim.ensurePlatforms(g, 2000);
  const pl = g.platforms[10];
  g.camY = pl.y - 300;
  Object.assign(g.player, { x: (pl.x0 + pl.x1) / 2, y: pl.y + 40, vy: -g.P.maxFall, grounded: false });
  for (let i = 0; i < 30; i++) Sim.step(g, idle);
  assert.strictEqual(g.player.floor, 10);
  assert.strictEqual(g.player.y, pl.y);
});

// Can a careful player always get up one floor at a time? Try standing
// jumps (no run-up) from spots along each floor, steering toward the next one.
for (const [id, hero] of [...Object.entries(CHARACTERS), ['trio', CHARACTERS.TRIO]]) test(`${id}: every floor is reachable from the one below (5 towers, 300 floors)`, () => {
  for (let seed = 1; seed <= 5; seed++) {
    let g = Sim.createGame(seed, { ...Sim.DEFAULTS, ...hero.params });
    for (let n = 1; n <= 300; n = g.player.floor + 1) {
      Sim.ensurePlatforms(g, (n + 12) * Sim.FLOOR_GAP);
      const next = climb(g, n);
      assert.ok(next, `seed ${seed}: stuck below floor ${n}`);
      g = next;
    }
  }
});

function clone(g) {
  return { ...g, player: { ...g.player }, events: [] };
}
function climb(start, n) {
  const from = start.platforms[n - 1], to = start.platforms[n];
  const target = (to.x0 + to.x1) / 2;
  for (let offset = 0; offset <= 1.001; offset += 0.1) {
    const spot = Math.max(9, Math.min(Sim.WIDTH - 9, from.x0 + offset * (from.x1 - from.x0)));
    const g = clone(start);
    g.camY = from.y - 100; g.scrollTime = 0;
    g.berries = 0; // this test is about ordinary jumps
    // stand still on the take-off spot
    Object.assign(g.player, { x: spot, y: from.y, vx: 0, vy: 0, grounded: true, floor: n - 1 });
    g.jumpWas = false;
    for (let i = 0; i < 400; i++) {
      const d = target - g.player.x;
      Sim.step(g, { left: d < -8, right: d > 8, jump: i < 45 });
      if (g.player.grounded && g.player.floor >= n && i > 2) {
        if (g.player.floor >= n) return g; // overshooting with flow is fine
        break;
      }
    }
  }
  return null;
}

test('the air jump works once per jump and returns on landing', () => {
  const g = openAir();
  Object.assign(g.player, { y: 300, vy: -100, grounded: false });
  Sim.step(g, jump);
  assert.ok(g.player.vy > 500);
  for (let j = 0; j < 20; j++) Sim.step(g, idle);
  const before = g.player.vy;
  Sim.step(g, jump);
  assert.ok(g.player.vy <= before);
  Object.assign(g.player, { y: 5, vy: -100 });
  g.camY = -60;
  for (let i = 0; i < 20 && !g.player.grounded; i++) Sim.step(g, idle);
  assert.strictEqual(g.airJumps, 1);
});

test('a long clean combo makes the same jump go higher', () => {
  const cold = openAir(), hot = openAir();
  hot.combo = Sim.FLOW_FLOORS; hot.comboTimer = 3;
  cold.player.vx = hot.player.vx = 300;
  Sim.step(cold, jump); Sim.step(hot, jump);
  assert.ok(hot.player.vy > cold.player.vy * 1.15);
});

test('an early press just above a platform is buffered, not spent as double jump', () => {
  const g = openAir();
  Object.assign(g.player, { y: 20, vy: -300, grounded: false });
  Sim.step(g, jump);
  assert.strictEqual(g.airJumps, g.P.airJumps);
});

test('single-floor climbs build the combo, and the jump grows with it', () => {
  const g = Sim.createGame(1);
  Sim.ensurePlatforms(g, 1000);
  for (let n = 1; n <= 5; n++) {
    const pl = g.platforms[n];
    Object.assign(g.player, { x: (pl.x0 + pl.x1) / 2, y: pl.y + 2, vx: 0, vy: -100, grounded: false });
    for (let i = 0; i < 10 && !g.player.grounded; i++) Sim.step(g, idle);
    assert.strictEqual(g.combo, n);
  }
  assert.ok(Sim.flow(g) > 0);
});

test('coins of each kind are collected once and add to the score', () => {
  const g = openAir();
  g.coins = ['bronze', 'silver', 'gold'].map((kind, i) => ({ x: 100 + i * 30, y: 16, kind, taken: false }));
  g.player.x = 70;
  for (let i = 0; i < 110; i++) Sim.step(g, right);
  for (let i = 0; i < 110; i++) Sim.step(g, { ...idle, left: true });
  assert.deepStrictEqual([g.bronze, g.silver, g.gold], [1, 1, 1]);
  assert.strictEqual(Sim.score(g), Sim.COIN.bronze + Sim.COIN.silver + Sim.COIN.gold);
});

test('all five gems turn up, rarer than coins, and count separately', () => {
  const g = Sim.createGame(11);
  Sim.ensurePlatforms(g, 1500 * Sim.FLOOR_GAP);
  const count = (kind) => g.coins.filter((c) => c.kind === kind).length;
  const gems = Sim.GEMS.map(([kind]) => count(kind));
  assert.ok(gems.every((n) => n > 0), `${gems}`);
  assert.ok(gems.reduce((a, b) => a + b) < count('bronze') / 3);

  const h = openAir();
  h.coins = Sim.GEMS.map(([kind]) => ({ x: 200, y: 16, kind, taken: false }));
  Sim.step(h, idle);
  assert.deepStrictEqual(Sim.GEMS.map(([kind]) => h[kind]), [1, 1, 1, 1, 1]);
  assert.strictEqual(Sim.score(h), 300 + 350 + 400 + 450 + 600);
});

test('two berries are not enough, three launch a flight', () => {
  for (const [berries, flies] of [[2, false], [3, true]]) {
    const g = openAir();
    g.berries = berries;
    Sim.step(g, berry);
    assert.strictEqual(!!g.boost, flies);
    assert.strictEqual(g.berries, flies ? 0 : 2);
  }
});

test('a berry flight goes 100 floors and ends safely, from ground or air', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = Sim.createGame(seed);
    Sim.ensurePlatforms(g, 2000);
    const pl = g.platforms[14];
    Object.assign(g.player, { x: (pl.x0 + pl.x1) / 2, y: pl.y + (seed % 2 ? 0 : 40), floor: 14, grounded: !!(seed % 2) });
    g.lastLanded = g.highest = 14;
    g.camY = pl.y - 200;
    g.berries = 3;
    Sim.step(g, berry);
    // berries lying in the flight path must not refill the pocket
    for (let i = 0; i < 1600; i++) Sim.step(g, idle);
    assert.ok(!g.dead, `seed ${seed}`);
    assert.ok(g.player.floor >= 114 && g.player.floor <= 116, `floor ${g.player.floor}`);
    assert.strictEqual(g.platforms[g.player.floor].x1 - g.platforms[g.player.floor].x0, Sim.WIDTH);
    assert.strictEqual(g.combo, 0);
  }
});

test('steering toward the trail picks up nearly all of it', () => {
  const g = Sim.createGame(8);
  g.berries = 3;
  Sim.step(g, berry);
  const trail = g.coins.filter((c) => c.y > 6 * Sim.FLOOR_GAP && c.y < 95 * Sim.FLOOR_GAP && c.kind !== 'berry');
  for (let i = 0; i < 1600 && g.boost; i++) {
    const next = trail.find((c) => !c.taken && c.y > g.player.y + 120);
    const d = next ? next.x - g.player.x : 0;
    Sim.step(g, { ...idle, left: d < -12, right: d > 12 });
  }
  const got = trail.filter((c) => c.taken).length / trail.length;
  assert.ok(got > 0.85, `${Math.round(got * 100)}%`);
});

test('a boss fight starts with five lives', () => {
  const g = Sim.createGame(1);
  Sim.practiceBoss(g);
  assert.strictEqual(g.boss.hearts, 5);
});

test('landing on the same floor drops the streak', () => {
  const g = openAir();
  g.combo = 12; g.comboJumps = 3; g.comboTimer = 3;
  Sim.step(g, jump);
  for (let i = 0; i < 100; i++) Sim.step(g, idle);
  assert.ok(g.player.grounded);
  assert.strictEqual(g.combo, 0);
});

test('the bounce off a chest does not drop the streak', () => {
  const g = openAir();
  g.coins = [];
  g.platforms[0].chest = { x: 200, open: false };
  g.combo = 8; g.comboJumps = 2; g.comboTimer = 3; g.lastLanded = 0;
  g.freeLanding = true; // arriving from a flight
  Object.assign(g.player, { x: 200, y: 40, vy: -100, grounded: false });
  for (let i = 0; i < 110; i++) Sim.step(g, idle);
  assert.ok(g.platforms[0].chest.open && g.player.grounded);
  assert.strictEqual(g.combo, 8);
});

test('the jump bonus keeps growing with the streak', () => {
  const g = openAir();
  const at = (combo) => { g.combo = combo; return Sim.jumpBoost(g); };
  assert.ok(Math.abs(at(30) - 0.22) < 0.001);
  assert.ok(at(120) > 0.4 && at(480) > 0.8 && at(2000) > at(480));
});

test('there is no limit to the berries you can carry', () => {
  const g = openAir();
  g.berries = 9;
  g.coins = [{ x: 200, y: 16, kind: 'berry', taken: false }];
  Sim.step(g, idle);
  assert.strictEqual(g.berries, 10);
});

test('jumping never spends the berries', () => {
  const g = openAir();
  g.berries = 3;
  Sim.step(g, jump);
  assert.strictEqual(g.boost, null);
  assert.strictEqual(g.berries, 3);
});

test('berries appear often enough to collect', () => {
  const g = Sim.createGame(5);
  Sim.ensurePlatforms(g, 200 * Sim.FLOOR_GAP);
  const berries = g.coins.filter((c) => c.kind === 'berry').length;
  assert.ok(berries >= 9 && berries <= 18, `${berries}`);
});

test('you can turn around in the air', () => {
  const g = openAir();
  Object.assign(g.player, { x: 200, y: 600, vy: 0, vx: 200, grounded: false });
  g.airJumps = 0;
  for (let i = 0; i < 30; i++) Sim.step(g, { ...idle, left: true });
  assert.ok(g.player.vx < -100, `${g.player.vx}`);
});

test('soundtrack bars are all the same length', () => {
  assert.strictEqual(MELODY.length, BASS.length);
  assert.strictEqual(BASS.length % 8, 0);
  assert.ok([...MELODY, ...BASS].every((n) => n === '-' || n === '.' || /^[A-G]#?\d$/.test(n)));
});

test('the heroes take turns every 1000 floors, then climb together', () => {
  assert.deepStrictEqual([0, 999, 1000, 2000, 3000, 9000].map(CHARACTERS.heroFor), ['pip', 'pip', 'lyra', 'nutmeg', 'trio', 'trio']);
});

test('each hero moves differently', () => {
  const hop = (id) => {
    const g = openAir();
    Object.assign(g.P, CHARACTERS[id].params);
    let top = 0, air = 0;
    for (let i = 0; i < 200; i++) { Sim.step(g, i < 60 ? jump : idle); top = Math.max(top, g.player.y); if (!g.player.grounded) air++; }
    assert.ok(top > Sim.FLOOR_GAP + 8, `${id} can climb (${top})`);
    return { top, air };
  };
  const [pip, lyra, nutmeg] = ['pip', 'lyra', 'nutmeg'].map(hop);
  assert.ok(lyra.top > pip.top && pip.top > nutmeg.top);
  assert.ok(lyra.air > pip.air && pip.air > nutmeg.air);
});

test('the other two tunes have whole bars', () => {
  assert.strictEqual(WALTZ.length, HARP.length * 6);
  assert.strictEqual(JINGLE.length, OOM.length * 8);
  assert.strictEqual(LULL.length, PADS.length * 2 * 8);
  assert.ok([...WALTZ, ...JINGLE].every((n) => n === '-' || n === '.' || /^[A-G]#?\d$/.test(n)));
});

test('the climb stops at floor 1000 for the boss, even from a berry flight', () => {
  const g = Sim.createGame(2);
  Sim.ensurePlatforms(g, 950 * Sim.FLOOR_GAP);
  Object.assign(g.player, { x: 200, y: 950 * Sim.FLOOR_GAP, floor: 950, grounded: true });
  g.highest = g.lastLanded = 950; g.camY = g.player.y - 100; g.berries = 3;
  Sim.step(g, berry);
  for (let i = 0; i < 1500 && !g.boss; i++) Sim.step(g, idle);
  assert.ok(g.boss);
  assert.strictEqual(g.boss.floorY, 1000 * Sim.FLOOR_GAP);
});

test('each world ends in its boss', () => {
  assert.strictEqual(CHARACTERS.CHAPTER, Sim.BOSS_EVERY);
});

test('boss: shooting wins, standing still loses', () => {
  const win = Sim.createGame(4);
  Sim.practiceBoss(win);
  for (let i = 0; i < 120 * 60 && win.boss; i++) {
    win.boss.safe = 1; // cannot be hurt: we are testing the shooting
    Sim.step(win, { ...idle, shoot: true });
  }
  assert.strictEqual(win.boss, null);
  assert.strictEqual(win.bonus, Sim.BOSS_BONUS);
  assert.ok(win.platforms[win.bossAt - Sim.BOSS_EVERY + 1].x1 > 0, 'arena gaps are filled again');

  const lose = Sim.createGame(4);
  Sim.practiceBoss(lose);
  for (let i = 0; i < 120 * 60 && !lose.dead; i++) Sim.step(lose, idle);
  assert.ok(lose.dead);
});

test('nothing is ever placed inside a ledge or a wall', () => {
  for (let seed = 1; seed <= 5; seed++) {
    const g = Sim.createGame(seed);
    Sim.ensurePlatforms(g, 1200 * Sim.FLOOR_GAP);
    for (const c of g.coins) {
      const above = c.y % Sim.FLOOR_GAP; // height over the floor line below
      assert.ok(above >= 10 && above + 10 <= Sim.FLOOR_GAP - 16, `seed ${seed}: ${c.kind} at ${above}`);
      assert.ok(c.x >= 30 && c.x <= Sim.WIDTH - 30);
    }
  }
});

test('coming close to a chest opens it, from the side or from above', () => {
  const make = () => { const g = openAir(); g.coins = []; g.platforms[0].chest = { x: 200, open: false }; return g; };
  const walk = make();
  walk.player.x = 150;
  for (let i = 0; i < 90; i++) Sim.step(walk, right);
  assert.ok(walk.platforms[0].chest.open);

  const drop = make();
  Object.assign(drop.player, { x: 200, y: 60, vy: -100, grounded: false });
  for (let i = 0; i < 40; i++) Sim.step(drop, idle);
  assert.ok(drop.platforms[0].chest.open);
  assert.ok(drop.coins.length >= 20);
  for (let i = 0; i < 240; i++) Sim.step(drop, idle);
  const left = drop.coins.filter((c) => !c.taken);
  assert.ok(left.every((c) => !c.loose && [11, 30].includes(c.y % Sim.FLOOR_GAP)), 'loot stops on ledges or in mid-air');
  assert.ok(new Set(left.map((c) => Math.floor(c.y / Sim.FLOOR_GAP))).size >= 5, 'spread over many floors');
  assert.ok(Math.max(...left.map((c) => c.y)) > 6 * Sim.FLOOR_GAP, 'flung high');
});

test('a locked chest needs a key, and opening it spends one', () => {
  for (const [keys, opens] of [[0, false], [2, true]]) {
    const g = openAir();
    g.coins = []; g.keys = keys;
    g.platforms[0].chest = { x: 200, open: false, locked: true };
    Object.assign(g.player, { x: 200, y: 60, vy: -100, grounded: false });
    for (let i = 0; i < 40; i++) Sim.step(g, idle);
    assert.strictEqual(!!g.platforms[0].chest.open, opens);
    assert.strictEqual(g.keys, opens ? 1 : 0);
  }
});

test('a key is already there, ahead of you, before its locked chest appears', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const g = Sim.createGame(seed);
    let keyFloor = 0;
    for (let n = 1; n <= 600; n++) {
      Sim.ensurePlatforms(g, n * Sim.FLOOR_GAP);
      const key = g.coins.find((c) => c.kind === 'key' && Math.floor(c.y / Sim.FLOOR_GAP) === n);
      if (key) keyFloor = n; // it arrives with its own floor, never added behind you
      if (g.platforms[n].chest?.locked) assert.ok(n - keyFloor >= 1 && n - keyFloor <= 9, `seed ${seed}, chest ${n}, key ${keyFloor}`);
    }
  }
});

test('every locked chest has a key waiting below it', () => {
  for (let seed = 1; seed <= 10; seed++) {
    const g = Sim.createGame(seed);
    Sim.ensurePlatforms(g, 1500 * Sim.FLOOR_GAP);
    const locked = g.platforms.filter((p) => p.chest?.locked);
    assert.ok(locked.length > 3);
    let from = 0;
    for (const p of locked) {
      assert.ok(g.coins.some((c) => c.kind === 'key' && c.y < p.y && c.y > Math.max(from, p.y - 20 * Sim.FLOOR_GAP)), `seed ${seed}, floor ${p.n}`);
      from = p.y;
    }
  }
});

test('three berries fly 100 floors, six fly 300', () => {
  for (const [berries, floors, left] of [[3, 100, 0], [5, 100, 2], [6, 300, 0]]) {
    const g = Sim.createGame(3);
    Sim.ensurePlatforms(g, 2000);
    g.berries = berries;
    Sim.step(g, berry);
    for (let i = 0; i < 2000; i++) Sim.step(g, idle);
    assert.strictEqual(g.player.floor, floors, `${berries} berries`);
    assert.ok(g.berries >= left, 'berries met on the way are kept');
  }
});

test('in a boss fight the berries strike the boss instead of carrying you away', () => {
  const g = Sim.createGame(6);
  Sim.practiceBoss(g);
  g.berries = 6;
  Sim.step(g, berry); // still arriving: nothing is spent
  assert.strictEqual(g.berries, 6);
  for (let i = 0; i < 240; i++) Sim.step(g, idle);
  const hp = g.boss.hp;
  Sim.step(g, berry);
  assert.ok(g.boss && !g.boost);
  assert.strictEqual(g.berries, 3);
  assert.strictEqual(g.boss.hp, hp, 'no damage until you reach him');
  let top = 0;
  while (g.boss.dive) { Sim.step(g, idle); top = Math.max(top, g.player.y); }
  assert.ok(top > g.boss.y - 45, 'you fly all the way up to him');
  assert.strictEqual(hp - g.boss.hp, Math.ceil(g.boss.max * 0.2));
});

test('after a strike you drop back to where it began, not onto a ledge up by the boss', () => {
  const g = Sim.createGame(6);
  Sim.practiceBoss(g);
  g.berries = 3;
  for (let i = 0; i < 240; i++) Sim.step(g, idle);
  const start = g.player.y;
  Sim.step(g, berry);
  while (g.boss.dive) Sim.step(g, idle);
  g.boss.hp = 999; g.boss.max = 999;
  for (let i = 0; i < 600 && !g.player.grounded; i++) { Sim.step(g, idle); g.boss.next = 99; g.boss.hazards = []; }
  assert.ok(g.player.grounded && g.player.y <= start + 1, `landed at ${g.player.y}, began at ${start}`);
});

test('five berry strikes finish a boss', () => {
  const g = Sim.createGame(6);
  Sim.practiceBoss(g);
  g.berries = 15;
  for (let i = 0; i < 240; i++) Sim.step(g, idle);
  for (let i = 0; i < 5; i++) { Sim.step(g, berry); for (let k = 0; k < 240; k++) { if (g.boss) g.boss.safe = 1; Sim.step(g, idle); } }
  assert.strictEqual(g.boss, null);
  assert.strictEqual(g.bonus, Sim.BOSS_BONUS);
});

test('berries can be collected during a flight', () => {
  const g = openAir();
  g.berries = 3; g.coins = [];
  Sim.step(g, berry);
  for (let i = 0; i < 1600 && g.boost; i++) {
    const next = g.coins.find((c) => !c.taken && c.kind === 'berry' && c.y > g.player.y);
    const d = next ? next.x - g.player.x : 0;
    Sim.step(g, { ...idle, left: d < -10, right: d > 10 });
  }
  assert.ok(g.berries >= 2, `${g.berries}`);
});

test('a berry you only just miss still comes to you', () => {
  const g = openAir();
  g.coins = [{ x: 255, y: 30, kind: 'berry', taken: false }];
  for (let i = 0; i < 60; i++) Sim.step(g, idle);
  assert.strictEqual(g.berries, 1);
});

test('a magnet brings in everything on the screen and is not kept', () => {
  const g = openAir();
  g.coins = [{ x: 200, y: 16, kind: 'magnet', taken: false }, { x: 40, y: 300, kind: 'gold', taken: false },
    { x: 360, y: 200, kind: 'berry', taken: false }, { x: 200, y: 4000, kind: 'silver', taken: false }];
  for (let i = 0; i < 240; i++) Sim.step(g, idle);
  assert.strictEqual(g.gold, 1);
  assert.strictEqual(g.berries, 1);
  assert.strictEqual(g.silver, 0, 'what is far off the screen stays');
});

test('a bat knocks you down off your ledge', () => {
  const g = Sim.createGame(3);
  Sim.ensurePlatforms(g, 6400);
  const floor = g.platforms[50];
  Object.assign(floor, { x0: 0, x1: Sim.WIDTH });
  Object.assign(g.player, { x: 200, y: floor.y, floor: 50 });
  g.highest = g.lastLanded = 50; g.camY = floor.y - 200; g.coins = []; g.batIn = 99;
  g.bats = [{ x: 200, y: floor.y + 16, base: floor.y + 16, vx: 100, t: 0, warn: 0 }];
  Sim.step(g, idle);
  assert.ok(g.events.some((e) => e.type === 'batHit'));
  for (let i = 0; i < 12; i++) Sim.step(g, idle);
  assert.ok(g.player.y < floor.y && !g.player.grounded);
});

test('a magnet in a berry flight pulls for just a glimpse', () => {
  const g = openAir();
  g.berries = 3;
  g.coins = [];
  Sim.step(g, berry);
  g.coins.push({ x: g.player.x, y: g.player.y + 20, kind: 'magnet', taken: false });
  Sim.step(g, idle);
  assert.ok(g.magnetOn);
  for (let i = 0; i < 240 && g.boost; i++) Sim.step(g, idle);   // two seconds on
  assert.strictEqual(g.magnetOn, false);
  const late = { x: 20, y: g.player.y + 2500, kind: 'gold', taken: false };
  g.coins.push(late);
  for (let i = 0; i < 1600 && g.boost; i++) Sim.step(g, idle);
  assert.ok(!late.taken, 'the pull is over, so far-off treasure stays');
});

test('every chest is locked, and its key lies on the way up', () => {
  for (const seed of [1, 2, 3]) {
    const g = Sim.createGame(seed);
    Sim.ensurePlatforms(g, 64 * 900);
    const chests = g.platforms.filter((p) => p.chest);
    assert.ok(chests.length > 10);
    assert.ok(chests.every((p) => p.chest.locked));
    assert.ok(g.coins.filter((c) => c.kind === 'key').length >= chests.length - 1);
  }
});

test('the flying cloud goes where you steer, hovers, and soon ends', () => {
  const g = openAir();
  g.coins = [{ x: g.player.x, y: 16, kind: 'cloud', taken: false }];
  Sim.step(g, idle);
  assert.ok(g.cloud > 0);
  for (let i = 0; i < 120; i++) Sim.step(g, jump);
  const high = g.player.y;
  assert.ok(high > 200, `${high}`);
  for (let i = 0; i < 60; i++) Sim.step(g, idle);
  const still = g.player.y;
  for (let i = 0; i < 60; i++) Sim.step(g, idle);
  assert.ok(Math.abs(g.player.y - still) < 1, 'hovers');
  for (let i = 0; i < Sim.CLOUD_TIME * 120; i++) Sim.step(g, idle);
  assert.strictEqual(g.cloud, 0);
});

test('every world has three animals of its own', () => {
  const worlds = [0, 1000, 2000].map((f) => Sim.animalsAt(f));
  assert.strictEqual(new Set(worlds.flat()).size, 9);
  worlds.forEach((w) => assert.strictEqual(w.length, 3));
  assert.ok(worlds.flat().every((k) => Sim.ANIMALS[k]));
});

test('each boss has its own moves, and every move plays out and clears away', () => {
  assert.deepStrictEqual([1000, 2000, 3000].map((f) => Sim.bossKind(f)), ['pip', 'lyra', 'nutmeg']);
  const own = Object.values(Sim.BOSS_MOVES).flat();
  assert.strictEqual(new Set(own).size, 6);
  for (const move of ['orbs', 'rocks', 'roller', ...own]) {
    const g = Sim.createGame(5);
    Sim.practiceBoss(g);
    for (let i = 0; i < 260; i++) Sim.step(g, idle);
    g.boss.hazards = []; g.boss.next = 999;
    Sim.attack(g, move);
    assert.ok(g.boss.hazards.length || g.boss.swoop, move);
    let hits = 0;
    for (let i = 0; i < 120 * 9; i++) { Sim.step(g, idle); hits += g.events.filter((e) => e.type === 'hurt').length; g.events.length = 0; g.boss.hearts = 5; }
    assert.strictEqual(g.boss.hazards.length, 0, move + ' leftovers');
    assert.ok(!g.boss.swoop && !g.boss.wind, move);
    assert.ok([g.player.x, g.player.y, g.boss.x, g.boss.y].every(Number.isFinite), move);
  }
});

test('animals are about during a berry flight, and you smash through them', () => {
  const g = openAir();
  g.berries = 3;
  Sim.step(g, berry);
  let seen = 0, hits = 0;
  const to = g.boost.to;
  for (let i = 0; i < 1600 && g.boost; i++) {
    Sim.step(g, idle);
    seen += g.events.filter((e) => e.type === 'bat').length;
    hits += g.events.filter((e) => e.type === 'batHit').length;
    g.events.length = 0;
  }
  assert.ok(seen >= 3, `${seen} seen`);
  assert.ok(!g.boost && Math.abs(g.player.y - to) < 5, 'still lands at the top');
  assert.strictEqual(g.bats.length, 0);
});

test('in a berry flight an animal in your way is smashed and the flight goes on', () => {
  const g = openAir();
  g.berries = 3;
  Sim.step(g, berry);
  g.batIn = 99; g.cloud = 0; g.dazed = 0;
  const p = g.player;
  g.bats = [{ x: p.x, y: p.y + 16, base: p.y + 16, vx: 0, t: 0, warn: 0 }];
  Sim.step(g, idle);
  assert.ok(g.events.some((e) => e.type === 'smash'));
  assert.ok(!g.events.some((e) => e.type === 'batHit'));
  assert.strictEqual(g.bats.length, 0);
  assert.ok(g.boost && g.dazed === 0);
});
