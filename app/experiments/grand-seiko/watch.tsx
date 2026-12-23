import styles from "./watch.module.css";
import { Cock, DateRing, Finishes, Jewel, Jumper, Mainplate, Plate, Screw, Wheel } from "./hardware";
import { Frames, Track, rotateBy } from "./track";

const pitch = 360 / 31;
const indices = (n: number) => Array.from({ length: n }, (_, i) => i);

const reveal: Frames = [[1, 0], [1.7, 1], [5.4, 1], [6, 0], [9.7, 0], [10.4, 1], [17.1, 1], [17.8, 0]];
const advance: Frames = [[3.1, 0], [3.65, 1], [12, 1], [12.25, 1.08], [12.5, 1], [12.75, 1.08], [13, 1], [15.56, 1], [15.86, 2]];
const resistance: Frames = [[12, 0], [12.25, 1], [12.5, 0], [12.75, 1], [13, 0]];
// The jumper's beak is pushed out of each gap as a tooth passes, then springs back.
const jump: Frames = [[3.1, 0], [3.37, -8], [3.65, 0], [12, 0], [12.25, -1.6], [12.5, 0], [12.75, -1.6], [13, 0],
  [15.56, 0], [15.71, -8], [15.86, 0]];

const runningTrain: Frames = [[6, 0], [10, 82.5], [14, 82.5], [15.86, 90]];

// Meshing wheels share one module; each phase puts a tooth of one into a gap of the other.
type Gear = { x: number; y: number; teeth: number; radius: number; phase: number };
const gearModule = 50 / 44;
const wrap = (value: number, by: number) => ((value % by) + by) % by;
function gear(teeth: number, x: number, y: number, mate?: Gear): Gear {
  const radius = teeth * gearModule / 2;
  if (!mate) return { x, y, teeth, radius, phase: 0 };
  const toward = Math.atan2(y - mate.y, x - mate.x) * 180 / Math.PI;
  const offset = wrap((toward - mate.phase) / (360 / mate.teeth), 1);
  return { x, y, teeth, radius, phase: wrap(toward + 180 - 360 / teeth * (.5 - offset), 360 / teeth) };
}
function beside(mate: Gear, teeth: number, degrees: number) {
  const reach = mate.radius + teeth * gearModule / 2, a = degrees * Math.PI / 180;
  return gear(teeth, mate.x + Math.cos(a) * reach, mate.y + Math.sin(a) * reach, mate);
}
const hourWheel = gear(44, 0, 0);
const minuteWheel = beside(hourWheel, 35, 194.6);
const intermediate = beside(minuteWheel, 28, -70);
const dateDriver = gear(48, 0, 52.5, hourWheel);
const turn = (wheel: Gear, ratio: number) => rotateBy(runningTrain, ratio, wheel.phase);

