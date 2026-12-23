import { Frames, Track, rotateBy } from "./track";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const polar = (r: number, degrees: number) => {
  const a = degrees * Math.PI / 180;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const pt = (r: number, degrees: number) => polar(r, degrees).map(v => v.toFixed(2)).join(" ");

export type Circle = [x: number, y: number, r: number];

function Stops({ colors }: { colors: string[] }) {
  return <>{colors.map((color, i) => <stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}</>;
}

export function Finishes() {
  return (
    <>
      <linearGradient id="steel" x2=".8" y2="1">
        <stop stopColor="#63696e" /><stop offset=".19" stopColor="#f8fbff" />
        <stop offset=".34" stopColor="#afb3b5" /><stop offset=".53" stopColor="#f9f9f6" />
        <stop offset=".79" stopColor="#929699" /><stop offset=".94" stopColor="#dce0e1" />
      </linearGradient>
      <linearGradient id="blue" x2=".3" y2="1">
        <Stops colors={["#0b2243", "#3f86cf", "#1b4d8f", "#0e2a52"]} />
      </linearGradient>
      <linearGradient id="armSteel" x2="1" y2=".25">
        <Stops colors={["#6f757c", "#f4f6f8", "#a5abb1", "#e6e9ec", "#80868c"]} />
      </linearGradient>
      <linearGradient id="stem" x2="0" y2="1">
        <Stops colors={["#5d6267", "#f4f6f8", "#b8bdc2", "#7c8288", "#4a4f54"]} />
      </linearGradient>
      <linearGradient id="plateLight" x1=".1" y1="0" x2=".7" y2="1">
        <stop stopColor="#fff" stopOpacity=".32" /><stop offset=".45" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity=".18" />
      </linearGradient>
      <radialGradient id="ruby" cx=".38" cy=".32" r=".68">
        <Stops colors={["#ffb3c4", "#d4245a", "#8c0c33", "#3f0517", "#9b1f45"]} />
      </radialGradient>
      <radialGradient id="polish" cx=".36" cy=".3" r=".75">
        <Stops colors={["#ffffff", "#d6dade", "#868c93", "#5d636a", "#c9cdd1"]} />
      </radialGradient>
      {/* Concave, mirror-polished oil sink: dark in the middle, bright at the lip. */}
      <radialGradient id="sink">
        <stop stopColor="#4e535a" /><stop offset=".58" stopColor="#a6acb2" />
        <stop offset=".82" stopColor="#fafbfc" /><stop offset="1" stopColor="#6c7279" />
      </radialGradient>
      <radialGradient id="screwBlue" cx=".36" cy=".3" r=".75">
        <Stops colors={["#a9d6ff", "#3477c8", "#163f80", "#0a1d40"]} />
      </radialGradient>
      <radialGradient id="shade">
        <stop stopOpacity=".5" /><stop offset=".78" stopOpacity=".36" /><stop offset="1" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lacquer">
        <stop stopColor="#ffffff" /><stop offset=".76" stopColor="#f1f0eb" />
        <stop offset=".88" stopColor="#fcfbf8" /><stop offset="1" stopColor="#e4e2da" />
      </radialGradient>
      {/* Perlage: overlapping spots of circular graining on the main plate. */}
      <radialGradient id="perle">
        <Stops colors={["#eef1f3", "#dde1e4", "#cbd0d4", "#b9bec3", "#d6dade", "#adb3b8"]} />
      </radialGradient>
      <pattern id="perlage" width="5.6" height="5.6" patternUnits="userSpaceOnUse">
        <rect width="5.6" height="5.6" fill="#c0c5ca" />
        {[[0, 0], [5.6, 0], [0, 5.6], [5.6, 5.6], [2.8, 2.8]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="3.9" fill="url(#perle)" />
        ))}
      </pattern>
      {/* Côtes de Genève on the bridges. */}
      <linearGradient id="cotesBand">
        <Stops colors={["#b2b8bd", "#e4e7ea", "#f6f8f9", "#e0e3e6", "#aab0b5"]} />
      </linearGradient>
      <pattern id="cotes" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
        <rect width="6" height="6" fill="url(#cotesBand)" />
      </pattern>
    </>
  );
}

// Watch wheels have short ogival teeth: a curved flank and a rounded tip.
function gearPath(teeth: number, radius: number) {
  const m = 2 * radius / teeth, tip = radius + m, root = radius - 1.25 * m, t = 360 / teeth;
  return range(teeth).map(i => {
    const c = i * t;
    return `${i ? "" : `M${pt(root, c - .27 * t)}`}Q${pt(radius, c - .2 * t)} ${pt(tip, c - .1 * t)}`
      + `Q${pt(tip + .35 * m, c)} ${pt(tip, c + .1 * t)}Q${pt(radius, c + .2 * t)} ${pt(root, c + .27 * t)}`
      + `A${root} ${root} 0 0 1 ${pt(root, c + .73 * t)}`;
  }).join("") + "Z";
}

// The crossings: windows cut between tapered spokes.
function crossings(inner: number, hub: number, spokes: number, width: number) {
  const atRim = Math.asin(width / inner) * 180 / Math.PI;
  const atHub = Math.asin(width * 1.7 / hub) * 180 / Math.PI;
  return range(spokes).map(k => {
    const a = k * 360 / spokes - 90, b = a + 360 / spokes;
    return `M${pt(inner, a + atRim)}A${inner} ${inner} 0 0 1 ${pt(inner, b - atRim)}`
      + `L${pt(hub, b - atHub)}A${hub} ${hub} 0 0 0 ${pt(hub, a + atHub)}Z`;
  }).join("");
}

const sheens = {
  gilt: ["#7f5c27", "#d9b86f", "#fbefc6", "#c39c53", "#94702f", "#ead193", "#86622b"],
  rhodium: ["#7b8187", "#e6eaee", "#ffffff", "#b7bcc1", "#8a9096", "#e0e4e7", "#80868c"],
  blued: ["#091a38", "#245699", "#74b4ee", "#1b4686", "#0e2752", "#3a78c4", "#0b2045"],
};
const edges = { gilt: "#4f3814", rhodium: "#454b51", blued: "#06142c" };

export function Jewel({ r = 2 }: { r?: number }) {
  return (
    <>
      <circle r={r + 1.4} fill="url(#sink)" stroke="#565c63" strokeWidth=".3" />
      <circle r={r} fill="url(#ruby)" />
      <circle r={r * .3} fill="#2a0410" opacity=".75" />
      <ellipse cx={-r * .38} cy={-r * .42} rx={r * .3} ry={r * .16} transform="rotate(-38)" fill="#fff" opacity=".75" />
    </>
  );
}

export function Screw({ x, y, r = 2.7, slot = 0 }: { x: number; y: number; r?: number; slot?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + .7} fill="#2b2f34" />
      <circle r={r} fill="url(#screwBlue)" />
      <circle r={r - .25} fill="none" stroke="#b5dcff" strokeWidth=".3" opacity=".55" />
      <rect x={-r} y="-.42" width={2 * r} height=".84" fill="#061226" transform={`rotate(${slot})`} />
    </g>
  );
}

