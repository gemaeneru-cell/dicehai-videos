import React from "react";
import {
  AbsoluteFill,
  Audio,
  Composition,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Tile } from "./Tile";

export type GenericQuizProps = {
  hook: string;
  sub: string;
  hand: string[]; // tile ids, e.g. "5p"
  winTile?: string; // shown apart from the hand (score problems)
  conditions?: string[]; // shown under the hand
  note?: string;
  discardIndex?: number; // nanikiru: index in hand to mark at reveal
  answerTiles?: string[];
  answerTilesCaption?: string;
  answerMain: string;
  answerDetail?: string[];
  cta: string;
  bgm?: string;
};

const FPS = 30;
const QUESTION_END = 9 * FPS;
const TOTAL = 15 * FPS;
const FONT = '"Noto Sans CJK JP", "Noto Sans JP", sans-serif';

const outline = (px: number, color = "#000") =>
  `${px}px ${px}px 0 ${color}, -${px}px ${px}px 0 ${color}, ${px}px -${px}px 0 ${color}, -${px}px -${px}px 0 ${color}, 0 ${px * 1.4}px 0 ${color}, 0 -${px * 1.4}px 0 ${color}, ${px * 1.4}px 0 0 ${color}, -${px * 1.4}px 0 0 ${color}`;

const Hand: React.FC<{ hand: string[]; winTile?: string; dim: number; discardIndex?: number; revealFrame: number }> = ({
  hand,
  winTile,
  dim,
  discardIndex,
  revealFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const count = hand.length + (winTile ? 1 : 0);
  const tileW = Math.min(72, Math.floor((winTile ? 900 : 940) / count));
  const lift = spring({ frame: frame - revealFrame, fps, config: { damping: 10 } });
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end" }}>
      {hand.map((id, i) => {
        const s = spring({ frame: frame - i * 1.5, fps, config: { damping: 12, stiffness: 180 } });
        const isDiscard = discardIndex === i && frame >= revealFrame;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              transform: `translateY(${(1 - s) * -120 - (isDiscard ? lift * 40 : 0)}px)`,
              opacity: isDiscard ? 1 : s * (1 - dim * 0.55),
            }}
          >
            <Tile id={id} width={tileW} glow={isDiscard ? 1 : 0} />
            {isDiscard ? (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: FONT,
                  fontWeight: 900,
                  fontSize: tileW * 1.2,
                  color: "#ff1744",
                  textShadow: outline(3, "#fff"),
                  transform: `scale(${lift})`,
                }}
              >
                ×
              </div>
            ) : null}
          </div>
        );
      })}
      {winTile ? (
        <div style={{ marginLeft: 22, display: "flex", flexDirection: "column", alignItems: "center", opacity: 1 - dim * 0.55 }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 30, color: "#ffd600", textShadow: outline(2) }}>和了牌</div>
          <Tile id={winTile} width={tileW} glow={0.6} />
        </div>
      ) : null}
    </div>
  );
};

const Countdown: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const secondsLeft = Math.max(0, 7 - Math.floor(frame / fps));
  const pop = interpolate(frame % fps, [0, 6, fps], [1.35, 1, 0.95], { extrapolateRight: "clamp" });
  const progress = interpolate(frame, [0, 7 * fps], [1, 0], { extrapolateRight: "clamp" });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 200,
          color: secondsLeft <= 3 ? "#ff5252" : "#ffffff",
          transform: `scale(${pop})`,
          textShadow: outline(6),
          lineHeight: 1,
        }}
      >
        {secondsLeft}
      </div>
      <div style={{ width: 760, height: 22, borderRadius: 11, background: "rgba(0,0,0,0.45)" }}>
        <div style={{ width: `${progress * 100}%`, height: "100%", borderRadius: 11, background: "linear-gradient(90deg,#ffd600,#ff9100)" }} />
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 60, color: "#fff", textShadow: outline(4) }}>答えはコメントで！</div>
    </div>
  );
};

