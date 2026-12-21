// Keep the same volume of sand as grain size changes.
export const pitch = 1;
const middle = 82 / pitch;
const depth = 120;
const radius = pitch * 0.66;
const columns = 2 * middle + 1;
const xAt = (i: number) => i * pitch;
const column = (x: number) => Math.round(x / pitch);

// The outline and grain collisions follow the same curved glass profile.
const shoulder = 110;
const corner = depth - shoulder;
export function halfWidth(y: number) {
  if (y > shoulder) return 68 + Math.sqrt(Math.max(0, corner ** 2 - (y - shoulder) ** 2));
  const t = y / shoulder;
  return 2 + 76 * t * t * (3 - 2 * t);
}

const walls = Array.from({ length: columns }, (_, i) => {
  const x = Math.abs(xAt(i) - 82);
  let row = 0;
  while (row * pitch < shoulder && halfWidth(row * pitch) < x) row++;
  return row;
});
const floors = Array.from({ length: columns }, (_, i) => {
  const overhang = Math.max(0, Math.abs(xAt(i) - 82) - 68);
  return shoulder + Math.sqrt(Math.max(0, corner ** 2 - overhang ** 2));
});

type Grain = { x: number; y: number; vx: number; vy: number; rolling: boolean };
type Paint = (x: number, y: number, radius: number) => void;

// Fill from the neck up, offsetting the surface of each column slightly.
function fillRows(count: number) {
  const rows = new Uint16Array(columns);
  const heights = Array.from({ length: columns }, (_, i) => {
    const x = xAt(i);
    return walls[i] * pitch - 0.075 * Math.abs(x - 82) - 0.8 * Math.sin(x / 7)
      - 0.35 * Math.sin(x / 2.4) - 0.7 * Math.sin(i * 47);
  });
  for (let n = 0; n < count; n++) {
    let lowest = 0;
    for (let i = 1; i < columns; i++) {
      if (heights[i] < heights[lowest]) lowest = i;
    }
    rows[lowest]++;
    heights[lowest] += pitch;
  }
  return rows;
}

