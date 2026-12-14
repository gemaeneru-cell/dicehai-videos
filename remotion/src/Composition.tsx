import React from "react";
import {
  AbsoluteFill,
  Audio,
  staticFile,
  Composition,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PinTile } from "./Tile";

export type QuizProps = {
  hand: number[];
  waits: number[];
  hook: string;
  sub: string;
  answerLabel: string;
  bgm?: string;
};

const FPS = 30;
const QUESTION_END = 9 * FPS; // answer reveal starts at 9s
const TOTAL = 14 * FPS;

const FONT = '"Noto Sans CJK JP", "Noto Sans JP", sans-serif';

const outline = (px: number, color = "#000") =>
  `${px}px ${px}px 0 ${color}, -${px}px ${px}px 0 ${color}, ${px}px -${px}px 0 ${color}, -${px}px -${px}px 0 ${color}, 0 ${px * 1.4}px 0 ${color}, 0 -${px * 1.4}px 0 ${color}, ${px * 1.4}px 0 0 ${color}, -${px * 1.4}px 0 0 ${color}`;

const Background: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "radial-gradient(ellipse at 50% 40%, #1f7a4d 0%, #0f4a2e 55%, #072417 100%)",
    }}
  />
);

const Hand: React.FC<{ hand: number[]; dim: number }> = ({ hand, dim }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tileW = 72;
  return (
    <div style={{ display: "flex", gap: 0, justifyContent: "center", opacity: 1 - dim * 0.55 }}>
      {hand.map((n, i) => {
        const s = spring({ frame: frame - i * 1.5, fps, config: { damping: 12, stiffness: 180 } });
        return (
          <div key={i} style={{ transform: `translateY(${(1 - s) * -120}px)`, opacity: s }}>
            <PinTile n={n} width={tileW} />
          </div>
        );
      })}
    </div>
  );
};

const Countdown: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const secondsLeft = Math.max(0, 7 - Math.floor(frame / fps));
  const local = frame % fps;
  const pop = interpolate(local, [0, 6, fps], [1.35, 1, 0.95], { extrapolateRight: "clamp" });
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
        <div
          style={{
            width: `${progress * 100}%`,
            height: "100%",
            borderRadius: 11,
            background: "linear-gradient(90deg,#ffd600,#ff9100)",
          }}
        />
      </div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 60, color: "#fff", textShadow: outline(4) }}>
        答えはコメントで！
      </div>
    </div>
  );
};

const Answer: React.FC<{ waits: number[]; label: string }> = ({ waits, label }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const head = spring({ frame, fps, config: { damping: 10 } });
  const labelIn = spring({ frame: frame - 12 - waits.length * 4, fps, config: { damping: 9 } });
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 96,
          color: "#ffd600",
          textShadow: outline(6),
          transform: `scale(${head})`,
        }}
      >
        正解は…
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", width: 940 }}>
        {waits.map((n, i) => {
          const s = spring({ frame: frame - 10 - i * 4, fps, config: { damping: 10, stiffness: 200 } });
          const glow = interpolate(Math.sin((frame - i * 4) / 6), [-1, 1], [0.4, 1]);
          return (
            <div key={i} style={{ transform: `scale(${s})` }}>
              <PinTile n={n} width={104} glow={glow} />
            </div>
          );
        })}
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 120,
          color: "#fff",
          textShadow: outline(8, "#c62828"),
          transform: `scale(${labelIn}) rotate(-4deg)`,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 56,
          color: "#fff",
          textShadow: outline(4),
          opacity: interpolate(frame, [40, 50], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        何個言えた？コメントで教えて！
      </div>
    </div>
  );
};

export const QuizVideo: React.FC<QuizProps> = ({ hand, waits, hook, sub, answerLabel, bgm }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hookIn = spring({ frame, fps, config: { damping: 11 } });
  const revealed = frame >= QUESTION_END;
  const dim = interpolate(frame, [QUESTION_END - 6, QUESTION_END], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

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
      <Background />
      {/* Hook text: top area, inside safe zone */}
      <AbsoluteFill style={{ top: 300, alignItems: "center" }}>
        <div
          style={{
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 132,
            color: "#ffd600",
            textShadow: outline(8),
            transform: `scale(${hookIn})`,
            lineHeight: 1.1,
          }}
        >
          {hook}
        </div>
        <div
          style={{
            marginTop: 24,
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 58,
            color: "#fff",
            textShadow: outline(4),
            opacity: interpolate(frame, [8, 16], [0, 1], { extrapolateRight: "clamp" }),
          }}
        >
          {sub}
        </div>
      </AbsoluteFill>

      {/* Hand */}
      <AbsoluteFill style={{ top: 700 }}>
        <Hand hand={hand} dim={dim} />
        <div
          style={{
            marginTop: 26,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 44,
            color: "rgba(255,255,255,0.85)",
          }}
        >
          ※13枚すべて筒子
        </div>
      </AbsoluteFill>

      {/* Countdown, then answer */}
      <Sequence from={Math.round(1.5 * FPS)} durationInFrames={QUESTION_END - Math.round(1.5 * FPS)} layout="none">
        <AbsoluteFill style={{ top: 1010, alignItems: "center" }}>
          <Countdown />
        </AbsoluteFill>
      </Sequence>
      {revealed ? (
        <Sequence from={QUESTION_END} layout="none">
          <AbsoluteFill style={{ top: 960, alignItems: "center" }}>
            <Answer waits={waits} label={answerLabel} />
          </AbsoluteFill>
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

export const MyComposition = () => {
  return (
    <Composition
      id="MachiQuiz"
      component={QuizVideo}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{
        hand: [2, 2, 2, 3, 4, 5, 6, 7, 7, 7, 8, 8, 8],
        waits: [1, 2, 3, 4, 5, 6, 7, 8],
        hook: "これ何待ち？",
        sub: "全部言えたら上級者",
        answerLabel: "八面待ち！",
      }}
    />
  );
};
