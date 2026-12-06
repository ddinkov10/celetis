export const W = 1000;
export const H = 120;
const DAY = 24 * 60 * 60 * 1000;

type Point = [number, number];

const smooth = (points: Point[]) => {
  const slope = (i: number) => {
    const [ax, ay] = points[i] as Point;
    const [bx, by] = points[i + 1] as Point;
    return (by - ay) / (bx - ax || 1);
  };
  const tangent = (i: number) => {
    if (i === 0) return slope(0);
    if (i === points.length - 1) return slope(i - 1);
    const [a, b] = [slope(i - 1), slope(i)] as [number, number];
    if (a * b <= 0) return 0;
    const mean = (a + b) / 2;
    return Math.sign(mean) * Math.min(Math.abs(mean), 3 * Math.min(Math.abs(a), Math.abs(b)));
  };
  let d = `M${points[0]?.[0]} ${points[0]?.[1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [ax, ay] = points[i] as Point;
    const [bx, by] = points[i + 1] as Point;
    const third = (bx - ax) / 3;
    d += ` C${(ax + third).toFixed(1)} ${(ay + tangent(i) * third).toFixed(1)} ${(bx - third).toFixed(1)} ${(by - tangent(i + 1) * third).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`;
  }
  return d;
};

export const curveOf = (series: readonly (number | null)[], now: number, looked: number | null) => {
  const known = series.flatMap((value, i) => (value === null ? [] : [[i, value] as const]));
  if (known.length < 2) return null;
  const max = Math.max(1, ...known.map(([, value]) => value));
  const first = known[0]?.[0] ?? 0;
  const last = series.length - 1;
  const x = (i: number) => ((i - first) * W) / (last - first || 1);
  const points = known.map(([i, value]) => [x(i), 8 + ((max - value) / max) * (H - 16)] as Point);
  const start = now - DAY + (first / last) * DAY;
  const span = now - start;
  const yAt = (px: number) => {
    const after = points.findIndex(([each]) => each >= px);
    if (after <= 0) return (points[after === 0 ? 0 : points.length - 1] as Point)[1];
    const [ax, ay] = points[after - 1] as Point;
    const [bx, by] = points[after] as Point;
    return ay + ((by - ay) * (px - ax)) / (bx - ax || 1);
  };
  const line = smooth(points);
  return {
    max,
    start,
    line,
    area: `${line} L${points.at(-1)?.[0]} ${H} L${points[0]?.[0]} ${H}Z`,
    looked: looked !== null && looked > start ? ((looked - start) / span) * W : null,
    dot: (at: number) => {
      if (at < start) return null;
      const px = ((at - start) / span) * W;
      return { left: px / W, top: yAt(px) / H };
    },
  };
};
