# ダイスと牌：週次自動制作の手順書

毎週土曜に、まだ予約のない直近の週（月〜日）の麻雀クイズShorts 7本を作り、YouTubeは自作アップローダー（YouTube Data API）で、TikTokはMetricoolで予約する。
この手順は前回の作業内容を知らない新しいセッションでも、そのまま実行できるように書いてある。

## 固定情報
- YouTube: `pipeline/yt_upload.py`（Google Cloudプロジェクト dicehai-uploader）。認証情報は**非公開**リポジトリ `gemaeneru-cell/dicehai-secrets` の `youtube/credentials.json`。
  中身を表示・コピー・ログ出力・コミットしないこと（このリポジトリ dicehai-videos は公開）。
- TikTok: Metricool（blogId `8530594`、`Asia/Tokyo`）。無料プランは月20投稿までなので、**試合日（月・火・木・金）だけ**TikTokに出す。
- 投稿時刻: Mリーグの試合がある月・火・木・金は 18:30、水・土・日は 17:30（manifest.json の `time`）。
- 曜日ごとの種類: 月 点数 / 火 何待ち / 水 点数 / 木 何待ち / 金 点数 / 土 何切る / 日 何待ち（`pipeline/make_week.py` の `SLOTS`）
- 動画の置き場: このリポジトリの `media` ブランチ（毎週強制上書き）。コードと出題履歴は `pipeline` ブランチ

## 手順
1. リポジトリを取得する
   ```
   git clone --depth 1 -b pipeline https://github.com/gemaeneru-cell/dicehai-videos /home/claude/dicehai-videos
   git clone --depth 1 https://github.com/gemaeneru-cell/dicehai-secrets /home/claude/dicehai-secrets
   ```
2. 依存を入れる
   ```
   pip install --break-system-packages mahjong
   cd /home/claude/dicehai-videos/remotion && npm ci
   ```
2.5 データを記録する（毎週ためて、伸び方の比較に使う）
   ```
   cd /home/claude/dicehai-videos && python3 pipeline/collect_stats.py
   ```
   `pipeline/stats/snapshots.csv` と `pipeline/stats/latest.md` が更新される。手順9で一緒にpushし、手順10の報告に要点（種類別の中央値、上位の動画）を入れる。
3. 作る週を決める: `python3 pipeline/yt_upload.py --list` でYouTubeの予約・公開済みの一覧（日付はJST）を出し、
   さらに Metricool の `getScheduledPosts`（blogId 8530594、Asia/Tokyo）で、providers に youtube を含む投稿の日付も「YouTube予約済み」とみなす。
   - 次の月曜（日本時間）から始まる週の7日すべてに【麻雀クイズ】の予約があれば、その次の週を確認する。空きのある最初の週を作る週にする。
   - 一部の日だけ埋まっている場合は、その週を作り、手順6で埋まっている日を飛ばす。
4. その週を作る（問題生成 → 答えの再計算チェック → 書き出し → 音量調整）
   ```
   cd /home/claude/dicehai-videos && python3 pipeline/make_week.py --start <その週の月曜 YYYY-MM-DD>
   ```
   最後に `START=YYYY-MM-DD` が出る。どこかで例外が出たら、そこで止めて内容を報告する（チェックに通らない動画は予約しない）。
5. 動画を公開URLに置く（TikTok用。Metricoolが取り込む）
   ```
   bash pipeline/publish_media.sh build/<START>
   ```
6. YouTubeに予約する（埋まっている日は `--skip-dates` で飛ばす）
   ```
   python3 pipeline/yt_upload.py --manifest build/<START>/manifest.json --videos-dir build/<START>/videos \
       --skip-dates <埋まっている日をカンマ区切り> --log build/<START>/youtube.json
   ```
   1行ごとに動画IDと publishAt が出る。エラーで止まったら、そこまでの結果と内容を報告する（同じ動画を二重に上げないため、再実行の前に `--list` で確認する）。
7. TikTokに予約する: manifest.json の行のうち**月・火・木・金**の日（埋まっている日は除く）について、Metricool `createScheduledPost`:
   - `date`: `<date>T<time>:00+09:00`
   - `info`:
     ```json
     {"autoPublish":true,"descendants":[],"draft":false,"firstCommentText":"<firstComment>","hasNotReadNotes":false,
      "media":["https://raw.githubusercontent.com/gemaeneru-cell/dicehai-videos/media/<date>.mp4"],"mediaAltText":[],
      "providers":[{"network":"tiktok"}],
      "publicationDate":{"dateTime":"<date>T<time>:00","timezone":"Asia/Tokyo"},"shortener":false,"smartLinkData":{"ids":[]},
      "text":"<description>",
      "tiktokData":{"privacyOption":"PUBLIC_TO_EVERYONE","photoCoverIndex":0,"title":"<title>"}}
     ```
   - 返ってきた `media` が `https://static.metricool.com/` で始まれば取り込み成功。そうでなければ報告する（YouTube側は予約済みなので取り消さない）。
8. 確認する: `python3 pipeline/yt_upload.py --list` でその週のYouTube 7本（飛ばした日を除く）が scheduled で正しい時刻に入っていること、
   `getScheduledPosts` でTikTokの予約が入っていることを確かめる。
9. 出題履歴を保存する
   ```
   cd /home/claude/dicehai-videos && git add pipeline/history.json pipeline/stats && git commit -m "Record problems and stats for week of <START>" && git push origin pipeline
   ```
10. 結果を報告する: 日付・種類・タイトル・正解・YouTube動画ID・TikTok予約の有無の表と、失敗や飛ばした日があればその理由。

## 中身の場所
- `pipeline/mjlib.py` 問題生成と答えの計算（待ち・受け入れ枚数・点数は `mahjong` ライブラリで計算）
- `pipeline/make_week.py` 1週間分の生成・検証・書き出し
- `pipeline/history.json` 出題済みの問題（重複防止）
- `remotion/` 動画テンプレート（`QuizV2`：0秒目から全表示、2段の大きな牌、牌の下に「8索」などのラベル）