export function Wheel({ id, x, y, teeth, radius, metal, frames, spokes = 5, pinion, cap = "jewel" }: {
  id: string; x: number; y: number; teeth: number; radius: number;
  metal: keyof typeof sheens; frames: Frames; spokes?: number;
  pinion?: [leaves: number, radius: number]; cap?: "jewel" | "tube" | "none";
}) {
  const m = 2 * radius / teeth, tip = radius + m, root = radius - 1.25 * m;
  const inner = root - Math.max(1.7, radius * .14), hub = Math.max(4.6, radius * .28);
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* The light stays put while the wheel turns, so the sheen counter-rotates. */}
      <linearGradient id={`${id}-sheen`} gradientUnits="userSpaceOnUse" x1={-tip} y1={-tip} x2={tip} y2={tip}>
        <Stops colors={sheens[metal]} />
        <Track type="rotate" attribute="gradientTransform" frames={rotateBy(frames, -1)} />
      </linearGradient>
      <circle cx="1.4" cy="2.6" r={tip + 1.8} fill="url(#shade)" />
      <g>
        <Track type="rotate" frames={frames} />
        <path d={gearPath(teeth, radius) + crossings(inner, hub, spokes, Math.max(.9, radius * .055))}
          fillRule="evenodd" fill={`url(#${id}-sheen)`} stroke={edges[metal]} strokeWidth=".3" strokeLinejoin="round" />
      </g>
      {/* Circular graining on the rim, polished chamfer on its inner edge. */}
      {range(Math.floor((root - inner - .6) / .55)).map(i => (
        <circle key={i} r={inner + .5 + i * .55} fill="none" strokeWidth=".2"
          stroke={i % 2 ? "#000" : "#fff"} strokeOpacity={i % 2 ? .1 : .22} />
      ))}
      <circle r={inner + .25} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth=".35" />
      <circle r={hub} fill="url(#polish)" stroke={edges[metal]} strokeWidth=".3" />
      {pinion && (
        <g>
          <Track type="rotate" frames={frames} />
          <path d={gearPath(...pinion)} fill="url(#armSteel)" stroke="#4b5157" strokeWidth=".25" />
        </g>
      )}
      {cap === "jewel" && <Jewel r={hub * .38} />}
      {cap === "tube" && (
        <>
          <circle r="3.4" fill="url(#polish)" stroke="#4b5157" strokeWidth=".3" />
          <circle r="2" fill="#1d2024" /><circle r="1.4" fill="none" stroke="#8b9198" strokeWidth=".3" />
        </>
      )}
    </g>
  );
}

