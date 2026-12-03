import { drawable } from './miasteczko-jesien.js';
import { findPath, makeRoute, routePosition } from './trasy.js';

const winterJobs = {
  piekarnia: { action: 'knead', text: 'Wykrawam pierniki razem z piekarzem', color: '#b67d54', role: 'piekarz' },
  'stragan-a': { action: 'wrap', text: 'Wiążę wstążki na prezentach', color: '#af4950', role: 'sprzedawczyni' },
  'stragan-b': { action: 'shovel', text: 'Odśnieżam dojście na rynek', color: '#497285', role: 'sąsiad' },
  'stragan-c': { action: 'gift', text: 'Przekładam prezenty na sanki', color: '#a36789', role: 'kurierka' },
  mlyn: { action: 'sack', text: 'Niosę mąkę na świąteczne pierniki', color: '#9b7a56', role: 'młynarz' },
  stodola: { action: 'hammer', text: 'Pomagam naprawić płozy sanek', color: '#856953', role: 'gospodarz' },
  dynie: { action: 'shovel', text: 'Odśnieżam ścieżkę przy farmie', color: '#a85e54', role: 'rolniczka' },
  podworze: { action: 'sack', text: 'Zanoszę karmę zwierzętom', color: '#627850', role: 'rolnik' },
};

export function winterJobFor(id) {
  return winterJobs[id] || winterJobs['stragan-a'];
}

const winterResidents = {
  piekarnia: 'baker',
  'stragan-a': 'seller',
  'stragan-b': 'keeper',
  'stragan-c': 'shopper',
  mlyn: 'miller',
  stodola: 'apprentice',
  dynie: 'grower',
  podworze: 'farmer',
};

export function winterResident(resident, images, time, still) {
  const { action, color } = resident.job;
  const kind = winterResidents[resident.place?.punkt] ?? 'florist';
  const phase = time % 1.6;
  const beat = still ? 0 : Math.sin(phase * Math.PI * 2 / 1.6);
  const walking = !still && resident.moving;
  const pose = kind === 'seller'
    ? (resident.working && phase < 0.8 ? 2 : 3)
    : walking ? Math.floor(time * 7) % 4 : 1;
  const actor = {
    ...resident, kind, pose, left: resident.dir < 0,
    lean: resident.working && action !== 'wrap' ? beat * 0.10 : 0,
  };

  return drawable(actor, images, ctx => {
    if (resident.working && action === 'shovel') {
      drawShovel(ctx, 22 + beat * 2, -15 + beat * 3, 32, -0.65 + beat * 0.42);
    } else if (resident.carrying || (resident.working && ['wrap', 'gift'].includes(action))) {
      const wrapping = action === 'wrap';
      drawGift(ctx, wrapping ? 17 : 16, wrapping ? -20 + beat * 2 : -23, 12, color);
    }
  });
}

const papers = ['#b74646', '#498082', '#b57b49'];

export function drawGift(ctx, x, y, width, color = papers[0]) {
  const height = width * 0.73;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#744b39';
  ctx.lineWidth = width * 0.055;
  ctx.fillStyle = color;
  ctx.fillRect(-width / 2, -height, width, height);
  ctx.strokeRect(-width / 2, -height, width, height);
  ctx.fillRect(-width * 0.55, -height, width * 1.1, height * 0.28);
  ctx.strokeRect(-width * 0.55, -height, width * 1.1, height * 0.28);
  ctx.fillStyle = '#f9d487';
  ctx.fillRect(-width * 0.083, -height, width * 0.166, height);
  ctx.strokeStyle = '#f9d487';
  ctx.lineWidth = width * 0.08;
  ctx.beginPath();
  ctx.moveTo(0, -height);
  ctx.bezierCurveTo(-width * 0.60, -height * 1.27, -width * 0.15, -height * 1.54, 0, -height);
  ctx.bezierCurveTo(width * 0.15, -height * 1.54, width * 0.60, -height * 1.27, 0, -height);
  ctx.stroke();
  ctx.restore();
}

