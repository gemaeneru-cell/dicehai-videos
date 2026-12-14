import React from "react";
import { AbsoluteFill } from "remotion";
import { PinTile } from "./Tile";
const FONT = '"Noto Sans CJK JP", sans-serif';
const ol = (p: number) => `${p}px ${p}px 0 #000,-${p}px ${p}px 0 #000,${p}px -${p}px 0 #000,-${p}px -${p}px 0 #000`;
// 2560x1440; text kept inside the 1546x423 centre safe area (all devices)
export const ChannelBanner: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, #22874f 0%, #0d4429 75%)", alignItems: "center", justifyContent: "center" }}>
    <div style={{ position: "absolute", left: 560, top: 560, transform: "rotate(-12deg)" }}><PinTile n={1} width={150} /></div>
    <div style={{ position: "absolute", right: 560, top: 580, transform: "rotate(10deg)" }}><PinTile n={9} width={150} /></div>
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 170, color: "#ffd600", textShadow: ol(9), lineHeight: 1.05 }}>ダイスと牌</div>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 64, color: "#fff", textShadow: ol(5), marginTop: 18 }}>毎日1問！麻雀「何待ち？」クイズ</div>
    </div>
  </AbsoluteFill>
);
