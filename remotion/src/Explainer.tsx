import React from "react";
import {
  AbsoluteFill, Audio, Img, Composition, Sequence, staticFile, useCurrentFrame, interpolate, spring, useVideoConfig,
  CalculateMetadataFunction,
} from "remotion";
import { Tile } from "./Tile";

// 横長の解説動画（1920x1080）。public/<dir>/script.json（synth.py が作る）を読んで並べる。
const FPS = 30;
const GAP = 8; // 台詞の間（フレーム）
const LEAD = 12; // 場面の頭
const TAIL = 18; // 場面の終わり
const COUNT = 5 * FPS; // 考える時間
const FONT = '"Noto Sans CJK JP", sans-serif';

type Line = { who: "M" | "Z"; sub: string; audio: string; dur: number; reveal?: number; hl?: number | string; hlCell?: [number, number]; countdown?: boolean };
type HandSpec = { groups: string[][]; melds?: string[][]; win?: string; chips?: string[] };
type Scene = {
  type: "hand" | "title" | "table" | "steps" | "calc" | "opening" | "ending"; minSec?: number; title: string; sub?: string; hand?: HandSpec;
  header?: string[]; rows?: string[][]; items?: string[]; hlRows?: (number | string | null)[]; countdown?: boolean; lines: Line[];
};
type Script = { scenes: Scene[] };
export type ExplainerProps = { dir: string; script?: Script };

const lineFrames = (l: Line) => Math.ceil(l.dur * FPS) + GAP + (l.countdown ? COUNT : 0);
const sceneFrames = (s: Scene) => Math.max(LEAD + s.lines.reduce((a, l) => a + lineFrames(l), 0) + TAIL, Math.round((s.minSec ?? 0) * FPS));

const WHO = {
  M: { name: "めたん", color: "#e0578b" },
  Z: { name: "ずんだもん", color: "#5cb84a" },
};

const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #17553a 0%, #0c3424 60%, #07241a 100%)" }} />
);

const Title: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: 40, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 64, color: "#fff", background: "rgba(0,0,0,0.35)",
      padding: "10px 44px", borderRadius: 18, borderLeft: "12px solid #f2c230" }}>{text}</div>
  </div>
);

const HandView: React.FC<{ hand: HandSpec; w: number; hl?: number | string }> = ({ hand, w, hl }) => {
  const frame = useCurrentFrame();
  const pulse = 0.55 + 0.45 * Math.sin(frame / 6);
  const group = (g: string[], key: string, on: boolean) => (
    <div key={key} style={{ display: "flex", transform: on ? "translateY(-14px)" : undefined }}>
      {g.map((t, i) => <Tile key={i} id={t} width={w} glow={on ? pulse : 0} label />)}
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: w * 0.22, justifyContent: "center" }}>
      {hand.groups.map((g, i) => group(g, "g" + i, hl === i))}
      {hand.melds?.map((g, i) => (
        <div key={"m" + i} style={{ marginLeft: w * 0.3, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: w * 0.34, color: "#ffd75e" }}>ポン</div>
          {group(g, "mm" + i, hl === "meld")}
        </div>
      ))}
      {hand.win ? (
        <div style={{ marginLeft: w * 0.5, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: w * 0.34, color: "#ffd75e" }}>あがり牌</div>
          <Tile id={hand.win} width={w} label />
        </div>
      ) : null}
    </div>
  );
};

const Chips: React.FC<{ chips?: string[] }> = ({ chips }) => (
  <div style={{ display: "flex", gap: 18, justifyContent: "center", marginTop: 34 }}>
    {(chips || []).map((c) => (
      <div key={c} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#0c3424", background: "#f4efe0",
        padding: "6px 26px", borderRadius: 40 }}>{c}</div>
    ))}
  </div>
);

const Appear: React.FC<{ on: boolean; children: React.ReactNode; since: number }> = ({ on, children, since }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = on ? spring({ frame: frame - since, fps, config: { damping: 18 } }) : 0;
  return <div style={{ opacity: t, transform: `translateX(${(1 - t) * 40}px)` }}>{children}</div>;
};

// 台詞ごとの状態（reveal 等）を、その状態になったフレームとともに返す
function stateAt(scene: Scene, frame: number) {
  let t = LEAD, cur: Line = scene.lines[0], idx = 0;
  const firstSeen: Record<number, number> = {};
  for (let i = 0; i < scene.lines.length; i++) {
    const l = scene.lines[i];
    if (frame >= t || i === 0) {
      cur = l; idx = i;
      const r = l.reveal ?? 0;
      for (let k = 0; k < r; k++) if (firstSeen[k] === undefined) firstSeen[k] = i === 0 ? 0 : t;
    }
    t += lineFrames(l);
  }
  return { cur, idx, firstSeen };
}