function Calendar() {
  const { x: bx, y: by } = minuteWheel, { x: cx, y: cy } = intermediate;
  return (
    <g transform="scale(1.79)">
      <Mainplate sinks={[[0, 0, 31], [bx, by, 24.5], [cx, cy, 20.5], [0, 52.5, 31.5], [66, 0, 21.5]]} />
      <Plate id="plate-right" d="M77.88 31.47A84 84 0 0 1 39.44 74.17Q31 66 33 57Q33 40 36 30Q46 20 62 24Q72 26 77.88 31.47Z" />
      <Plate id="plate-left" d="M-48.18 68.81A84 84 0 0 1-81.14 21.74Q-66 12-52 15Q-36 22-33 36Q-31 50-33 62Q-38 68-48.18 68.81Z" />
      <Screw x={58} y={47} slot={30} /><Screw x={46} y={64} slot={-60} />
      <Screw x={-62} y={38} slot={70} /><Screw x={-46} y={58} slot={10} />
      <Jumper frames={jump} />
      <Wheel id="hour" {...hourWheel} metal="gilt" frames={turn(hourWheel, 1)} pinion={[12, 6.2]} cap="tube" />
      <Wheel id="minute" {...minuteWheel} metal="gilt" spokes={4} frames={turn(minuteWheel, -44 / 35)} cap="none" />
      <Wheel id="intermediate" {...intermediate} metal="rhodium" spokes={4} frames={turn(intermediate, 44 / 28)} cap="none" />
      <Wheel id="driver" {...dateDriver} metal="gilt" frames={turn(dateDriver, -44 / 48)} cap="none" />
      <Wheel id="quickset" x={66} y={0} teeth={24} radius={17} metal="blued" spokes={6} cap="none"
        frames={[[2.85, 0], [3.8, -45], [12, -45], [12.25, -50], [12.5, -45], [12.75, -50], [13, -45]]} />
      <Cock d={`M-76.9 -22.05Q-62 -14 ${bx} ${by}`} />
      <Cock d={`M-37.56 -70.64Q-30 -58 ${cx} ${cy}`} />
      <g transform={`translate(${bx} ${by})`}><Jewel r={2.1} /></g>
      <g transform={`translate(${cx} ${cy})`}><Jewel r={1.9} /></g>
      <Screw x={-76.9} y={-22.05} slot={50} /><Screw x={-37.56} y={-70.64} slot={-15} />
      <DateRing frames={rotateBy(advance, -pitch)} />
      <rect x="98" y="-11" width="26" height="22" rx="1" stroke="#231f19" strokeWidth="2" fill="none">
        <animate attributeName="stroke" dur="20s" repeatCount="indefinite"
          values="#231f19;#231f19;#15814c;#15814c;#231f19;#231f19;#dc3329;#dc3329;#231f19;#15814c;#15814c"
          keyTimes="0;.15;.18;.27;.3;.59;.61;.71;.74;.8;1" />
      </rect>
      <g transform="translate(0 52.5)">
        <g>
          <Track type="rotate" frames={[[6, 90], [9.7, 31], [11.35, 7.5], [14.4, 7.5], [15.56, -1], [15.86, -31], [17.7, -44]]} />
          <path d="M-4 1Q-10 23-3 39L3 39Q-1 21 5 1Z" transform="translate(1.2 2.2)" fill="#000" opacity=".3" />
          <path d="M-4 1Q-10 23-3 39L3 39Q-1 21 5 1Z" fill="url(#armSteel)" stroke="#3c4146" strokeWidth=".5" strokeLinejoin="round" />
          <path d="M-3 39H3L2 32.5H-4.6Z" fill="#f0a21c" stroke="#7a4b12" strokeWidth=".5" strokeLinejoin="round" />
          <circle r="6" fill="url(#polish)" stroke="#3c4146" strokeWidth=".4" />
          <Jewel r={2.1} />
        </g>
      </g>
      <g transform="translate(66 0)">
        <g>
          <Track type="rotate" frames={[[2.8, 30], [3.1, 27], [3.65, -21], [4, 30], [11.7, 30], [12, 27], [12.25, 23], [12.5, 27], [12.75, 23], [13, 27]]} />
          <path d="M0-4 26-2.2Q27.6 0 26 2.2L0 4Z" fill="url(#blue)" stroke="#06142c" strokeWidth=".5" strokeLinejoin="round">
            <animateTransform attributeName="transform" type="scale" dur="20s" repeatCount="indefinite"
              keyTimes="0;.13;.153;.182;.194;.57;.6;.657;.68;1" values=".62 1;.62 1;1 1;1 1;.62 1;.62 1;1 1;1 1;.62 1;.62 1" />
          </path>
          <circle r="5.2" fill="url(#screwBlue)" stroke="#06142c" strokeWidth=".4" />
          <circle r="1.6" fill="#061226" />
        </g>
      </g>
      <g fill="none" stroke="#259aff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <Track type="opacity" frames={[[2, 0], [2.4, 1], [3.65, 1], [4, 0], [11, 0], [11.4, 1], [13.4, 1], [14, 0]]} />
        <path d="M64 38Q77 26 77 15m-6 5 6-6 5 7" />
      </g>
      <g fill="none" strokeWidth="2.5" strokeLinecap="round">
        <Track type="opacity" frames={[[2, 0], [2.4, 1], [3.95, 1], [4.2, 0], [10.5, 0], [11, 1], [12, 1], [12.25, 0]]} />
        <path stroke="#127bcc" d="M174 28C190 23 190-22 174-28" strokeDasharray="4 4">
          <animate attributeName="stroke-dashoffset" values="8;0" dur=".45s" repeatCount="indefinite" />
        </path>
        <path stroke="#127bcc" d="M182-30 174-28 177-20" />
      </g>
      <g fill="none" stroke="#e9990d" strokeWidth="2.5" strokeLinecap="round">
        <Track type="opacity" frames={[[10.3, 0], [10.6, 1], [11.6, 1], [12, 0], [14.4, 0], [14.8, 1], [16.3, 1], [16.6, 0]]} />
        <path d="M-32 69Q-26 79-16 81m-4-5 5 5-6 4">
          <animateTransform attributeName="transform" type="rotate" dur="20s" repeatCount="indefinite"
            keyTimes="0;.72;.78;.8;1" values="0 0 52.5;0 0 52.5;-10 0 52.5;-35 0 52.5;-35 0 52.5" />
        </path>
      </g>
      <g stroke="#f34131" strokeWidth="2" fill="none">
        <Track type="opacity" frames={[[12, 0], [12.2, 1], [14.2, 1], [14.6, 0]]} />
        <circle cx="-8" cy="89" r="12" />
        <circle cx="88" cy="9" r="10" />
        <g><Track type="rotate" frames={rotateBy(resistance, -3)} />
          <path d="M91 20A93 93 0 0 1 4 93" strokeDasharray="146" strokeLinecap="round">
            <animate attributeName="stroke-dashoffset" values="146;146;0;0" keyTimes="0;.6;.642;1" dur="20s" repeatCount="indefinite" />
          </path>
        </g>
      </g>
    </g>
  );
}