// A bridge arm: cast shadow, polished bevel and striped top face.
export function Cock({ d, width = 10 }: { d: string; width?: number }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke="#000" strokeOpacity=".34" strokeWidth={width + 1.6} transform="translate(1.5 2.8)" />
      <path d={d} stroke="#454b51" strokeWidth={width + .8} />
      <path d={d} stroke="#f7f9fa" strokeWidth={width} />
      <path d={d} stroke="#7d838a" strokeWidth={width - 2.1} />
      <path d={d} stroke="url(#cotes)" strokeWidth={width - 2.6} />
    </g>
  );
}

export function Plate({ id, d }: { id: string; d: string }) {
  return (
    <g>
      <path d={d} fill="#000" opacity=".3" transform="translate(1.3 2.4)" />
      <clipPath id={id}><path d={d} /></clipPath>
      <path d={d} fill="url(#cotes)" />
      <g fill="none" clipPath={`url(#${id})`}>
        <path d={d} stroke="#7d838a" strokeWidth="3" />
        <path d={d} stroke="#f7f9fa" strokeWidth="2.4" />
      </g>
      <path d={d} fill="none" stroke="#454b51" strokeWidth=".45" />
    </g>
  );
}

// The visible outline of a union of circles, as open arcs (for strokes only).
function unionOutline(circles: Circle[]) {
  return circles.map(([x, y, r], i) => {
    const cuts: number[] = [];
    circles.forEach(([x2, y2, r2], j) => {
      const d = Math.hypot(x2 - x, y2 - y);
      if (i === j || d >= r + r2 || d <= Math.abs(r - r2)) return;
      const base = Math.atan2(y2 - y, x2 - x), half = Math.acos((r * r + d * d - r2 * r2) / (2 * r * d));
      cuts.push(base - half, base + half);
    });
    if (!cuts.length) return `M${x + r} ${y}a${r} ${r} 0 1 1 ${-2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0`;
    cuts.sort((a, b) => a - b);
    return cuts.map((a, k) => {
      const b = k + 1 < cuts.length ? cuts[k + 1] : cuts[0] + 2 * Math.PI, mid = (a + b) / 2;
      const [mx, my] = [x + Math.cos(mid) * r, y + Math.sin(mid) * r];
      if (circles.some(([x2, y2, r2], j) => j !== i && Math.hypot(mx - x2, my - y2) < r2)) return "";
      const p = (t: number) => `${(x + Math.cos(t) * r).toFixed(2)} ${(y + Math.sin(t) * r).toFixed(2)}`;
      return `M${p(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`;
    }).join("");
  }).join("");
}

