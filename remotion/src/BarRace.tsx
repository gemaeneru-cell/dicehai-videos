import React, { useEffect, useState } from "react";
import {
  AbsoluteFill, Audio, Composition, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";

type Day = { label: string; date: string; v: Record<string, number> };
type Data = { players: string[]; days: Day[] };
export type BarRaceProps = {
  dataFile: string; title: string; subtitle: string; unit: string; decimals: number;
  note: string; topN: number; bgm?: string;
};

const FPS = 30;
const INTRO = 1.5 * FPS; // hold the first day
const OUTRO = 5 * FPS; // hold the final standings
const RACE = 42 * FPS;
const TOTAL = INTRO + RACE + OUTRO;
const FONT = '"Noto Sans CJK JP", "Noto Sans JP", sans-serif';
const PALETTE = ["#ff5a5f", "#ffb400", "#00a699", "#5b8def", "#9b5de5", "#f15bb5", "#00bbf9", "#00f5d4", "#fee440",
  "#fb5607", "#8ac926", "#ff006e", "#3a86ff", "#e76f51", "#2a9d8f", "#e9c46a", "#b5179e", "#4cc9f0", "#90be6d",
  "#f94144", "#577590", "#43aa8b", "#f8961e", "#c77dff"];

const colorOf = (players: string[], p: string) => PALETTE[players.indexOf(p) % PALETTE.length];

export const BarRace: React.FC<BarRaceProps> = ({ dataFile, title, subtitle, unit, decimals, note, topN, bgm }) => {
  const [data, setData] = useState<Data | null>(null);
  const [handle] = useState(() => delayRender("load data"));
  useEffect(() => {
    fetch(staticFile(dataFile)).then((r) => r.json()).then((d) => { setData(d); continueRender(handle); });
  }, [dataFile, handle]);
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  if (!data) return null;

  const n = data.days.length;
  const pos = interpolate(frame, [INTRO, INTRO + RACE], [0, n - 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const i0 = Math.floor(pos), i1 = Math.min(n - 1, i0 + 1), f = pos - i0;
  const d0 = data.days[i0], d1 = data.days[i1];
  const val = (p: string) => d0.v[p] + (d1.v[p] - d0.v[p]) * f;
  const rankAt = (d: Day) => {
    const order = [...data.players].sort((a, b) => d.v[b] - d.v[a] || a.localeCompare(b, "ja"));
    return Object.fromEntries(order.map((p, i) => [p, i]));
  };
  const r0 = rankAt(d0), r1 = rankAt(d1);
  const shown = data.players.filter((p) => Math.min(r0[p], r1[p]) < topN + 1);
  const maxV = Math.max(1, ...data.players.map(val));
  const ROW = 92, TOP = 360, LEFT = 330, BARMAX = width - LEFT - (decimals > 0 ? 250 : 160);
  const ended = frame >= INTRO + RACE;
  const outro = interpolate(frame, [INTRO + RACE, INTRO + RACE + 15], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const cur = f < 0.5 ? d0 : d1;
  const leader = [...data.players].sort((a, b) => cur.v[b] - cur.v[a])[0];

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg,#101418 0%,#0b1d14 100%)" }}>
      {bgm ? <Audio src={staticFile(bgm)} loop volume={0.35} /> : null}
      <div style={{ position: "absolute", top: 120, left: 60, right: 60 }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: Math.min(66, Math.floor(960 / title.length)), color: "#ffd600", lineHeight: 1.1, whiteSpace: "nowrap" }}>{title}</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "#fff", marginTop: 12 }}>{subtitle}</div>
      </div>
      {shown.map((p) => {
        const r = r0[p] + (r1[p] - r0[p]) * f;
        const v = val(p);
        const disp = 1 + data.players.filter((q) => cur.v[q] > cur.v[p]).length; // ties share a rank
        const opacity = interpolate(r, [topN - 1, topN], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) * (v > 0 ? 1 : 0);
        const w = Math.max(6, (v / maxV) * BARMAX);
        return (
          <div key={p} style={{ position: "absolute", top: TOP + r * ROW, left: 0, right: 0, height: ROW - 18, opacity }}>
            <div style={{ position: "absolute", left: 40, width: 60, textAlign: "right", fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#9aa", lineHeight: `${ROW - 18}px` }}>{disp}</div>
            <div style={{ position: "absolute", left: 110, width: LEFT - 125, textAlign: "right", fontFamily: FONT, fontWeight: 900, fontSize: p.length >= 5 ? 34 : 40, color: "#fff", lineHeight: `${ROW - 18}px`, whiteSpace: "nowrap" }}>{p}</div>
            <div style={{ position: "absolute", left: LEFT, width: w, height: ROW - 18, borderRadius: 10, background: colorOf(data.players, p) }} />
            <div style={{ position: "absolute", left: LEFT + w + 16, fontFamily: FONT, fontWeight: 900, fontSize: 42, color: "#fff", lineHeight: `${ROW - 18}px` }}>
              {v.toFixed(decimals)}{unit}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 60, top: TOP + topN * ROW + 20, textAlign: "right", opacity: 1 - outro }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 110, color: "rgba(255,255,255,0.9)" }}>{cur.label}</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 36, color: "#9aa" }}>{cur.date} 時点</div>
      </div>
      {ended ? (
        <div style={{ position: "absolute", left: 60, right: 60, top: TOP + topN * ROW + 40, opacity: outro, fontFamily: FONT, fontWeight: 900, fontSize: 56, color: "#ffd600" }}>
          通算1位は {leader}！
          <div style={{ fontSize: 40, color: "#fff", marginTop: 10 }}>あなたの推しは何位？コメントで👇</div>
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 40, right: 40, bottom: 60, fontFamily: FONT, fontSize: 26, color: "#8a9a92" }}>{note}</div>
    </AbsoluteFill>
  );
};

export const BarRaceComposition = () => (
  <Composition
    id="BarRace"
    component={BarRace}
    durationInFrames={TOTAL}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{
      dataFile: "mleague_firsts.json",
      title: "Mリーグ 歴代1着回数ランキング",
      subtitle: "レギュラーシーズン通算（2018-19〜2025-26）",
      unit: "回", decimals: 0, topN: 10, bgm: "bgm.mp3",
      note: "出典：M.LEAGUE公式サイトの全試合結果（レギュラーシーズン）を集計",
    }}
  />
);