export function createSand(seconds: number, paint: Paint, uncover: (x: number, y: number) => void) {
  const moving: Grain[] = [];
  const base = Array.from({ length: columns }, () => [] as Grain[]);
  // Slightly different friction at each contact breaks up uniform slopes.
  const rollDistance = () => Math.random() < 0.65 ? 3 : 2;
  const reach = Array.from({ length: columns }, rollDistance);
  const count = Math.round(seconds * 1.2 / (pitch * pitch));
  const rows = fillRows(count);
  const funnel = Array.from({ length: columns }, (_, i) => {
    const x = xAt(i);
    return Array.from({ length: rows[i] }, (_, row) => {
      const y = -(walls[i] + row + 0.5) * pitch;
      paint(x, y, radius);
      return { x, y, vx: 0, vy: 0, rolling: false };
    });
  });
  funnel.forEach((stack, i) => uncover(xAt(i), stack.length ? stack[stack.length - 1].y - pitch : -pitch / 2));
  let released = 0;
  let time = 0;

  function release() {
    // Pull from the throat. A vacancy travels up the sloping wall, then up
    // the feeding column. The angle of repose leaves a dip over the outlet.
    let feed = middle;
    let highest = -Infinity;
    for (let i = 0; i < columns; i++) {
      if (!funnel[i].length) continue;
      const pressure = walls[i] + funnel[i].length - 0.38 * Math.abs(i - middle) + Math.random() * 4;
      if (pressure > highest) {
        feed = i;
        highest = pressure;
      }
    }
    const direction = Math.sign(feed - middle);
    const top = funnel[feed][funnel[feed].length - 1];
    uncover(top.x, top.y);
    let grain = funnel[feed].shift()!;
    for (const g of funnel[feed]) g.y += pitch;
    for (let offset = 1; offset <= Math.abs(feed - middle); offset++) {
      const i = feed - offset * direction;
      if (!funnel[i].length) continue;
      const next = funnel[i][0];
      grain.x = next.x;
      grain.y = next.y;
      funnel[i][0] = grain;
      grain = next;
    }
    released++;
    grain.x = 82 + Math.random() * 1.6 - 0.8;
    grain.y = 0;
    grain.vx = Math.random() * 9 - 4.5;
    grain.vy = 15 + Math.random() * 18;
    return grain;
  }

  const floor = (i: number) => floors[i] - base[i].length * pitch;
  const room = (i: number) => i >= 0 && i < columns && floor(i) >= (walls[i] + 1) * pitch;

  function land(g: Grain, i: number) {
    g.x = xAt(i) + (Math.random() - 0.5) * 0.16;
    g.y = floor(i) - pitch / 2;
    g.vx = g.vy = 0;
    base[i].push(g);
    reach[i] = rollDistance();
    paint(g.x, g.y, radius);
  }

  function drop(i: number, direction: number) {
    let j = i;
    for (let n = 0; n < reach[i]; n++) {
      const next = j + direction;
      if (!room(next) || floor(next) < floor(j)) break;
      j = next;
    }
    return Math.round((floor(j) - floor(i)) / pitch);
  }

  function downhill(i: number, velocity: number) {
    // Keep rolling in the same direction across short, level ledges.
    const left = velocity > 0 ? 0 : drop(i, -1);
    const right = velocity < 0 ? 0 : drop(i, 1);
    if (Math.max(left, right) < 2) return 0;
    if (left === right) return Math.random() < 0.5 ? -1 : 1;
    return left > right ? -1 : 1;
  }

  function move(dt: number) {
    for (let n = moving.length - 1; n >= 0; n--) {
      const g = moving[n];
      g.vy += 190 * dt;
      g.y += g.vy * dt;
      g.x += g.vx * dt;
      const limit = halfWidth(g.y) - radius;
      if (Math.abs(g.x - 82) > limit) {
        g.x = 82 + Math.sign(g.x - 82) * limit;
        g.vx *= -0.25;
      }
      let i = column(g.x);
      while (i !== middle && !room(i)) i += Math.sign(middle - i);
      const contact = floor(i) - pitch / 2;
      if (!g.rolling && g.y < contact) continue;
      g.y = contact;
      if (g.vy > 80) {
        g.vx += (Math.random() - 0.5) * g.vy * 0.11;
        g.vy *= -(0.06 + Math.random() * 0.09);
        continue;
      }
      const slope = downhill(i, g.rolling ? g.vx : 0);
      g.vy = 0;
      if (slope) {
        g.rolling = true;
        g.vx = slope * 45;
      } else {
        land(g, i);
        moving.splice(n, 1);
      }
    }
  }

  function skipFall(g: Grain) {
    let i = column(g.x);
    while (i !== middle && !room(i)) i += Math.sign(middle - i);
    let step = downhill(i, g.rolling ? g.vx : 0);
    while (step) {
      i += step;
      step = downhill(i, step);
    }
    land(g, i);
  }

  function advance(elapsed: number, reduced: boolean) {
    // Allow the last grains to land, then flush any still rolling at zero.
    const due = (t: number) => t >= seconds ? count : Math.min(count, 1 + Math.floor((count - 1) * t / (seconds - 1.5)));
    if (reduced || elapsed - time > 0.25 || elapsed >= seconds) {
      // Hidden tabs and reduced motion still transfer the same individual grains.
      for (const g of moving) skipFall(g);
      moving.length = 0;
      while (released < due(elapsed)) skipFall(release());
      time = elapsed;
      return;
    }
    while (time < elapsed) {
      const dt = Math.min(1 / 120, elapsed - time);
      time += dt;
      while (released < due(time)) moving.push(release());
      move(dt);
    }
  }

  return { funnel, base, moving, advance, radius };
}