function Hands() {
  return (
    <g>
      <Track type="opacity" frames={reveal.map(([t, value]) => [t, 1 - value])} />
      <rect x="150" y="-14" width="40" height="28" fill="#eeeef0" />
      {[[6, 0, 3], [7, 3, 16], [8, 16, 20]].map(([date, start, end]) => (
        <text key={date} x="170" y="10" fontSize="28" textAnchor="middle" fill="#151515">
          <Track type="opacity" frames={[[Math.max(0, start - .1), start ? 0 : 1], [start + .01, 1], [end - .1, 1], [end, 0]]} />
          {date}
        </text>
      ))}
      {[134, 205].map((length, i) => (
        <g key={length}>
          <Track type="rotate" frames={[[6.25, i ? 0 : 180], [9.45, i ? 1980 : 345], [14.4, i ? 1980 : 345], [15.86, i ? 2160 : 360]]} />
          <path d={`M-10 0 0 ${-length} 10 0 0 49Z`} fill="#f8f8fa" stroke="#6a6768" />
          <path d={`M0 ${-length} 10 0 0 49Z`} fill="#505359" />
          <path d={`M0 ${-length} -10 0 0 49Z`} fill="url(#steel)" />
        </g>
      ))}
      <g><Track type="rotate" frames={[[0, 250], [20, 370]]} />
        <path d="M-1-210H1L3 67H-3Z" fill="#0c3d80" />
        <circle r="9" fill="#123971" /><circle r="3" fill="#eee" />
      </g>
    </g>
  );
}

function Result({ good }: { good: boolean }) {
  return (
    <g transform="translate(188 0)" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <Track type="opacity" frames={good
        ? [[3.6, 0], [3.9, 1], [5.5, 1], [6, 0]]
        : [[12, 0], [12.25, 1], [14.25, 1], [14.6, 0]]} />
      <circle r="23" fill={good ? "#148152" : "#cf3422"} stroke="none" />
      <path d={good ? "M-11 0 -3 8 12-9" : "M-8-8 8 8M-8 8 8-8"} fill="none" />
    </g>
  );
}

export function CalendarWatch() {
  return (
    <svg viewBox="-400 -420 800 992" className={styles.animation} role="img"
      aria-label="Grand Seiko SBGH201, caliber 9S85. Calendar simulation: at 6 PM the crown advances the date. At 11:30 PM it presses the ring against the automatic driver. Avoid quicksetting from 10 PM to 1 AM. At midnight the driver advances the date itself.">
      <defs>
        <Finishes />
        <linearGradient id="fade" x2="0" y2="1">
          <stop stopColor="white" stopOpacity="0" /><stop offset=".13" stopColor="white" />
          <stop offset=".87" stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="crop"><rect x="-400" y="-420" width="800" height="840" fill="url(#fade)" /></mask>
        <clipPath id="crown"><rect x="284" y="-42" width="44" height="84" rx="11" /></clipPath>
      </defs>
      <g>
        <Track type="opacity" frames={[[0, 0], [.35, 1], [19.45, 1], [20, 0]]} />
        <g mask="url(#crop)">
          <g>
            <animateTransform attributeName="transform" type="translate" dur="20s" repeatCount="indefinite"
              keyTimes="0;.05;.105;.14;.21;.29;.49;.535;.575;.61;.65;.815;.89;1"
              values="0 0;0 0;-30 0;-251 -50;-251 -50;0 0;0 0;-30 0;-251 -50;-251 -50;-178 -156;-178 -156;0 0;0 0" />
            <g>
            <Track type="scale" frames={[[1, 1], [2.1, 1.18], [2.8, 1.83], [4.2, 1.83], [5.8, 1], [9.8, 1], [10.7, 1.18], [11.5, 1.83], [12.2, 1.83], [13, 2.34], [16.3, 2.34], [17.8, 1]]} />
            {/* https://www.grand-seiko.com/uk-en/collections/sbgh201g — the hands and date are animated separately. */}
            <image href="/images/sbgh201.webp" x="-326" y="-420" width="680" height="840" />
            <g clipPath="url(#crown)">
              <Track type="opacity" frames={[[2.5, 0], [2.8, 1], [3.7, 1], [4, 0], [11.3, 0], [11.6, 1], [12, 1], [12.3, 0]]} />
              <g stroke="#244d77" strokeWidth="4">
                <animateTransform attributeName="transform" type="translate" dur="20s" repeatCount="indefinite"
                  keyTimes="0;0.125;0.2;0.565;0.615;1" values="0 0;0 0;0 -50;0 -50;0 -78;0 -78" />
                {indices(18).map(i => <path key={i} d={`M284 ${i * 10 - 42}h44`} />)}
              </g>
            </g>
            <Hands />
            <g>
              <Track type="opacity" frames={reveal} />
              <Calendar />
            </g>
            </g>
          </g>
        </g>
        <g transform="translate(0 492)" textAnchor="middle" fontSize="56" fontWeight="500" fill="currentColor">
          <text y="19">6:00 PM<Track type="opacity" frames={[[6, 1], [6.3, 0]]} /></text>
          <text y="19">11:30 PM<Track type="opacity" frames={[[9.3, 0], [9.65, 1], [14.5, 1], [14.8, 0]]} /></text>
          <text y="19">12:00 AM<Track type="opacity" frames={[[15.55, 0], [15.86, 1]]} /></text>
          <Result good />
          <Result good={false} />
        </g>
      </g>
    </svg>
  );
}
