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

const coatRows = {
  seller: [0, 49],
  baker: [1, 49],
  miller: [1, 48],
  keeper: [2, 48],
  farmer: [2, 48],
  apprentice: [2, 43],
  shopper: [3, 47],
  grower: [3, 47],
  florist: [3, 47],
};

export async function loadWinterCoats(root) {
  const image = new Image();
  image.src = new URL('design/rynek/zimowi-mieszkancy.webp', root).href;
  const [frames] = await Promise.all([
    fetch(new URL('design/rynek/zimowi-mieszkancy.json', root)).then(response => {
      if (!response.ok) throw new Error('Nie można wczytać klatek zimowych mieszkańców.');
      return response.json();
    }),
    image.decode(),
  ]);
  return { image, frames };
}

function drawCoat(actor, coats, drawProp) {
  const [row, height] = coatRows[actor.kind];
  const [sx, sy, sw, sh] = coats.frames[row][actor.pose];
  const width = height * sw / sh;
  return {
    ...actor, size: height,
    draw(ctx) {
      ctx.save();
      ctx.translate(actor.x, actor.y);
      ctx.fillStyle = '#5c58532c';
      ctx.beginPath();
      ctx.ellipse(0, -1, height * 0.21, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      if (actor.left) ctx.scale(-1, 1);
      if (actor.lean) ctx.rotate(actor.lean);
      ctx.drawImage(coats.image, sx, sy, sw, sh, -width / 2, -height, width, height);
      drawProp(ctx);
      ctx.restore();
    },
  };
}

export function winterResident(resident, images, time, still) {
  const { action, color } = resident.job;
  const kind = resident.kind ?? winterResidents[resident.place?.punkt] ?? 'florist';
  const phase = still ? 0 : time % 1.6;
  const beat = still ? 0 : Math.sin(phase * Math.PI * 2 / 1.6);
  const walking = !still && resident.moving;
  const pose = kind === 'seller'
    ? (resident.working && phase < 0.8 ? 2 : 3)
    : walking ? Math.floor(time * 7) % 4 : 1;
  const actor = {
    ...resident, kind, pose, left: resident.dir < 0,
    lean: resident.lean ?? (resident.working && action !== 'wrap' ? beat * 0.10 : 0),
  };

  const drawProp = ctx => {
    if (action === 'decorate' && resident.ornament) {
      drawBauble(ctx, resident.ornament.x, resident.ornament.y, resident.ornament.color);
    } else if (resident.working && action === 'shovel') {
      const scoop = still ? 0 : Math.sin(Math.PI * Math.min(1, phase / 1.05));
      drawShovel(ctx, 18 + scoop * 5, -12 - scoop * 7, 32, -0.8 - scoop * 0.56);
    } else if (resident.working && action === 'knead') {
      drawCookie(ctx, 19, -20 + beat * 2, 4);
    } else if (resident.carrying || (resident.working && ['wrap', 'gift'].includes(action))) {
      const wrapping = action === 'wrap';
      drawGift(ctx, wrapping ? 17 : 16, wrapping ? -20 + beat * 2 : -23, 12, color);
    }
  };
  return images.coats ? drawCoat(actor, images.coats, drawProp) : drawable(actor, images, drawProp);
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

function drawCookie(ctx, x, y, size) {
  ctx.fillStyle = '#b36e38';
  ctx.strokeStyle = '#ffe0a6';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2;
    const radius = point % 2 ? size * 0.5 : size;
    ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function drawWinterStation(ctx, x, y, action, phase, working) {
  ctx.save();
  ctx.translate(x, y);
  if (action === 'shovel') {
    ctx.fillStyle = '#eefaff';
    ctx.strokeStyle = '#9fbfce';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const cleared = working ? Math.min(1, phase / 4.8) : 1;
    ctx.ellipse(7 + cleared * 12, -2, 20 - cleared * 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const toss = (phase % 1.6 - 0.53) / 0.55;
    if (working && toss > 0 && toss < 1) {
      for (let i = 0; i < 6; i++) {
        const height = Math.sin(Math.PI * toss) * (12 + i * 2);
        ctx.beginPath();
        ctx.arc(5 + i * 2 + toss * 22, -4 - height, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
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
      const cookies = working ? Math.min(3, 1 + Math.floor(phase / 1.6)) : 3;
      for (const [px, py] of [[-7, -17], [0, -19], [7, -16]].slice(0, cookies)) {
        drawCookie(ctx, px, py, 3.2);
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

const ornaments = [
  [22, -28, '#ba544c'], [18, -37, '#ebbb54'], [16, -47, '#699cb0'], [14, -52, '#ba544c'],
];

function drawBauble(ctx, x, y, color) {
  ctx.fillStyle = '#e9bd73';
  ctx.fillRect(x - 1.4, y - 5, 2.8, 2);
  ctx.strokeStyle = '#754942';
  ctx.lineWidth = 0.7;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 3.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff6db';
  ctx.beginPath();
  ctx.arc(x - 1.1, y - 1.3, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

function drawLadder(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#775440';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 1); ctx.lineTo(-5, -29);
  ctx.moveTo(8, 1); ctx.lineTo(3, -29); ctx.lineTo(14, 1);
  ctx.stroke();
  ctx.strokeStyle = '#c99b69';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (const rung of [-7, -14, -21, -28]) {
    ctx.moveTo(-8 + (-rung / 8), rung);
    ctx.lineTo(8 + rung / 6, rung);
  }
  ctx.stroke();
  ctx.restore();
}

function treeDecorators(x, y, time, still) {
  const phase = still ? 12 : time % 22;
  const period = 2.6;
  const index = Math.min(ornaments.length - 1, Math.floor(phase / period));
  const progress = phase / period - index;
  const placed = Math.min(ornaments.length, index + Number(progress >= 0.74));
  const [ox, oy, color] = ornaments[index];
  const side = 1;
  const reach = Math.min(1, Math.max(0, (progress - 0.24) / 0.5));
  const previousY = index ? ornaments[index - 1][1] : -26;
  const climb = Math.min(1, progress / 0.24);
  const height = Math.max(0, -(previousY + (oy - previousY) * climb) - 25);
  const ladderX = x + 40;
  const decorator = {
    x: ladderX, y: y + 3 - height, kind: 'seller', dir: -side,
    job: { action: 'decorate' }, working: progress >= 0.24 && progress < 0.74,
    ornament: progress >= 0.24 && progress < 0.74
      ? { x: 9 + reach * (31 - ox), y: -16 - reach * 6, color } : null,
    lean: 0,
  };
  const helper = {
    x: ladderX + 21 - 5 * Math.sin(Math.PI * Math.min(1, progress / 0.48)), y: y + 7, kind: 'apprentice', dir: -side,
    job: { action: 'decorate' }, moving: !still && progress < 0.23,
    ornament: progress < 0.24 ? { x: 12, y: -20, color } : null,
  };
  return {
    placed, residents: [decorator, helper],
    ladder: { x: ladderX, y: y + 4, size: 20, draw: ctx => drawLadder(ctx, ladderX, y + 4) },
  };
}

function stairGarland(anchor, time, still) {
  const phase = still ? 1 : Math.min(1, (time % 22) / 5);
  const x = anchor.x, y = anchor.y;
  return {
    worker: {
      x: x + 7 + phase * 25, y: y + 15 - phase * 29,
      kind: 'keeper', dir: -1, job: { action: 'decorate' },
      moving: !still && phase < 1, lean: still ? 0 : Math.sin(time * 4) * 0.045,
    },
    prop: {
      x, y: y + 28, size: 38,
      draw(ctx) {
        ctx.save();
        ctx.lineCap = 'round';
        for (let i = 0; i <= 12 * phase; i++) {
          const part = i / 12;
          const gx = x - 13 + part * 28;
          const gy = y - 1 - part * 31 + Math.sin(part * Math.PI * 3) * 3;
          ctx.strokeStyle = i % 2 ? '#4b755f' : '#65886c';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(gx - 3, gy - 2);
          ctx.lineTo(gx, gy + 2.5);
          ctx.lineTo(gx + 3.5, gy - 1);
          ctx.stroke();
          if (i % 4 === 1) drawBauble(ctx, gx, gy + 3, '#b84b48');
        }
        ctx.restore();
      },
    },
  };
}

function drawTree(ctx, x, y, seconds, delivered, decorated) {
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
  treeLights.slice(0, decorated * 4).forEach(([lx, ly], i) => {
    ctx.fillStyle = ['#ffda78', '#ef978c', '#ccedf6'][i % 3];
    ctx.globalAlpha = 0.78 + 0.22 * Math.sin(seconds * 2 + i * 1.8);
    ctx.beginPath();
    ctx.arc(lx, ly, 2.3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  for (const [ox, oy, color] of ornaments.slice(0, decorated)) drawBauble(ctx, ox, oy, color);
  if (decorated === ornaments.length) {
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
  }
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
    this.stairs = graph.nodes.get('s2');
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
    const decoration = treeDecorators(x, y, time, still);
    const garland = this.stairs && stairGarland(this.stairs, time, still);
    if (garland) decoration.residents.push(garland.worker);
    const handoff = drive + 3.5;
    const delivering = unloading && t < handoff;
    const step = unloading ? Math.max(0, 1 - Math.abs(t - handoff) / 2) : 0;
    const courier = {
      x: pos.x + (x - 7 - pos.x) * step,
      y: pos.y + (y + 6 - pos.y) * step,
      dir,
      moving: !loading && (!unloading || step > 0),
      carrying: delivering || (loading && t < 1.0),
      working: loading,
      lean: loading && !still ? (1 - t / 1.5) * 0.18 : 0,
    };
    const sledX = pos.x - dir * 22;
    const sledY = pos.y + 2;
    return {
      courier,
      decorators: decoration.residents,
      props: [
        { x, y, size: 55, draw: ctx => drawTree(ctx, x, y, time, t >= handoff, decoration.placed) },
        decoration.ladder,
        ...(garland ? [garland.prop] : []),
        { x: sledX, y: sledY, size: 25, draw: ctx => {
          drawSled(ctx, sledX, sledY, dir, outward && (!loading || t >= 1));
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
