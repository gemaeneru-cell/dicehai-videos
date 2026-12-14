# ダイスと牌：週次自動制作の手順書

毎週土曜に、翌週（月〜日）の麻雀クイズShorts 7本を作り、Metricoolに17:30で予約する。
この手順は前回の作業内容を知らない新しいセッションでも、そのまま実行できるように書いてある。

## 固定情報
- Metricool ブランドID（blogId）: `8530594`、タイムゾーン `Asia/Tokyo`
- 投稿先: YouTube と TikTok（同じ投稿に両方）
- 投稿時刻: 毎日 17:30（Metricool側のYouTubeアップロード上限が日本時間17時にリセットされるため、それより前にしない）
- 曜日ごとの種類: 月 点数 / 火 何待ち / 水 点数 / 木 何待ち / 金 点数 / 土 何切る / 日 何待ち（`pipeline/make_week.py` の `SLOTS`）
- 動画の置き場: このリポジトリの `media` ブランチ（毎週強制上書き）。コードと出題履歴は `pipeline` ブランチ

## 手順
1. リポジトリを取得する（`pipeline` ブランチ）
   ```
   git clone --depth 1 -b pipeline https://github.com/gemaeneru-cell/dicehai-videos /home/claude/dicehai-videos
   ```
2. 依存を入れる
   ```
   pip install --break-system-packages mahjong
   cd /home/claude/dicehai-videos/remotion && npm ci
   ```
3. 翌週分を作る（問題生成 → 答えの再計算チェック → 書き出し → 音量調整）。最後に `START=YYYY-MM-DD` が出る
   ```
   cd /home/claude/dicehai-videos && python3 pipeline/make_week.py --start auto
   ```
   どこかで例外が出たら、そこで止めて内容を報告する（チェックに通らない動画は予約しない）。
4. 予約の重複を確認する: Metricool の `getScheduledPosts`（blogId 8530594、その週の月曜0:00〜日曜23:59、Asia/Tokyo）。
   すでに17:30の投稿がある日は、その日を飛ばす。
5. 動画を公開URLに置く
   ```
   bash pipeline/publish_media.sh build/<START>
   ```
   出力された `https://raw.githubusercontent.com/.../media/<日付>.mp4` を使う。
6. `build/<START>/manifest.json` の各行について、Metricool `createScheduledPost` で予約する:
   - `date`: `<date>T17:30:00+09:00`
   - `info`:
     ```json
     {"autoPublish":true,"descendants":[],"draft":false,"firstCommentText":"<firstComment>","hasNotReadNotes":false,
      "media":["<raw URL>"],"mediaAltText":[],"providers":[{"network":"tiktok"},{"network":"youtube"}],
      "publicationDate":{"dateTime":"<date>T17:30:00","timezone":"Asia/Tokyo"},"shortener":false,"smartLinkData":{"ids":[]},
      "text":"<description>",
      "youtubeData":{"title":"<title>","type":"video","privacy":"public","madeForKids":false},
      "tiktokData":{"privacyOption":"PUBLIC_TO_EVERYONE","photoCoverIndex":0,"title":"<title>"}}
     ```
   - 返ってきた `media` が `https://static.metricool.com/` で始まれば取り込み成功。そうでなければ報告する。
7. `getScheduledPosts` で7本（飛ばした日を除く）が17:30で入っていることを確認する。
8. 出題履歴を保存する
   ```
   cd /home/claude/dicehai-videos && git add pipeline/history.json && git commit -m "Record problems used for week of <START>" && git push origin pipeline
   ```
9. 結果を報告する: 日付・種類・タイトル・正解の表と、失敗や飛ばした日があればその理由。

## 中身の場所
- `pipeline/mjlib.py` 問題生成と答えの計算（待ち・受け入れ枚数・点数は `mahjong` ライブラリで計算）
- `pipeline/make_week.py` 1週間分の生成・検証・書き出し
- `pipeline/history.json` 出題済みの問題（重複防止）
- `remotion/` 動画テンプレート（`QuizV2`：0秒目から全表示、2段の大きな牌、牌の下に「8索」などのラベル）