const Answer: React.FC<GenericQuizProps> = ({ answerTiles, answerTilesCaption, answerMain, answerDetail, cta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 10 } });
  const n = answerTiles?.length ?? 0;
  const mainIn = spring({ frame: frame - 12 - n * 4, fps, config: { damping: 9 } });
  const fade = (start: number) => interpolate(frame, [start, start + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const tileW = n > 8 ? 92 : 104;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 32 }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 96, color: "#ffd600", textShadow: outline(6), transform: `scale(${head})` }}>
        正解は…
      </div>
      {n > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", width: 960 }}>
            {answerTiles!.map((id, i) => {
              const s = spring({ frame: frame - 10 - i * 4, fps, config: { damping: 10, stiffness: 200 } });
              const glow = interpolate(Math.sin((frame - i * 4) / 6), [-1, 1], [0.4, 1]);
              return (
                <div key={i} style={{ transform: `scale(${s})` }}>
                  <Tile id={id} width={tileW} glow={glow} label />
                </div>
              );
            })}
          </div>
          {answerTilesCaption ? (
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 44, color: "#fff", textShadow: outline(3), opacity: fade(20) }}>
              {answerTilesCaption}
            </div>
          ) : null}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: answerMain.length > 12 ? 72 : answerMain.length > 10 ? 82 : answerMain.length > 9 ? 92 : 116,
          whiteSpace: "nowrap",
          color: "#fff",
          textShadow: outline(8, "#c62828"),
          transform: `scale(${mainIn}) rotate(-3deg)`,
          textAlign: "center",
          lineHeight: 1.15,
        }}
      >
        {answerMain}
      </div>
      {answerDetail?.map((line, i) => (
        <div key={i} style={{ fontFamily: FONT, fontWeight: 700, fontSize: 44, color: "#fff", textShadow: outline(3), opacity: fade(28 + i * 8), maxWidth: 980, textAlign: "center" }}>
          {line}
        </div>
      ))}
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 54, color: "#ffd600", textShadow: outline(4), opacity: fade(60) }}>{cta}</div>
    </div>
  );
};

export const GenericQuizV1: React.FC<GenericQuizProps> = (props) => {
  const { hook, sub, hand, winTile, conditions, note, discardIndex, bgm } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hookIn = spring({ frame, fps, config: { damping: 11 } });
  const dim = interpolate(frame, [QUESTION_END - 6, QUESTION_END], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hasCond = (conditions?.length ?? 0) > 0;
  return (
    <AbsoluteFill>
      {bgm ? <Audio src={staticFile(bgm)} volume={(f) => (f > QUESTION_END ? 0.25 : 0.4)} /> : null}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Sequence key={i} from={Math.round(1.5 * FPS) + i * FPS} durationInFrames={10}>
          <Audio src={staticFile("tick.wav")} volume={i >= 4 ? 0.9 : 0.55} />
        </Sequence>
      ))}
      <Sequence from={QUESTION_END}>
        <Audio src={staticFile("ding.wav")} volume={0.9} />
      </Sequence>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1f7a4d 0%, #0f4a2e 55%, #072417 100%)" }} />

      <AbsoluteFill style={{ top: hasCond ? 240 : 300, alignItems: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 132, color: "#ffd600", textShadow: outline(8), transform: `scale(${hookIn})`, lineHeight: 1.1 }}>
          {hook}
        </div>
        <div style={{ marginTop: 20, fontFamily: FONT, fontWeight: 900, fontSize: 58, color: "#fff", textShadow: outline(4), opacity: interpolate(frame, [8, 16], [0, 1], { extrapolateRight: "clamp" }) }}>
          {sub}
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{ top: hasCond ? 590 : 700 }}>
        <Hand hand={hand} winTile={winTile} dim={dim} discardIndex={discardIndex} revealFrame={QUESTION_END + 8} />
        {hasCond ? (
          <div style={{ marginTop: 22, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", padding: "0 80px", opacity: 1 - dim * 0.5 }}>
            {conditions!.map((c, i) => (
              <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#0f4a2e", background: "#fbf7ec", borderRadius: 14, padding: "6px 18px" }}>
                {c}
              </div>
            ))}
          </div>
        ) : null}
        {note ? (
          <div style={{ marginTop: 22, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "rgba(255,255,255,0.85)" }}>{note}</div>
        ) : null}
      </AbsoluteFill>

      <Sequence from={Math.round(1.5 * FPS)} durationInFrames={QUESTION_END - Math.round(1.5 * FPS)} layout="none">
        <AbsoluteFill style={{ top: 1010, alignItems: "center" }}>
          <Countdown />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={QUESTION_END} layout="none">
        <AbsoluteFill style={{ top: hasCond ? 900 : 960, alignItems: "center" }}>
          <Answer {...props} />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};


const HandV2: React.FC<{ hand: string[]; winTile?: string; dim: number; discardIndex?: number; revealFrame: number }> = ({
  hand, winTile, dim, discardIndex, revealFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tileW = 118;
  const rows = [hand.slice(0, 7), hand.slice(7)];
  const lift = spring({ frame: frame - revealFrame, fps, config: { damping: 10 } });
  // gentle breathing instead of an entrance: the hand is fully visible from frame 0
  const breathe = 1 + Math.sin(frame / 9) * 0.012 * (1 - dim);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, transform: `scale(${breathe})` }}>
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", alignItems: "flex-end", gap: 4 }}>
          {row.map((id, j) => {
            const i = r * 7 + j;
            const isDiscard = discardIndex === i && frame >= revealFrame;
            return (
              <div key={i} style={{ position: "relative", opacity: isDiscard ? 1 : 1 - dim * 0.55, transform: `translateY(${isDiscard ? -lift * 34 : 0}px)` }}>
                <Tile id={id} width={tileW} glow={isDiscard ? 1 : 0} label />
                {isDiscard ? (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
                    fontFamily: FONT, fontWeight: 900, fontSize: tileW * 1.2, color: "#ff1744", textShadow: outline(3, "#fff"), transform: `scale(${lift})` }}>×</div>
                ) : null}
              </div>
            );
          })}
          {r === 1 && winTile ? (
            <div style={{ marginLeft: 26, display: "flex", flexDirection: "column", alignItems: "center", opacity: 1 - dim * 0.55 }}>
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, color: "#ffd600", textShadow: outline(2) }}>和了牌</div>
              <Tile id={winTile} width={tileW} glow={0.7} label />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
};

