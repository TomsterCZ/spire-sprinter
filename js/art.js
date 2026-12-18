// The worlds, the climbers and the bosses, all drawn in code.
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // Per hero: wall-spark colour, glow, place names every 50 floors and a wash for each.
  const WORLDS = {
    pip: {
      sky: ['#070a2c', '#2b1e63', '#7a3f86', '#f08a6a'], top: '#f0cd86', glow: '#ff9a3c', boss: 'THE NIGHT WARDEN',
      bands: ['THE MOONLIT KINGDOM', 'ABOVE THE PINES', 'THE AURORA ROAD', 'WHERE STARS SLEEP'], washes: [null, '#0f6a5a', '#3a1a8a', '#05102e'],
    },
    lyra: {
      sky: ['#5a7fd6', '#a99be8', '#f4b8d0', '#ffe2b0'], top: '#ff9ec4', glow: '#ffd6ef', boss: 'THE STORM CROW',
      bands: ['THE SKY GARDENS', 'THE RAINBOW REACH', 'THE ROSE CLOUDS', 'THE SINGING HEIGHTS'], washes: [null, '#4fb6e8', '#e86aa8', '#4a3aa8'],
    },
    nutmeg: {
      sky: ['#1d5f7a', '#4fa59a', '#f2c46a', '#ffdf9a'], top: '#b8e05a', glow: '#ffc04a', boss: 'THE OLD OWL',
      bands: ['THE AMBER WOODS', 'THE HIGH BRANCHES', 'THE GOLDEN CANOPY', 'THE FIREFLY CROWN'], washes: [null, '#3a7a2a', '#d0701a', '#10303a'],
    },
  };

  function createArt(g, { sprite, light }) {
    let layers = null, layerKey = '', trail = null;
    const platforms = new Map();

    const disc = (x, y, r, c, ctx = g) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
    const oval = (x, y, rx, ry, c, a = 0, ctx = g) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); ctx.fill(); };
    const poly = (c, pts, ctx = g) => { ctx.fillStyle = c; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); };
    const line = (c, w, pts, ctx = g) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };

    // ---------------- scenery layers (painted once per window size) ----------------
    function ridge(x, w, base, height, rough, seed, color, snow) {
      const pts = [[0, 900]];
      for (let px = -40; px <= w + 40; px += 40) {
        pts.push([px, base - height * (0.35 + 0.65 * Math.abs(Math.sin(px * 0.011 + seed) * 0.7 + hash(px, seed) * rough))]);
      }
      pts.push([w + 40, 900]);
      poly(color, pts, x);
      if (!snow) return;
      for (let i = 2; i < pts.length - 2; i++) {
        const [px, py] = pts[i];
        if (py < pts[i - 1][1] && py < pts[i + 1][1]) {
          const l = 0.45, a = pts[i - 1], b = pts[i + 1];
          poly(snow, [[px, py], [px + (b[0] - px) * l, py + (b[1] - py) * l], [px + 6, py + 16], [px - 5, py + 11], [px + (a[0] - px) * l, py + (a[1] - py) * l]], x);
        }
      }
    }
    function pine(x, px, py, h, c) {
      for (let i = 0; i < 3; i++) poly(c, [[px, py - h + i * h * 0.22], [px - h * (0.16 + i * 0.07), py - h * 0.45 + i * h * 0.2], [px + h * (0.16 + i * 0.07), py - h * 0.45 + i * h * 0.2]], x);
      x.fillStyle = c; x.fillRect(px - 1.5, py - h * 0.2, 3, h * 0.2);
    }
    function tower(x, px, base, w, h, body, roof, lit) {
      x.fillStyle = body; x.fillRect(px - w / 2, base - h, w, h);
      poly(roof, [[px - w * 0.72, base - h], [px, base - h - w * 1.7], [px + w * 0.72, base - h]], x);
      line(roof, 1.5, [[px, base - h - w * 1.7], [px, base - h - w * 2.3]], x);
      poly('#e8546a', [[px, base - h - w * 2.3], [px + 11, base - h - w * 2.1], [px, base - h - w * 1.95]], x);
      for (let y = base - h + 8; y < base - 8; y += 17) if (hash(y, px) > 0.35) { x.fillStyle = lit; x.fillRect(px - 2, y, 4, 7); }
    }
    function mushroom(x, px, base, s, cap) {
      poly('#e9d7b4', [[px - s * 0.16, base], [px - s * 0.1, base - s], [px + s * 0.1, base - s], [px + s * 0.2, base]], x);
      x.fillStyle = cap; x.beginPath(); x.ellipse(px, base - s, s * 0.62, s * 0.46, 0, Math.PI, 0); x.fill();
      oval(px, base - s, s * 0.62, s * 0.1, '#f6e3bd', 0, x);
      for (let i = 0; i < 6; i++) oval(px - s * 0.4 + hash(i, px) * s * 0.8, base - s - s * 0.08 - hash(px, i) * s * 0.26, s * 0.06, s * 0.045, '#fff5de', 0, x);
    }

    const PAINT = {
      pip: [
        (x, w) => { ridge(x, w, 520, 230, 0.6, 2, '#3a2a6e', '#b9b4ee'); ridge(x, w, 580, 150, 0.5, 7, '#2c2058'); },
        (x, w) => {
          const c = w / 2 + 70;
          poly('#1b1440', [[c - 190, 900], [c - 95, 500], [c - 40, 470], [c + 60, 468], [c + 130, 520], [c + 240, 900]], x);
          x.fillStyle = '#241b4e'; x.fillRect(c - 62, 418, 120, 60);
          for (let i = -62; i < 58; i += 15) x.fillRect(c + i, 410, 8, 10);
          tower(x, c - 62, 480, 26, 112, '#2b205a', '#5a3d8c', '#ffd98a');
          tower(x, c - 16, 450, 30, 140, '#322668', '#6c48a4', '#ffd98a');
          tower(x, c + 30, 470, 20, 96, '#2b205a', '#5a3d8c', '#ffd98a');
          tower(x, c + 68, 500, 28, 92, '#241b4e', '#4b3278', '#ffd98a');
          ridge(x, w, 660, 90, 0.4, 4, '#140f33');
        },
        (x, w) => { for (let px = -10; px < w + 20; px += 17) pine(x, px + hash(px) * 8, 660 + Math.sin(px * 0.02) * 18, 46 + hash(px, 3) * 62, '#0b0920'); x.fillStyle = '#0b0920'; x.fillRect(0, 650, w, 250); },
      ],
      lyra: [
        (x, w) => {
          ridge(x, w, 560, 170, 0.45, 3, '#a58fd4', '#fdeefa');
          for (let i = 0; i < 7; i++) tower(x, w / 2 - 190 + i * 24 + hash(i) * 9, 520, 13, 42 + Math.sin(i * 0.5) * 55, '#f6ecfb', '#c48ad8', '#ffd98a');
        },
        (x, w) => {
          ridge(x, w, 640, 110, 0.35, 9, '#7aa9a4');
          for (let px = 0; px < w; px += 46) { // blossom trees
            const y = 600 + Math.sin(px * 0.017) * 26 + hash(px) * 30;
            line('#7a4a5a', 4, [[px, y + 40], [px + 3, y]], x);
            for (let i = 0; i < 9; i++) disc(px + (hash(px, i) - 0.5) * 38, y - 6 + (hash(i, px) - 0.5) * 30, 9, ['#f7a8cc', '#ffc6de', '#e98bbd'][i % 3], x);
          }
        },
        (x, w) => {
          ridge(x, w, 700, 70, 0.3, 1, '#4f8a6c');
          for (let i = 0; i < w / 3; i++) disc(hash(i, 1) * w, 655 + hash(i, 2) * 90, 1.6, ['#fff', '#ffd1ea', '#ffe27a'][i % 3], x);
        },
      ],
      nutmeg: [
        (x, w) => { ridge(x, w, 520, 150, 0.4, 5, '#5f9a7e'); ridge(x, w, 580, 110, 0.4, 8, '#4a7d5e'); },
        (x, w) => {
          for (let px = -30; px < w + 40; px += 52) { // autumn canopy
            const y = 560 + hash(px) * 60;
            for (let i = 0; i < 8; i++) disc(px + (hash(px, i) - 0.5) * 70, y + (hash(i, px) - 0.5) * 50, 24, ['#d9772a', '#e9a23a', '#b9502a', '#c9902a'][(i + (px / 52 | 0)) & 3], x);
          }
          x.fillStyle = '#9a4a24'; x.fillRect(0, 610, w, 290);
          mushroom(x, w / 2 - 168, 690, 130, '#d8463a'); mushroom(x, w / 2 + 185, 700, 100, '#e8762a'); mushroom(x, w / 2 + 128, 712, 56, '#d8463a');
        },
        (x, w) => {
          ridge(x, w, 710, 60, 0.4, 6, '#2f4a24');
          for (let px = 0; px < w; px += 9) line(hash(px) > 0.5 ? '#4f7a2e' : '#3a5f26', 2.5, [[px, 690], [px + (hash(px, 2) - 0.5) * 12, 660 + hash(px, 1) * 22]], x);
          for (let i = 0; i < 9; i++) mushroom(x, hash(i, 8) * w, 700, 14 + hash(i, 9) * 16, i % 2 ? '#d8463a' : '#e9a23a');
        },
      ],
    };

    function buildLayers(id, full) {
      const key = id + ':' + Math.round(full);
      if (key === layerKey) return layers;
      layerKey = key;
      return (layers = PAINT[id].map((paint) => sprite(full, 900, (x) => paint(x, full))));
    }

    function cloud(x, y, s, color, alpha) {
      g.globalAlpha = alpha;
      for (const [dx, dy, r] of [[-34, 4, 16], [-14, -6, 23], [12, -3, 20], [33, 6, 14], [0, 7, 24]]) oval(x + dx * s, y + dy * s, r * s, r * s * 0.7, color);
      g.globalAlpha = 1;
    }

    function island(x, y, s, clock) {
      poly('#7b5a86', [[x - 34 * s, y], [x + 34 * s, y], [x + 14 * s, y + 26 * s], [x + 2 * s, y + 40 * s], [x - 16 * s, y + 22 * s]]);
      oval(x, y, 36 * s, 8 * s, '#8fd08a');
      line('#dff6ff', 3 * s, [[x + 20 * s, y + 3 * s], [x + 23 * s, y + 70 * s]]);
      for (let i = 0; i < 3; i++) disc(x + 23 * s, y + (20 + ((clock * 50 + i * 24) % 66)) * s, 2 * s, '#fff');
      line('#7a4a5a', 3 * s, [[x - 8 * s, y], [x - 6 * s, y - 20 * s]]);
      for (let i = 0; i < 6; i++) disc(x - 6 * s + (hash(i, 3) - 0.5) * 24 * s, y - 24 * s + (hash(3, i) - 0.5) * 16 * s, 7 * s, i % 2 ? '#ffc6de' : '#f7a8cc');
    }

    function background(id, { left, full, H, cam, clock, floor }) {
      const world = WORLDS[id];
      const sky = g.createLinearGradient(0, 0, 0, H);
      world.sky.forEach((c, i) => sky.addColorStop(i / (world.sky.length - 1), c));
      g.fillStyle = sky; g.fillRect(left, 0, full, H);
      const center = left + full / 2;
      if (id === 'pip') {
        for (let i = 0; i < 130; i++) {
          g.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(clock * (0.5 + hash(i)) + i));
          g.fillStyle = '#fff'; g.fillRect(left + hash(i, 1) * full, (hash(i, 2) * 520 + cam * 0.03) % 520, 1.6, 1.6);
        }
        g.globalAlpha = 1;
        g.save(); g.globalCompositeOperation = 'lighter'; // aurora
        for (let band = 0; band < 3; band++) {
          for (let x = left; x < left + full; x += 9) {
            const y = 120 + band * 55 + Math.sin(x * 0.012 + clock * 0.35 + band * 2) * 34 + Math.sin(x * 0.031 - clock * 0.2) * 12;
            g.globalAlpha = 0.05 + 0.04 * Math.sin(x * 0.02 + clock + band);
            g.fillStyle = ['#35ffc0', '#3fb8ff', '#b060ff'][band]; g.fillRect(x, y - 45, 7, 60);
          }
        }
        g.restore();
        const mx = center - 118, my = 128 + Math.min(cam * 0.008, 90);
        light(mx, my, 130, '#fff0c4', 0.7); disc(mx, my, 40, '#fdf0cc');
        disc(mx - 12, my - 8, 9, '#e6d3a4'); disc(mx + 13, my + 11, 7, '#e6d3a4'); disc(mx + 6, my - 17, 4, '#e6d3a4');
      } else if (id === 'lyra') {
        const sx = center + 120;
        light(sx, 190, 190, '#fff3c0', 0.85); disc(sx, 190, 34, '#fffbe6');
        g.lineWidth = 7;
        ['#ff7a9a', '#ffb05a', '#ffe66a', '#8ae88a', '#6ac8ff', '#b48aff'].forEach((c, i) => {
          g.globalAlpha = 0.34; g.strokeStyle = c; g.beginPath(); g.arc(center - 40, 520, 320 - i * 7, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
        });
        g.globalAlpha = 1;
      } else {
        light(center + 90, 130, 240, '#fff0b0', 0.75);
        g.save(); g.globalCompositeOperation = 'lighter'; // sunbeams
        for (let i = 0; i < 7; i++) {
          g.globalAlpha = 0.05 + 0.03 * Math.sin(clock * 0.7 + i);
          const x = center + 90 + (i - 3) * 26;
          poly('#ffe6a0', [[x, 60], [x + 18, 60], [x + (i - 3) * 90 + 60, H], [x + (i - 3) * 90 - 10, H]]);
        }
        g.restore();
      }
      const cloudColor = id === 'pip' ? '#8a6ab8' : id === 'lyra' ? '#fff4fb' : '#fff0d0';
      for (let i = 0; i < 9; i++) {
        const x = left + ((hash(i, 4) * (full + 200) + clock * (4 + hash(i) * 9)) % (full + 200)) - 100;
        cloud(x, (hash(i, 5) * 700 + cam * (0.08 + hash(i, 6) * 0.08)) % 760 - 60, 0.6 + hash(i, 7), cloudColor, id === 'pip' ? 0.2 : 0.55);
      }
      // floating wonders that keep coming for as long as you climb
      const far = cam * 0.16, gap = 250;
      for (let i = Math.floor((far - 100) / gap); i * gap < far + H + 140; i++) {
        const x = center + (hash(i, 11) - 0.5) * 430, y = H - (i * gap - far) - 80 + Math.sin(clock * 0.8 + i) * 5;
        if (id === 'lyra') island(x, y, 0.7 + hash(i, 12) * 0.7, clock);
        else if (cam > 500) {
          if (id === 'pip') { // drifting sky lanterns
            for (let n = 0; n < 4; n++) { const lx = x + n * 26 - 40, ly = y + hash(i, n) * 60; light(lx, ly, 16, '#ff9a3c', 0.8); oval(lx, ly, 4, 6, '#ffd08a'); }
          } else {
            line('#6a4428', 7, [[x - 70, y + 14], [x, y], [x + 70, y + 6]]);
            for (let n = 0; n < 12; n++) oval(x + (hash(i, n) - 0.5) * 140, y + (hash(n, i) - 0.5) * 34, 9, 5, ['#d9772a', '#e9a23a', '#7a9a3a'][n % 3], hash(n) * 3);
          }
        }
      }
      const drop = 1 - Math.exp(-cam / 2600);
      buildLayers(id, full).forEach((img, i) => g.drawImage(img, left, drop * [90, 150, 240][i], full, 900));
      // drifting motes: fireflies, petals or leaves
      for (let i = 0; i < 34; i++) {
        const t = clock * (0.3 + hash(i, 21)), x = left + ((hash(i, 22) * full + Math.sin(t + i) * 30) % full);
        if (id === 'pip') light(x, 380 + hash(i, 23) * 260 + Math.cos(t * 1.3) * 18, 6, '#ffe27a', 0.5 + 0.5 * Math.sin(t * 4 + i));
        else oval(x, (hash(i, 23) * 700 + t * 40) % 700 - 30, 4, 2.4, id === 'lyra' ? '#ffc2dd' : ['#e9a23a', '#d8562a', '#c9c03a'][i % 3], t * 2 + i);
      }
      const wash = world.washes[Math.floor(floor / 50) % 4];
      if (wash) { g.globalAlpha = 0.28; g.fillStyle = wash; g.fillRect(left, 0, full, H); g.globalAlpha = 1; }
    }

    // ---------------- the two walls you bounce off ----------------
    function walls(id, { cam, H, vt, vb, clock, W, WALL }) {
      for (const side of [0, 1]) {
        const x = side ? W - WALL : 0, inner = side ? x : x + WALL, dir = side ? -1 : 1;
        const each = (gap, shift, fn) => {
          for (let i = Math.floor((cam + H - vb - shift) / gap) - 1; i * gap + shift < cam + H - vt + gap; i++) fn(i, H - (i * gap + shift - cam));
        };
        if (id === 'pip') {
          g.fillStyle = '#140f22'; g.fillRect(x, vt, WALL, vb - vt);
          each(46, 0, (i, y) => {
            g.fillStyle = hash(i, side) > 0.5 ? '#6a5a90' : '#56467a';
            g.beginPath(); g.roundRect(x - 3, y - 44, WALL + 6, 42, 5); g.fill();
            g.fillStyle = '#ffffff22'; g.fillRect(x + 4, y - 42, WALL - 8, 2);
            g.fillStyle = '#00000055'; g.fillRect(x, y - 8, WALL, 5);
          });
          each(230, side ? 210 : 100, (i, y) => {
            if (i < 0) return;
            const tx = inner + dir * 5, flick = Math.sin(clock * 17 + i * 3 + side) * 2;
            light(tx, y - 10, 80 + flick * 3, '#ff9a3c', 0.55);
            g.fillStyle = '#3a2618'; g.fillRect(tx - 3, y - 2, 6, 16);
            oval(tx + flick * 0.4, y - 9, 5, 9, '#ff9a3c'); oval(tx + flick * 0.3, y - 6, 2.6, 5, '#fff1b0');
          });
        } else if (id === 'lyra') {
          const marble = g.createLinearGradient(x, 0, x + WALL, 0);
          marble.addColorStop(0, side ? '#fffaff' : '#c9b2e0'); marble.addColorStop(0.5, '#f4e9fb'); marble.addColorStop(1, side ? '#c9b2e0' : '#fffaff');
          g.fillStyle = marble; g.fillRect(x, vt, WALL, vb - vt);
          for (const f of [11, 20, 29]) { g.fillStyle = '#b99fd633'; g.fillRect(x + f, vt, 2.5, vb - vt); }
          each(150, side * 70, (i, y) => { g.fillStyle = '#f0cf8a'; g.fillRect(x - 2, y - 9, WALL + 4, 6); g.fillStyle = '#fff1c4'; g.fillRect(x - 2, y - 9, WALL + 4, 2); });
          each(22, 0, (i, y) => {
            const vx = inner - dir * (9 + Math.sin(i * 0.9 + side) * 8);
            line('#4f9a5e', 2.5, [[vx, y], [inner - dir * (9 + Math.sin((i + 1) * 0.9 + side) * 8), y - 22]]);
            oval(vx + 5, y - 6, 6, 3, '#6fbf72', 0.6); oval(vx - 5, y - 15, 6, 3, '#58a864', -0.6);
            if (hash(i, side + 4) > 0.78) { for (let p = 0; p < 5; p++) disc(vx + Math.cos(p * TAU / 5) * 4, y - 10 + Math.sin(p * TAU / 5) * 4, 3, '#ff9ec4'); disc(vx, y - 10, 2.5, '#ffe27a'); }
          });
        } else {
          g.fillStyle = '#5a3820'; g.fillRect(x, vt, WALL, vb - vt);
          each(34, side * 11, (i, y) => {
            for (let n = 0; n < 3; n++) {
              const bx = x + 6 + n * 13 + Math.sin(i + n) * 3;
              line(n === 1 ? '#74492a' : '#412714', 3, [[bx, y], [bx + Math.sin(i * 2 + n) * 4, y - 27]]);
            }
            if (hash(i, side) > 0.8) { oval(inner - dir * 12, y - 12, 8, 10, '#3a2210'); oval(inner - dir * 12, y - 12, 4, 6, '#1d1008'); }
          });
          each(96, side * 48, (i, y) => {
            for (let n = 0; n < 7; n++) oval(inner + dir * (hash(i, n) * 9 - 6), y + (hash(n, i) - 0.5) * 34, 10, 5.5, ['#d9772a', '#e9a23a', '#8aa83a'][(n + i + 9) % 3], hash(n, i) * 3 + Math.sin(clock + i) * 0.15);
          });
        }
        g.fillStyle = '#0004'; g.fillRect(side ? x - 5 : inner, vt, 5, vb - vt);
      }
    }

    // ---------------- ledges ----------------
    function platform(id, pl) {
      const w = pl.x1 - pl.x0, key = [id, pl.n, pl.x0, w].join(':');
      if (platforms.has(key)) return platforms.get(key);
      if (platforms.size > 140) platforms.delete(platforms.keys().next().value);
      const img = sprite(w + 16, 44, (x) => {
        x.translate(8, 10);
        const box = (bx, by, bw, bh, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(bx, by, bw, bh, r); x.fill(); };
        box(2, 6, w, 15, 6, '#0007');
        if (id === 'pip') {
          box(0, 0, w, 16, [3, 3, 7, 7], '#6f5a92');
          box(0, 6, w, 10, [0, 0, 7, 7], '#4c3b6a');
          box(0, 0, w, 5, 2, pl.ice ? '#e8fbff' : '#f7d98e');
          for (let bx = 22; bx < w - 10; bx += 26) line('#0006', 1.5, [[bx, 6], [bx - 3 + hash(pl.n, bx) * 6, 15]], x);
        } else if (id === 'lyra') {
          box(0, 0, w, 15, [4, 4, 9, 9], '#f6e8f8');
          box(0, 8, w, 7, [0, 0, 9, 9], '#caa8d8');
          box(-2, -3, w + 4, 7, 4, pl.ice ? '#d6f4ff' : '#6fc57a');
          for (let i = 0; i < w / 22; i++) {
            const fx = 8 + hash(pl.n, i) * (w - 16);
            for (let p = 0; p < 5; p++) disc(fx + Math.cos(p * TAU / 5) * 3, -3 + Math.sin(p * TAU / 5) * 3, 2.3, i % 2 ? '#ff8ab8' : '#ffffff', x);
            disc(fx, -3, 1.8, '#ffd23a', x);
          }
          for (let i = 0; i < w / 30; i++) { const vx = 10 + hash(i, pl.n) * (w - 20), len = 6 + hash(pl.n, i + 3) * 12; line('#4f9a5e', 1.5, [[vx, 13], [vx + 3, 13 + len]], x); oval(vx + 3, 13 + len, 2.5, 3.5, '#ff9ec4', 0, x); }
        } else {
          box(0, 0, w, 16, 8, '#8a5a30');
          box(0, 9, w, 7, [0, 0, 8, 8], '#5e3a1e');
          for (let i = 0; i < w / 16; i++) { const bx = 8 + hash(pl.n, i) * (w - 24); line('#4a2c14', 1.5, [[bx, 6 + hash(i) * 7], [bx + 9, 6 + hash(i) * 7]], x); }
          oval(w - 1, 8, 6, 8, '#e0b478', 0, x); oval(w - 1, 8, 3, 4.5, '#b98a52', 0, x);
          box(0, -2, w - 6, 6, 3, pl.ice ? '#e8fbff' : '#9ac63f');
          for (let i = 0; i < w / 9; i++) disc(4 + i * 9 + hash(i, pl.n) * 4, 2, 2.6, pl.ice ? '#cfeeff' : '#86b036', x);
          for (let i = 0; i < w / 45; i++) oval(12 + hash(i, pl.n) * (w - 24), 17 + hash(pl.n, i) * 4, 6, 3.5, i % 2 ? '#e9a23a' : '#d8562a', hash(i) * 3, x);
        }
      });
      platforms.set(key, img);
      return img;
    }

    // ---------------- the climbers ----------------
    // A chain that streams behind the shoulders (cape or hair) or the hips (tail).
    function flow(id, x, y, p, clock, boosting) {
      const ax = x - p.face * (id === 'nutmeg' ? 7 : 4), ay = y - (id === 'nutmeg' ? 9 : id === 'lyra' ? 27 : 20);
      const len = id === 'lyra' ? 3.6 : id === 'nutmeg' ? 4.6 : 4.2;
      if (!trail || Math.hypot(trail[0].x - ax, trail[0].y - ay) > 90) trail = Array.from({ length: 8 }, (_, i) => ({ x: ax - p.face * i * 2, y: ay + i * 2 }));
      trail[0] = { x: ax, y: ay };
      for (let i = 1; i < trail.length; i++) {
        const c = trail[i], a = trail[i - 1];
        c.x += -p.face * 0.55 + Math.sin(clock * 9 + i) * 0.3;
        // the squirrel's tail curls up over its back, cloth and hair hang and billow
        c.y += (id === 'nutmeg' ? -1.1 : 0.8) + Math.max(-600, Math.min(600, p.vy)) * 0.0022;
        const d = Math.hypot(c.x - a.x, c.y - a.y) || 1;
        c.x = a.x + (c.x - a.x) / d * len; c.y = a.y + (c.y - a.y) / d * len;
      }
      if (id === 'nutmeg') {
        const fur = boosting ? '#ff8ac0' : '#b85f24';
        trail.forEach((c, i) => i && disc(c.x, c.y, 3 + Math.sin((i / 7) * Math.PI * 0.85) * 7, fur));
        trail.forEach((c, i) => i > 1 && disc(c.x, c.y, 1 + Math.sin((i / 7) * Math.PI * 0.85) * 3.5, '#f2b36a'));
      } else {
        const color = id === 'lyra' ? (boosting ? '#ff8ac8' : '#ffcf52') : boosting ? '#ff5fb0' : '#e8413c';
        const thick = id === 'lyra' ? 6 : 4;
        g.fillStyle = color; g.beginPath(); g.moveTo(trail[0].x, trail[0].y - thick);
        trail.forEach((c, i) => g.lineTo(c.x, c.y - thick + i * 0.4));
        for (let i = trail.length - 1; i >= 0; i--) g.lineTo(trail[i].x, trail[i].y + thick - i * 0.5);
        g.fill();
        if (id === 'lyra') line('#fff0a8', 1.4, trail.map((c) => [c.x, c.y - 1]));
      }
    }

    // Drawn with the feet at (0, 0).
    function hero(id, f, { stride = 0, tuck = 0, grounded = true, clock = 0 }) {
      const limb = (x1, y1, x2, y2, w, c) => line(c, w, [[x1, y1], [x2, y2]]);
      const blink = clock % 3.4 < 0.12 ? 0.6 : 2.6;
      const eyes = (cx, cy) => { g.fillStyle = '#241020'; g.fillRect(cx - 2.6, cy, 1.9, blink); g.fillRect(cx + 1.4, cy, 1.9, blink); };
      const legs = (a, b) => {
        limb(-3, -9, -4 + stride * 6 - tuck, -2 - tuck, 4.5, a);
        limb(3, -9, 4 - stride * 6 + tuck, -2 - (grounded ? 0 : 4 - tuck), 4.5, b);
      };
      if (id === 'pip') {
        legs('#2c2036', '#3b2c48');
        const tunic = g.createLinearGradient(-8, -22, 8, -6);
        tunic.addColorStop(0, '#4fd0bd'); tunic.addColorStop(1, '#1d6a70');
        g.fillStyle = tunic; g.beginPath(); g.roundRect(-8, -21, 16, 14, 6); g.fill();
        g.fillStyle = '#6b4426'; g.fillRect(-8, -12, 16, 3);
        disc(0, -25, 9, tunic);
        g.beginPath(); g.moveTo(-f * 3, -33); g.quadraticCurveTo(-f * 12, -36, -f * 15, -27); g.lineTo(-f * 7, -27); g.fill();
        oval(f * 3, -24, 5.5, 6, '#ffd9b0'); eyes(f * 3, -26);
        g.fillStyle = '#e8413c'; g.beginPath(); g.roundRect(-7, -20, 14, 4, 2); g.fill();
        const hx = f * 12, hy = grounded ? -13 + stride : -19;
        limb(f * 4, -16, hx - f, hy, 3.5, '#3fb3a3');
        g.fillStyle = '#5a4320'; g.fillRect(hx - 4, hy - 1, 8, 2.5); g.fillRect(hx - 4, hy + 9, 8, 2);
        g.fillStyle = '#ffe58a'; g.beginPath(); g.roundRect(hx - 3.5, hy + 1.5, 7, 8, 2); g.fill();
      } else if (id === 'lyra') {
        legs('#f2c3a4', '#ffd6ba');
        const flare = grounded ? 0 : 3;
        const dress = g.createLinearGradient(0, -20, 0, -3);
        dress.addColorStop(0, '#c9a0ff'); dress.addColorStop(1, '#ff8fc4');
        g.fillStyle = dress; g.beginPath(); g.moveTo(-5, -20); g.lineTo(5, -20); g.quadraticCurveTo(8, -12, 11 + flare, -4 - flare);
        g.quadraticCurveTo(0, -1, -11 - flare, -4 - flare); g.quadraticCurveTo(-8, -12, -5, -20); g.fill();
        line('#fff0a8', 1.6, [[-6, -13], [6, -13]]);
        disc(0, -27, 9.5, '#ffcf52'); // hair
        oval(f * 2.5, -26, 6.5, 7, '#ffdcc2'); eyes(f * 3, -28);
        disc(f * 3 - 4, -23.5, 1.6, '#ff9a9a88'); disc(f * 3 + 4, -23.5, 1.6, '#ff9a9a88');
        line('#c8586a', 1.2, [[f * 3 - 1.8, -22], [f * 3, -21], [f * 3 + 1.8, -22]]);
        g.fillStyle = '#ffcf52'; g.beginPath(); g.ellipse(f * 0.5, -33, 9, 5, -f * 0.3, Math.PI * 0.85, Math.PI * 2.15); g.fill();
        ['#ff8ab8', '#ffffff', '#8ad8ff'].forEach((c, i) => disc(f * 0.5 - 6 + i * 6, -34 - (i === 1 ? 2 : 0), 2.4, c));
        const hy = grounded ? -15 + stride : -21;
        limb(f * 4, -17, f * 10, hy, 3, '#ffdcc2');
        g.strokeStyle = '#ffd86a'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(f * 9, hy + 6); g.quadraticCurveTo(f * 19, hy + 2, f * 14, hy - 10); g.lineTo(f * 9, hy + 6); g.stroke();
        line('#fff6c8', 0.8, [[f * 11, hy + 2], [f * 13, hy - 6]]); line('#fff6c8', 0.8, [[f * 13, hy + 2], [f * 15, hy - 4]]);
      } else {
        legs('#8a4418', '#a5521e');
        oval(0, -12, 8.5, 10, '#c8692a'); oval(f * 2, -10, 4.8, 7, '#f7ddb4');
        const hy = -24;
        for (const s of [-1, 1]) { poly('#c8692a', [[s * 3, hy - 6], [s * 8, hy - 17], [s * 9.5, hy - 3]]); poly('#f2a0a0', [[s * 4.8, hy - 6], [s * 7.6, hy - 12], [s * 8, hy - 4]]); line('#7a3812', 1.4, [[s * 8, hy - 17], [s * 9, hy - 21]]); }
        oval(0, hy, 10, 9, '#d9772f'); oval(f * 3.5, hy + 3, 6.5, 5, '#f7ddb4');
        g.fillStyle = '#241020'; g.beginPath(); g.ellipse(f * 3.5 - 3.4, hy - 2, 2, blink * 0.9, 0, 0, TAU); g.ellipse(f * 3.5 + 3.4, hy - 2, 2, blink * 0.9, 0, 0, TAU); g.fill();
        disc(f * 3.5 - 2.8, hy - 3, 0.7, '#fff'); disc(f * 3.5 + 4, hy - 3, 0.7, '#fff');
        oval(f * 5, hy + 1.6, 2, 1.5, '#5a2a18'); g.fillStyle = '#fff'; g.fillRect(f * 5 - 1.6, hy + 4.4, 3.2, 2.6);
        const ay = grounded ? -11 + stride : -17;
        oval(f * 9.5, ay + 2, 4, 5, '#c9902a'); oval(f * 9.5, ay - 1.5, 4.6, 2.6, '#7a4a20');
        limb(f * 3, -14, f * 8, ay + 2, 3.5, '#c8692a');
      }
    }

    // ---------------- bosses and what they throw ----------------
    function boss(id, x, y, t, hurt) {
      const flash = hurt > 0 && Math.sin(t * 60) > 0;
      const c = (col) => (flash ? '#ffffff' : col);
      light(x, y, 110, id === 'pip' ? '#8a3aff' : id === 'lyra' ? '#4a7aff' : '#ff9a2a', 0.55);
      const flap = Math.sin(t * 6);
      if (id === 'pip') {
        for (let i = 0; i < 7; i++) { const sx = x - 42 + i * 14; line(c('#1a0f30'), 9, [[sx, y + 18], [sx + Math.sin(t * 3 + i) * 9, y + 52 + (i % 2) * 8]]); }
        oval(x, y, 48, 40, c('#241640')); oval(x, y - 8, 34, 28, c('#32205a'));
        for (const s of [-1, 1]) {
          poly(c('#d8c8a0'), [[x + s * 20, y - 30], [x + s * 50, y - 56], [x + s * 34, y - 20]]);
          oval(x + s * 58, y + 6 + flap * s * 5, 13, 15, c('#32205a'));
          light(x + s * 15, y - 8, 16, '#ff4040'); oval(x + s * 15, y - 8, 8, 4.5, '#ffdd55', s * 0.35); disc(x + s * 14, y - 8, 2.2, '#700');
        }
        poly('#0b0616', [[x - 20, y + 12], [x - 12, y + 7], [x - 6, y + 14], [x, y + 7], [x + 6, y + 14], [x + 12, y + 7], [x + 20, y + 12], [x, y + 25]]);
      } else {
        const body = id === 'lyra' ? '#26264a' : '#8a5a32', wing = id === 'lyra' ? '#3a3a72' : '#6a4222';
        for (const s of [-1, 1]) {
          poly(c(wing), [[x + s * 20, y - 14], [x + s * 76, y - 26 + flap * 22], [x + s * 66, y - 6 + flap * 16], [x + s * 72, y + 6 + flap * 12], [x + s * 52, y + 6 + flap * 8], [x + s * 52, y + 20 + flap * 6], [x + s * 22, y + 16]]);
        }
        oval(x, y, 32, 40, c(body));
        if (id === 'lyra') {
          poly(c('#1a1a36'), [[x - 14, y - 32], [x - 4, y - 58], [x + 2, y - 40], [x + 14, y - 54], [x + 14, y - 30]]);
          for (const s of [-1, 1]) { light(x + s * 11, y - 16, 13, '#7ad8ff'); disc(x + s * 11, y - 16, 5.5, '#dff6ff'); disc(x + s * 11, y - 15, 2.4, '#10204a'); }
          poly('#e8b23a', [[x - 9, y - 8], [x + 9, y - 8], [x, y + 16]]);
          if (Math.sin(t * 7) > 0.86) line('#bfe8ff', 2.5, [[x + 46, y - 44], [x + 36, y - 20], [x + 48, y - 18], [x + 38, y + 8]]);
        } else {
          oval(x, y + 10, 22, 26, c('#e6c894'));
          for (let i = 0; i < 9; i++) line(c('#a57a48'), 2, [[x - 14 + (i % 3) * 14 - 4, y + (i / 3 | 0) * 11], [x - 14 + (i % 3) * 14, y + 4 + (i / 3 | 0) * 11], [x - 10 + (i % 3) * 14, y + (i / 3 | 0) * 11]]);
          for (const s of [-1, 1]) {
            poly(c(wing), [[x + s * 8, y - 34], [x + s * 30, y - 54], [x + s * 28, y - 22]]);
            disc(x + s * 13, y - 18, 13, c('#f2dfb6')); disc(x + s * 13, y - 18, 8, '#ffb41f'); disc(x + s * 13, y - 18, 4, '#140a04');
          }
          poly('#d98a1a', [[x - 6, y - 8], [x + 6, y - 8], [x, y + 6]]);
        }
      }
    }

    function hazard(id, h, x, y, clock) {
      if (h.kind === 'orb') {
        const c = id === 'pip' ? '#c05aff' : id === 'lyra' ? '#5ac8ff' : '#ffb02a';
        light(x, y, 26, c, 0.95); disc(x, y, h.r, c); disc(x, y, h.r * 0.5, '#fff');
        return;
      }
      const spin = clock * (h.kind === 'roller' ? 9 * Math.sign(h.vx) : 4);
      g.save(); g.translate(x, y); g.rotate(spin);
      if (id === 'lyra') { // hailstones
        light(0, 0, 24, '#9ad8ff', 0.7);
        poly('#cfeeff', Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * h.r * (i % 2 ? 0.7 : 1.15), Math.sin(i / 12 * TAU) * h.r * (i % 2 ? 0.7 : 1.15)]));
      } else if (id === 'nutmeg') { // pine cones
        oval(0, 0, h.r, h.r * 1.05, '#6a4020');
        for (let i = 0; i < 7; i++) disc(Math.cos(i) * h.r * 0.55, Math.sin(i * 1.7) * h.r * 0.6, 3, '#a87038');
      } else { // fallen masonry
        poly('#6a5a90', [[-h.r, -h.r * 0.4], [-h.r * 0.3, -h.r], [h.r * 0.9, -h.r * 0.6], [h.r, h.r * 0.5], [0, h.r], [-h.r * 0.8, h.r * 0.6]]);
        line('#2c2048', 1.5, [[-4, -6], [1, 0], [-3, 7]]);
      }
      g.restore();
    }

    function shot(id, x, y, clock) {
      if (id === 'pip') { light(x, y, 20, '#ffcf5a', 1); disc(x, y, 5, '#ffe9a0'); }
      else if (id === 'lyra') {
        light(x, y, 20, '#ff9ae0', 1);
        oval(x - 3, y + 4, 5, 3.8, '#fff', -0.4); line('#fff', 2, [[x + 1, y + 3], [x + 1, y - 9], [x + 7, y - 6]]);
      } else {
        light(x, y, 16, '#ffd06a', 0.9);
        g.save(); g.translate(x, y); g.rotate(clock * 14); oval(0, 1, 4.5, 6, '#c9902a'); oval(0, -3.5, 5.2, 3, '#7a4a20'); g.restore();
      }
    }

    return { background, walls, platform, hero, flow, boss, hazard, shot, reset() { trail = null; } };
  }

  root.WORLDS = WORLDS;
  root.createArt = createArt;
})(window);
