# Mリーグ データ推移動画

- データ取得: `curl https://m-league.jp/<YYYY>-season/` を html/ に保存（2018〜2025）→ `python3 parse.py` で games.json（全試合の着順・ポイント）
- 照合: parse.py がチーム合計・試合数を公式のチーム成績表と突き合わせる（レギュラーシーズン）。
  セミファイナル/ファイナルは前ステージのポイント持ち越しがあるため一致しないのが正常。
- ペナルティ（個人成績にも含まれる -20pt）: 2019 沢崎誠 / 2021 魚谷侑未（2022/01/03） / 2024 多井隆晴 / 2024 鈴木大介
- 動画: remotion の `BarRace`（public/mleague_firsts.json, public/mleague_points.json）