export const GenericQuiz: React.FC<GenericQuizProps> = (props) => {
  const { hook, sub, hand, winTile, conditions, note, discardIndex, bgm } = props;
  const frame = useCurrentFrame();
  const dim = interpolate(frame, [QUESTION_END - 6, QUESTION_END], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const hasCond = (conditions?.length ?? 0) > 0;
  const subPulse = 1 + Math.max(0, Math.sin(frame / 7)) * 0.04;
  return (
    <AbsoluteFill>
      {bgm ? <Audio src={staticFile(bgm)} volume={(f) => (f > QUESTION_END ? 0.25 : 0.4)} /> : null}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <Sequence key={i} from={Math.round(1.5 * FPS) + i * FPS} durationInFrames={10}>
          <Audio src={staticFile("tick.wav")} volume={i >= 4 ? 0.9 : 0.55} />
        </Sequence>
      ))}
      <Sequence from={QUESTION_END}>
        <Audio src={staticFile("ding.wav")} volume={0.9} />
      </Sequence>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #1f7a4d 0%, #0f4a2e 55%, #072417 100%)" }} />

      {/* Hook: visible at frame 0 */}
      <AbsoluteFill style={{ top: 190, alignItems: "center" }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 150, color: "#ffd600", textShadow: outline(9), lineHeight: 1.05 }}>{hook}</div>
        <div style={{ marginTop: 18, fontFamily: FONT, fontWeight: 900, fontSize: 64, color: "#fff", background: "#c62828",
          padding: "6px 28px", borderRadius: 16, transform: `scale(${subPulse}) rotate(-2deg)` }}>{sub}</div>
      </AbsoluteFill>

      <AbsoluteFill style={{ top: 520 }}>
        <HandV2 hand={hand} winTile={winTile} dim={dim} discardIndex={discardIndex} revealFrame={QUESTION_END + 8} />
        {hasCond ? (
          <div style={{ marginTop: 24, display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", padding: "0 60px", opacity: 1 - dim * 0.5 }}>
            {conditions!.map((c, i) => (
              <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40, color: "#0f4a2e", background: "#fbf7ec", borderRadius: 12, padding: "4px 14px" }}>{c}</div>
            ))}
          </div>
        ) : null}
        {note ? <div style={{ marginTop: 20, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "rgba(255,255,255,0.85)" }}>{note}</div> : null}
      </AbsoluteFill>

      <Sequence from={Math.round(1.5 * FPS)} durationInFrames={QUESTION_END - Math.round(1.5 * FPS)} layout="none">
        <AbsoluteFill style={{ top: hasCond ? (conditions!.length > 4 ? 1230 : 1180) : 1130, alignItems: "center" }}>
          <Countdown />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={QUESTION_END} layout="none">
        <AbsoluteFill style={{ top: hasCond ? (conditions!.length > 4 ? 1150 : 1090) : 1060, alignItems: "center" }}>
          <Answer {...props} />
        </AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};

export const GenericQuizComposition = () => (
  <>
  <Composition
    id="QuizV2"
    component={GenericQuiz}
    durationInFrames={TOTAL}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{ hook: "これ何待ち？", sub: "3秒で言えたら上級者", hand: ["2p","2p","2p","3p","4p","5p","6p","7p","7p","7p","8p","8p","8p"], answerMain: "八面待ち！", cta: "何個言えた？" }}
  />
  <Composition
    id="Quiz"
    component={GenericQuizV1}
    durationInFrames={TOTAL}
    fps={FPS}
    width={1080}
    height={1920}
    defaultProps={{
      hook: "これ何待ち？",
      sub: "全部言えたら上級者",
      hand: ["2p", "2p", "2p", "3p", "4p", "5p", "6p", "7p", "7p", "7p", "8p", "8p", "8p"],
      note: "※13枚すべて筒子",
      answerTiles: ["1p", "2p", "3p", "4p", "5p", "6p", "7p", "8p"],
      answerMain: "八面待ち！",
      cta: "何個言えた？コメントで教えて！",
    }}
  />
  </>
);
