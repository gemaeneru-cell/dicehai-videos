import React from "react";

// Original pinzu (circle-suit) tile design. Coordinates in a 100x136 viewBox.
const BLUE = "#1d4e9e";
const GREEN = "#1b8a4b";
const RED = "#c62828";

type Dot = { x: number; y: number; c: string };

const layouts: Record<number, Dot[]> = {
  1: [{ x: 50, y: 68, c: RED }],
  2: [
    { x: 50, y: 40, c: GREEN },
    { x: 50, y: 96, c: BLUE },
  ],
  3: [
    { x: 26, y: 32, c: BLUE },
    { x: 50, y: 68, c: RED },
    { x: 74, y: 104, c: GREEN },
  ],
  4: [
    { x: 30, y: 40, c: BLUE },
    { x: 70, y: 40, c: GREEN },
    { x: 30, y: 96, c: GREEN },
    { x: 70, y: 96, c: BLUE },
  ],
  5: [
    { x: 28, y: 34, c: BLUE },
    { x: 72, y: 34, c: GREEN },
    { x: 50, y: 68, c: RED },
    { x: 28, y: 102, c: GREEN },
    { x: 72, y: 102, c: BLUE },
  ],
  6: [
    { x: 30, y: 30, c: GREEN },
    { x: 70, y: 30, c: GREEN },
    { x: 30, y: 74, c: RED },
    { x: 70, y: 74, c: RED },
    { x: 30, y: 108, c: RED },
    { x: 70, y: 108, c: RED },
  ],
  7: [
    { x: 24, y: 24, c: GREEN },
    { x: 50, y: 36, c: GREEN },
    { x: 76, y: 48, c: GREEN },
    { x: 32, y: 80, c: RED },
    { x: 68, y: 80, c: RED },
    { x: 32, y: 112, c: RED },
    { x: 68, y: 112, c: RED },
  ],
  8: [
    { x: 32, y: 24, c: BLUE },
    { x: 68, y: 24, c: BLUE },
    { x: 32, y: 54, c: BLUE },
    { x: 68, y: 54, c: BLUE },
    { x: 32, y: 84, c: BLUE },
    { x: 68, y: 84, c: BLUE },
    { x: 32, y: 114, c: BLUE },
    { x: 68, y: 114, c: BLUE },
  ],
  9: [
    { x: 22, y: 30, c: BLUE },
    { x: 50, y: 30, c: BLUE },
    { x: 78, y: 30, c: BLUE },
    { x: 22, y: 68, c: RED },
    { x: 50, y: 68, c: RED },
    { x: 78, y: 68, c: RED },
    { x: 22, y: 106, c: GREEN },
    { x: 50, y: 106, c: GREEN },
    { x: 78, y: 106, c: GREEN },
  ],
};

const radius = (n: number) =>
  n === 1 ? 34 : n === 2 ? 20 : n <= 5 ? 15 : n === 6 ? 14 : n === 7 ? 11.5 : n === 8 ? 12 : 11.5;

export const PinTile: React.FC<{ n: number; width: number; glow?: number }> = ({
  n,
  width,
  glow = 0,
}) => {
  const r = radius(n);
  return (
    <svg
      width={width}
      height={width * 1.36}
      viewBox="-4 -4 108 146"
      style={{
        filter: glow > 0 ? `drop-shadow(0 0 ${18 * glow}px rgba(255,214,0,${glow}))` : undefined,
      }}
    >
      {/* tile back/side for depth */}
      <rect x={0} y={4} width={100} height={136} rx={12} fill="#2f8f5b" />
      <rect x={0} y={0} width={100} height={132} rx={12} fill="#fbf7ec" stroke="#cfc6ad" strokeWidth={2} />
      {layouts[n].map((d, i) => (
        <g key={i}>
          <circle cx={d.x} cy={d.y} r={r} fill={d.c} />
          <circle cx={d.x} cy={d.y} r={r * 0.62} fill="#fbf7ec" />
          <circle cx={d.x} cy={d.y} r={r * 0.32} fill={d.c} />
        </g>
      ))}
    </svg>
  );
};

// ---- Generic tile: id like "5p", "3m", "7s", "1z".."7z" (東南西北白發中) ----
const KANJI_NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];
const HONORS = ["東", "南", "西", "北", "白", "發", "中"];
const FONT_SERIF = '"Noto Serif CJK JP", "Noto Sans CJK JP", serif';
const BAMBOO = "#1b8a4b";

type Stick = { x: number; y: number; c: string };
const sticks: Record<number, Stick[]> = {
  2: [{ x: 50, y: 38, c: BAMBOO }, { x: 50, y: 94, c: BLUE }],
  3: [{ x: 50, y: 38, c: BAMBOO }, { x: 30, y: 94, c: BAMBOO }, { x: 70, y: 94, c: BAMBOO }],
  4: [{ x: 30, y: 38, c: BAMBOO }, { x: 70, y: 38, c: BLUE }, { x: 30, y: 94, c: BLUE }, { x: 70, y: 94, c: BAMBOO }],
  5: [{ x: 26, y: 38, c: BAMBOO }, { x: 74, y: 38, c: BLUE }, { x: 50, y: 66, c: RED }, { x: 26, y: 94, c: BLUE }, { x: 74, y: 94, c: BAMBOO }],
  6: [0, 1, 2].flatMap((i) => [{ x: 24 + i * 26, y: 38, c: BAMBOO }, { x: 24 + i * 26, y: 94, c: BLUE }]),
  7: [{ x: 50, y: 24, c: RED }, ...[0, 1, 2].flatMap((i) => [{ x: 24 + i * 26, y: 68, c: BAMBOO }, { x: 24 + i * 26, y: 110, c: BAMBOO }])],
  8: [0, 1, 2, 3].flatMap((i) => [{ x: 17 + i * 22, y: 38, c: BAMBOO }, { x: 17 + i * 22, y: 94, c: BAMBOO }]),
  9: [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => ({ x: 24 + i * 26, y: 24 + j * 42, c: i === 1 ? RED : BAMBOO }))),
};