export function Mainplate({ sinks }: { sinks: Circle[] }) {
  const outline = unionOutline(sinks);
  const holes = sinks.map(([cx, cy, r]) => <circle key={`${cx},${cy}`} cx={cx} cy={cy} r={r} />);
  return (
    <>
      <circle r="130" fill="#141618" />
      <circle r="97" fill="url(#perlage)" />
      <circle r="97" fill="url(#plateLight)" />
      <circle r="97" fill="none" stroke="#50555b" strokeWidth=".6" />
      {/* Sinkings milled into the plate for the wheels. */}
      <clipPath id="sinks">{holes}</clipPath>
      <g fill="url(#perlage)">{holes}</g>
      <g opacity=".3">{holes}</g>
      <g fill="none" stroke="#000" clipPath="url(#sinks)">
        <path d={outline} strokeOpacity=".14" strokeWidth="8" />
        <path d={outline} strokeOpacity=".22" strokeWidth="3.4" />
      </g>
      <path d={outline} fill="none" stroke="#fbfcfd" strokeWidth="1.5" />
      <path d={outline} fill="none" stroke="#50555b" strokeWidth=".4" />
      <rect x="56" y="-4.6" width="74" height="9.2" fill="#2a2e33" />
      <rect x="57" y="-3.2" width="73" height="6.4" rx="1" fill="url(#stem)" stroke="#33373c" strokeWidth=".3" />
      <rect x="90" y="-3.2" width="1.2" height="6.4" fill="#3d4247" />
    </>
  );
}

const pitch = 360 / 31;
const toothOffset = 4.7;

function ringPath() {
  const inner = range(31).map(i => {
    const c = pitch * i + toothOffset;
    return `${i ? "" : `M${pt(96, c - 3.3)}`}L${pt(88.8, c - 1.9)}Q${pt(87.1, c)} ${pt(88.8, c + 1.9)}`
      + `L${pt(96, c + 3.3)}A96 96 0 0 1 ${pt(96, c + pitch - 3.3)}`;
  }).join("") + "Z";
  return "M126 0A126 126 0 1 1-126 0A126 126 0 1 1 126 0Z" + inner;
}

export function DateRing({ frames }: { frames: Frames }) {
  const d = ringPath();
  return (
    <g>
      <Track type="rotate" frames={frames} />
      <path d={d} fillRule="evenodd" fill="#000" opacity=".3" transform="translate(1 1.8)" />
      <path d={d} fillRule="evenodd" fill="url(#lacquer)" stroke="#b9b5aa" strokeWidth=".3" />
      <circle r="98.6" fill="none" stroke="#cfccc2" strokeWidth=".35" />
      {range(31).map(i => (
        <g key={i} transform={`rotate(${pitch * i})`}>
          <text x="111" y="4.5" fontSize="12.5" fontWeight="500" letterSpacing="-.3" textAnchor="middle" fill="#1a1a19"
            fontFamily="'Helvetica Neue', Helvetica, Arial, sans-serif">{(i + 5) % 31 + 1}</text>
        </g>
      ))}
    </g>
  );
}

// The date jumper: a sprung beak that indexes the ring and snaps it into place.
const jumperPivot = [54, -56] as const;
const beakAngle = toothOffset + pitch * 23.5 - 360;

export function Jumper({ frames }: { frames: Frames }) {
  const [px, py] = jumperPivot;
  const arm = `M${px} ${py}Q36 -80 ${pt(84, beakAngle)}`;
  return (
    <g>
      <path d="M61 -29C53 -48 45 -63 33.5 -71.6" fill="none" stroke="#3c4146" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M61 -29C53 -48 45 -63 33.5 -71.6" fill="none" stroke="#e7eaed" strokeWidth="1.3" strokeLinecap="round" />
      <Screw x={61} y={-29} r={2.4} slot={20} />
      <g transform={`translate(${px} ${py})`}>
        <g>
          <Track type="rotate" frames={frames} />
          <g transform={`translate(${-px} ${-py})`}>
            <path d={arm} transform="translate(1.2 2.2)" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="5.4" strokeLinecap="round" />
            <path d={arm} fill="none" stroke="#3c4146" strokeWidth="5" strokeLinecap="round" />
            <path d={arm} fill="none" stroke="url(#armSteel)" strokeWidth="4.2" strokeLinecap="round" />
            <path d={`M${pt(94, beakAngle)}L${pt(83.5, beakAngle - 3)} ${pt(83.5, beakAngle + 3)}Z`}
              fill="url(#armSteel)" stroke="#3c4146" strokeWidth=".4" strokeLinejoin="round" />
            <circle cx={px} cy={py} r="6" fill="url(#polish)" stroke="#3c4146" strokeWidth=".4" />
          </g>
        </g>
      </g>
      <Screw x={px} y={py} r={3} slot={-35} />
    </g>
  );
}