const SceneView: React.FC<{ scene: Scene; dir: string }> = ({ scene, dir }) => {
  const frame = useCurrentFrame();
  const { cur, firstSeen } = stateAt(scene, frame);
  const reveal = cur.reveal ?? 0;

  // 台詞の開始フレーム
  const starts: number[] = [];
  let t = LEAD;
  for (const l of scene.lines) { starts.push(t); t += lineFrames(l); }

  let body: React.ReactNode = null;
  if (scene.type === "title") {
    body = (
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 30, paddingBottom: 120 }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 120, color: "#fff", textShadow: "0 6px 0 #000" }}>{scene.title}</div>
        {scene.sub ? <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, color: "#ffd75e", maxWidth: 1600, textAlign: "center" }}>{scene.sub}</div> : null}
      </AbsoluteFill>
    );
  } else if (scene.type === "opening") {
    const { fps } = { fps: FPS };
    const a = spring({ frame, fps, config: { damping: 12 } });
    const b = spring({ frame: frame - 10, fps, config: { damping: 16 } });
    body = (
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", gap: 26, paddingBottom: 150 }}>
        <Sequence durationInFrames={60}><Audio src={staticFile("ding.wav")} volume={0.5} /></Sequence>
        <div style={{ display: "flex", alignItems: "center", gap: 40, transform: `scale(${0.6 + 0.4 * a})`, opacity: a }}>
          <Img src={staticFile("channel_icon.png")} style={{ width: 210, height: 210, borderRadius: 110, border: "6px solid #f2c230" }} />
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 130, color: "#fff", textShadow: "0 6px 0 #000" }}>ダイスと牌</div>
        </div>
        <div style={{ opacity: b, transform: `translateY(${(1 - b) * 30}px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 70, color: "#07241a", background: "#f2c230", padding: "6px 40px", borderRadius: 14 }}>{scene.title}</div>
          {scene.sub ? <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 60, color: "#fff" }}>{scene.sub}</div> : null}
        </div>
      </AbsoluteFill>
    );
  } else if (scene.type === "ending") {
    body = (
      <>
        <div style={{ position: "absolute", top: 60, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontWeight: 900, fontSize: 60, color: "#fff" }}>
          ご視聴ありがとうございました
        </div>
        {/* YouTubeの終了画面要素（動画・登録ボタン）を置く場所 */}
        <div style={{ position: "absolute", left: 150, top: 230, width: 880, height: 495, borderRadius: 20, border: "4px dashed rgba(255,255,255,0.35)",
          display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 24, boxSizing: "border-box" }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#ffd75e" }}>{scene.title}</div>
        </div>
        <div style={{ position: "absolute", left: 1180, top: 300, width: 590, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Img src={staticFile("channel_icon.png")} style={{ width: 300, height: 300, borderRadius: 160, border: "6px solid #f2c230" }} />
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 46, color: "#fff", textAlign: "center" }}>チャンネル登録<br />よろしくお願いします</div>
        </div>
      </>
    );
  } else if (scene.type === "hand") {
    const cdIdx = scene.lines.findIndex((l) => l.countdown);
    let count: number | null = null;
    if (cdIdx >= 0) {
      const cs = starts[cdIdx] + Math.ceil(scene.lines[cdIdx].dur * FPS) + GAP;
      if (frame >= cs && frame < cs + COUNT) count = 5 - Math.floor((frame - cs) / FPS);
    }
    body = (
      <>
        <Title text={scene.title} />
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", flexDirection: "column", paddingBottom: 120 }}>
          <HandView hand={scene.hand!} w={scene.hand!.melds ? 100 : 108} />
          <Chips chips={scene.hand!.chips} />
        </AbsoluteFill>
        {count !== null ? (
          <div style={{ position: "absolute", right: 90, top: 170, width: 170, height: 170, borderRadius: 100, background: "#f2c230",
            display: "flex", justifyContent: "center", alignItems: "center", fontFamily: FONT, fontWeight: 900, fontSize: 110, color: "#07241a" }}>{count}</div>
        ) : null}
      </>
    );
  } else if (scene.type === "steps") {
    body = (
      <>
        <Title text={scene.title} />
        <div style={{ position: "absolute", top: 210, left: 220, right: 220, display: "flex", flexDirection: "column", gap: scene.items!.length > 4 ? 18 : 26 }}>
          {scene.items!.map((it, i) => (
            <Appear key={i} on={i < reveal} since={firstSeen[i] ?? 0}>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: scene.items!.length > 4 ? 56 : 62, color: "#fff",
                background: "rgba(255,255,255,0.08)", borderRadius: 16, padding: scene.items!.length > 4 ? "8px 34px" : "14px 34px", borderLeft: "10px solid #5cb84a" }}>{it}</div>
            </Appear>
          ))}
        </div>
      </>
    );
  } else if (scene.type === "table") {
    const cols = scene.header!.length;
    const cell = (txt: string, r: number, c: number, head = false) => {
      const hot = cur.hlCell && cur.hlCell[0] === r && cur.hlCell[1] === c;
      return (
        <div key={c} style={{ flex: c === 0 ? 1.1 : 1, fontFamily: FONT, fontWeight: 900, fontSize: head ? 44 : 58, textAlign: "center",
          color: head ? "#ffd75e" : hot ? "#07241a" : "#fff", background: hot ? "#f2c230" : head ? "rgba(0,0,0,0.3)" : "rgba(255,255,255,0.08)",
          padding: "18px 10px", borderRadius: 12 }}>{txt}</div>
      );
    };
    body = (
      <>
        <Title text={scene.title} />
        <div style={{ position: "absolute", top: 200, left: 200, right: 200, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 14 }}>{scene.header!.map((h, c) => cell(h, -1, c, true))}</div>
          {scene.rows!.map((row, r) => (
            <Appear key={r} on={r < reveal} since={firstSeen[r] ?? 0}>
              <div style={{ display: "flex", gap: 14 }}>{row.slice(0, cols).map((x, c) => cell(x, r, c))}</div>
            </Appear>
          ))}
        </div>
      </>
    );
  } else if (scene.type === "calc") {
    const rows = scene.rows!;
    body = (
      <>
        <Title text={scene.title} />
        <div style={{ position: "absolute", top: 170, left: 0, right: 0 }}>
          <HandView hand={{ ...scene.hand!, chips: undefined }} w={64} hl={cur.hl} />
        </div>
        <div style={{ position: "absolute", top: 382, left: 360, right: 360, display: "flex", flexDirection: "column", gap: 8 }}>
          {rows.map((row, i) => {
            const last = i === rows.length - 1;
            return (
              <Appear key={i} on={i < reveal} since={firstSeen[i] ?? 0}>
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT, fontWeight: 900,
                  fontSize: last ? 50 : 44, color: last ? "#07241a" : "#fff", background: last ? "#f2c230" : "rgba(255,255,255,0.08)",
                  borderRadius: 12, padding: last ? "10px 30px" : "6px 30px", marginTop: last ? 8 : 0, lineHeight: 1.25 }}>
                  <span>{row[0]}</span><span>{row[1]}</span>
                </div>
              </Appear>
            );
          })}
        </div>
      </>
    );
  }

  // 字幕
  const who = WHO[cur.who];
  const len = cur.sub.length;
  const fs = len > 44 ? 42 : len > 34 ? 46 : 50;
  return (
    <AbsoluteFill>
      {body}
      <div style={{ position: "absolute", left: 60, right: 60, bottom: 40, minHeight: 150, background: "rgba(0,0,0,0.62)",
        borderRadius: 22, border: `4px solid ${who.color}`, display: "flex", alignItems: "center", padding: "18px 36px", gap: 30 }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, color: "#fff", background: who.color, borderRadius: 14,
          padding: "8px 18px", whiteSpace: "nowrap" }}>{who.name}</div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: fs, color: "#fff", lineHeight: 1.35 }}>{cur.sub}</div>
      </div>
      {scene.lines.map((l, i) => (
        <Sequence key={i} from={starts[i]} durationInFrames={Math.ceil(l.dur * FPS) + 2}>
          <Audio src={staticFile(`${dir}/${l.audio}`)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const Explainer: React.FC<ExplainerProps> = ({ dir, script }) => {

  if (!script) return <Bg />;
  let t = 0;
  const total = script.scenes.reduce((a, s) => a + sceneFrames(s), 0);
  return (
    <AbsoluteFill>
      <Bg />
      {script.scenes.map((s, i) => {
        const from = t; const d = sceneFrames(s); t += d;
        return (
          <Sequence key={i} from={from} durationInFrames={d}>
            <SceneView scene={s} dir={dir} />
          </Sequence>
        );
      })}
      <Audio src={staticFile("bgm.mp3")} loop volume={(f) => interpolate(f, [0, 30, total - 45, total], [0, 0.05, 0.05, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      <div style={{ position: "absolute", top: 18, right: 26, fontFamily: FONT, fontSize: 22, color: "rgba(255,255,255,0.55)" }}>
        VOICEVOX:四国めたん / VOICEVOX:ずんだもん
      </div>
      <div style={{ position: "absolute", top: 18, left: 26, fontFamily: FONT, fontWeight: 900, fontSize: 26, color: "rgba(255,255,255,0.6)" }}>
        ダイスと牌
      </div>
    </AbsoluteFill>
  );
};

const calc: CalculateMetadataFunction<ExplainerProps> = async ({ props }) => {
  const res = await fetch(staticFile(`${props.dir}/script.json`));
  const script = (await res.json()) as Script;
  const total = script.scenes.reduce((a, s) => a + sceneFrames(s), 0);
  return { durationInFrames: total, props: { ...props, script } };
};

export const ExplainerComposition = () => (
  <Composition id="Explainer" component={Explainer} durationInFrames={300} fps={FPS} width={1920} height={1080}
    defaultProps={{ dir: "longform/fu01" } as ExplainerProps} calculateMetadata={calc} />
);