export function drawShovel(ctx, x, y, size, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.lineWidth = size * 0.07;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#805639';
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.5);
  ctx.lineTo(0, size * 0.38);
  ctx.stroke();
  ctx.fillStyle = '#66838f';
  ctx.strokeStyle = '#435768';
  ctx.lineWidth = size * 0.035;
  ctx.beginPath();
  ctx.roundRect(-size * 0.2, size * 0.27, size * 0.40, size * 0.32, size * 0.08);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawWinterStation(ctx, x, y, action, beat) {
  ctx.save();
  ctx.translate(x, y);
  if (action === 'shovel') {
    ctx.fillStyle = '#eefaff';
    ctx.strokeStyle = '#9fbfce';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(6, -2, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (beat > 0.45) {
      for (let i = 0; i < 5; i++) {
        const rise = (beat - 0.45) * (18 + i * 7);
        ctx.beginPath();
        ctx.arc(7 + i * 4 + rise * 0.6, -5 - rise, 1.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else {
    ctx.fillStyle = '#a57757';
    ctx.strokeStyle = '#76523c';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-13, -17, 26, 13);
    ctx.strokeRect(-13, -17, 26, 13);
    ctx.fillStyle = '#77523d';
    ctx.fillRect(-11, -4, 3, 5);
    ctx.fillRect(8, -4, 3, 5);
    if (action === 'knead') {
      ctx.fillStyle = '#f3d9a1';
      ctx.beginPath();
      ctx.ellipse(0, -17, 12, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#965834';
      for (const [px, py] of [[-5, -17], [0, -19], [6, -16]]) {
        ctx.beginPath();
        ctx.arc(px, py, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      drawGift(ctx, -5, -16, 11);
      drawGift(ctx, 6, -15, 8, papers[1]);
    }
  }
  ctx.restore();
}

const treeLights = [
  [-2, -64], [10, -53], [-14, -48], [-1, -43], [18, -38], [-22, -32],
  [-9, -29], [8, -29], [26, -21], [-28, -18], [-13, -16], [1, -14], [18, -13],
];

function drawTree(ctx, x, y, seconds, delivered) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#6f9fa57a';
  ctx.beginPath();
  ctx.ellipse(0, 1, 36, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#77533d';
  ctx.fillRect(-5, -17, 10, 17);
  for (const [base, spread, height, color] of [
    [-9, 36, 42, '#3c7163'], [-26, 28, 37, '#497e6c'], [-43, 20, 32, '#4d8470'],
  ]) {
    ctx.fillStyle = color;
    ctx.strokeStyle = '#315950';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, base - height);
    ctx.quadraticCurveTo(spread * 0.30, base - 20, spread, base - 1);
    ctx.quadraticCurveTo(0, base + 9, -spread, base - 1);
    ctx.quadraticCurveTo(-spread * 0.30, base - 20, 0, base - height);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e8f5f2';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-spread * 0.73, base - 7);
    ctx.quadraticCurveTo(-spread * 0.16, base + 3, spread * 0.72, base - 6);
    ctx.stroke();
  }
  treeLights.forEach(([lx, ly], i) => {
    ctx.fillStyle = ['#ffda78', '#ef978c', '#ccedf6'][i % 3];
    ctx.globalAlpha = 0.78 + 0.22 * Math.sin(seconds * 2 + i * 1.8);
    ctx.beginPath();
    ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffdb83';
  ctx.strokeStyle = '#aa7241';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 - Math.PI / 2;
    const r = i % 2 ? 3.8 : 8;
    ctx.lineTo(Math.cos(angle) * r, -77 + Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawGift(ctx, 18, 3, 13, papers[1]);
  drawGift(ctx, 28, 6, 9);
  if (delivered) drawGift(ctx, -19, 5, 14, papers[2]);
  ctx.restore();
}

export class WinterMarket {
  constructor(graph) {
    const path = findPath(graph, 'stragan-c', 'srodek', () => 0, 0);
    if (path?.length > 1) this.route = makeRoute(graph, path);
    this.tree = graph.nodes.get('srodek');
  }

  scene(time, still) {
    const route = this.route;
    if (!route || !this.tree) return null;
    const drive = route.length / 30;
    const t = still ? drive * 0.62 : time % (drive * 2 + 5.5);
    const loading = t < 1.5;
    const outward = t < drive + 1.5;
    const unloading = t >= drive + 1.5 && t < drive + 5.5;
    const distance = unloading ? route.length
      : outward ? 30 * Math.max(0, t - 1.5) : route.length - 30 * (t - drive - 5.5);
    const pos = routePosition(route, distance, 0.44);
    const ahead = routePosition(route, distance + 5, 0.44);
    const behind = routePosition(route, distance - 5, 0.44);
    const dir = (ahead.x < behind.x ? -1 : 1) * (outward || unloading ? 1 : -1);
    const x = this.tree.x - 26;
    const y = this.tree.y - 19;
    const handoff = drive + 3.5;
    const delivering = unloading && t < handoff;
    const step = unloading ? Math.max(0, 1 - Math.abs(t - handoff) / 2) : 0;
    const courier = {
      x: pos.x + (x - 7 - pos.x) * step,
      y: pos.y + (y + 6 - pos.y) * step,
      dir,
      moving: !loading && (!unloading || step > 0),
      carrying: delivering,
    };
    const sledX = pos.x - dir * 22;
    const sledY = pos.y + 2;
    return {
      courier,
      props: [
        { x, y, size: 55, draw: ctx => drawTree(ctx, x, y, time, t >= handoff) },
        { x: sledX, y: sledY, size: 25, draw: ctx => {
          drawSled(ctx, sledX, sledY, dir, loading || outward);
        } },
      ],
    };
  }
}

function drawSled(ctx, x, y, dir, loaded) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.strokeStyle = '#735c46';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-14, 1);
  ctx.lineTo(11, 1);
  ctx.quadraticCurveTo(17, 1, 17, -5);
  ctx.moveTo(-9, 0);
  ctx.lineTo(-9, -6);
  ctx.moveTo(9, 0);
  ctx.lineTo(9, -6);
  ctx.lineTo(17, -5);
  ctx.lineTo(23, -12);
  ctx.stroke();
  ctx.fillStyle = '#a45146';
  ctx.beginPath();
  ctx.roundRect(-13, -8, 26, 4, 2);
  ctx.fill();
  if (loaded) {
    drawGift(ctx, -5, -8, 11, papers[0]);
    drawGift(ctx, 5, -8, 10, papers[2]);
  }
  ctx.restore();
}
