import React from "react";
import { AbsoluteFill } from "remotion";
import { PinTile } from "./Tile";
const FONT = '"Noto Sans CJK JP", sans-serif';
export const ChannelIcon: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #22874f 0%, #0d4429 70%)", alignItems: "center", justifyContent: "center" }}>
    <div style={{ display: "flex", gap: 10, transform: "translate(-50px, 20px)" }}>
      <div style={{ transform: "rotate(-10deg) translateY(20px)" }}><PinTile n={1} width={250} /></div>
      <div style={{ transform: "rotate(8deg)" }}><PinTile n={9} width={250} /></div>
    </div>
    <div style={{ position: "absolute", right: 115, top: 70, fontFamily: FONT, fontWeight: 900, fontSize: 260, color: "#ffd600",
      textShadow: "8px 8px 0 #000,-8px 8px 0 #000,8px -8px 0 #000,-8px -8px 0 #000", transform: "rotate(12deg)" }}>?</div>
  </AbsoluteFill>
);