const TileFace: React.FC<{ id: string }> = ({ id }) => {
  const n = parseInt(id[0], 10);
  const suit = id[1];
  if (suit === "p") {
    const r = radius(n);
    return (
      <>
        {layouts[n].map((d, i) => (
          <g key={i}>
            <circle cx={d.x} cy={d.y} r={r} fill={d.c} />
            <circle cx={d.x} cy={d.y} r={r * 0.62} fill="#fbf7ec" />
            <circle cx={d.x} cy={d.y} r={r * 0.32} fill={d.c} />
          </g>
        ))}
      </>
    );
  }
  if (suit === "m") {
    return (
      <>
        <text x={50} y={58} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={900} fontSize={46} fill="#111">{KANJI_NUM[n - 1]}</text>
        <text x={50} y={116} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={900} fontSize={48} fill={RED}>萬</text>
      </>
    );
  }
  if (suit === "s") {
    if (n === 1) {
      // original design: one tall bamboo stalk with leaves
      return (
        <g>
          <rect x={42} y={18} width={16} height={96} rx={8} fill={BAMBOO} />
          <rect x={42} y={46} width={16} height={4} fill="#fbf7ec" />
          <rect x={42} y={78} width={16} height={4} fill="#fbf7ec" />
          <path d="M58 46 Q82 30 86 40 Q76 48 58 50 Z" fill={RED} />
          <path d="M42 78 Q18 62 14 72 Q24 80 42 82 Z" fill={RED} />
        </g>
      );
    }
    if (n === 8) {
      // standard 8-sou arrangement: an "M" on top, a "W" below
      const seg = (x1: number, y1: number, x2: number, y2: number, k: number) => {
        const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        const len = Math.hypot(x2 - x1, y2 - y1);
        const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
        return (
          <g key={k} transform={`translate(${cx} ${cy}) rotate(${ang})`}>
            <rect x={-len / 2} y={-6} width={len} height={12} rx={6} fill={BAMBOO} />
            <rect x={-1.5} y={-6} width={3} height={12} fill="#fbf7ec" />
          </g>
        );
      };
      return (
        <>
          {seg(20, 18, 20, 62, 0)}
          {seg(80, 18, 80, 62, 1)}
          {seg(31, 58, 50, 22, 2)}
          {seg(50, 22, 69, 58, 3)}
          {seg(20, 74, 20, 118, 4)}
          {seg(80, 74, 80, 118, 5)}
          {seg(31, 78, 50, 114, 6)}
          {seg(50, 114, 69, 78, 7)}
        </>
      );
    }
    const len = n === 7 || n === 9 ? 32 : 40;
    return (
      <>
        {sticks[n].map((d, i) => (
          <g key={i}>
            <rect x={d.x - 6} y={d.y - len / 2} width={12} height={len} rx={6} fill={d.c} />
            <rect x={d.x - 6} y={d.y - 1.5} width={12} height={3} fill="#fbf7ec" />
          </g>
        ))}
      </>
    );
  }
  // honors
  const h = HONORS[n - 1];
  if (h === "白") {
    return <rect x={20} y={22} width={60} height={88} rx={6} fill="none" stroke="#3b6fc4" strokeWidth={6} />;
  }
  const color = h === "發" ? BAMBOO : h === "中" ? RED : "#111";
  return (
    <text x={50} y={92} textAnchor="middle" fontFamily={FONT_SERIF} fontWeight={900} fontSize={70} fill={color}>{h}</text>
  );
};

const SUIT_LABEL: Record<string, string> = { m: "萬", p: "筒", s: "索" };
export const Tile: React.FC<{ id: string; width: number; glow?: number; dim?: boolean; label?: boolean }> = ({ id, width, glow = 0, dim, label }) => (
  <svg
    width={width}
    height={width * (label ? 1.72 : 1.36)}
    viewBox={label ? "-4 -4 108 182" : "-4 -4 108 146"}
    style={{
      filter: glow > 0 ? `drop-shadow(0 0 ${18 * glow}px rgba(255,214,0,${glow}))` : undefined,
      opacity: dim ? 0.45 : 1,
    }}
  >
    <rect x={0} y={4} width={100} height={136} rx={12} fill="#2f8f5b" />
    <rect x={0} y={0} width={100} height={132} rx={12} fill="#fbf7ec" stroke="#cfc6ad" strokeWidth={2} />
    <TileFace id={id} />
    {label && id[1] !== "z" ? (
      <text x={50} y={172} textAnchor="middle" fontFamily='"Noto Sans CJK JP", sans-serif' fontWeight={900} fontSize={34}
        fill="#fff" stroke="#000" strokeWidth={5} paintOrder="stroke">{`${id[0]}${SUIT_LABEL[id[1]]}`}</text>
    ) : null}
  </svg>
);
