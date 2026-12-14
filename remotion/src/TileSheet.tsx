import React from "react";
import { AbsoluteFill } from "remotion";
import { Tile } from "./Tile";
const rows = ["m", "p", "s"].map((s) => [1,2,3,4,5,6,7,8,9].map((n) => `${n}${s}`)).concat([[1,2,3,4,5,6,7].map((n) => `${n}z`)]);
export const TileSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "#0f4a2e", padding: 30, gap: 20 }}>
    {rows.map((r, i) => (<div key={i} style={{ display: "flex", gap: 8 }}>{r.map((id) => <Tile key={id} id={id} width={100} />)}</div>))}
  </AbsoluteFill>
);
