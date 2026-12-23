// All motion shares one SVG clock so the hands, teeth and date stay in sync.
export const duration = 20;
export type Frames = [number, number][];

export const rotateBy = (frames: Frames, degrees: number, offset = 0): Frames =>
  frames.map(([time, value]) => [time, value * degrees + offset]);

export function Track({ type, frames, attribute }: {
  type: "rotate" | "scale" | "opacity";
  frames: Frames;
  attribute?: "transform" | "gradientTransform";
}) {
  const keys: Frames = [...frames];
  if (keys[0][0] > 0) keys.unshift([0, keys[0][1]]);
  if (keys[keys.length - 1][0] < duration) keys.push([duration, keys[keys.length - 1][1]]);
  const timing = {
    dur: `${duration}s`, repeatCount: "indefinite",
    keyTimes: keys.map(([time]) => time / duration).join(";"),
    values: keys.map(([, value]) => value).join(";"),
  };
  return type === "rotate" || type === "scale"
    ? <animateTransform attributeName={attribute ?? "transform"} type={type} {...timing} />
    : <animate attributeName={type} {...timing} />;
}
