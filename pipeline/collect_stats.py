#!/usr/bin/env python3
"""チャンネル全動画の再生数などを取得して記録し、傾向をまとめる。

- pipeline/stats/snapshots.csv に「取得日時・動画ごとの数値」を追記（毎週ためて伸び方を比較できる）
- pipeline/stats/latest.md に要約（種類別・時刻別・曜日別・上位/下位）
認証は yt_upload.py と同じ（dicehai-secrets/youtube/credentials.json）。YouTube Data API のみ使用（クォータ消費は数ユニット）。
"""
import csv, json, re, sys, statistics as st
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import yt_upload as y

JST = timezone(timedelta(hours=9))
OUT = Path(__file__).parent / "stats"
MATCH_DAYS = {0, 1, 3, 4}  # 月火木金（Mリーグの試合日）


def kind_of(title, secs):
    if "麻雀クイズ" in title:
        if "何点" in title: return "点数"
        if "何待ち" in title: return "何待ち"
        if "何切る" in title: return "何切る"
        return "クイズ他"
    if "ランキング" in title: return "ランキング"
    if secs and secs > 180: return "長尺"
    return "その他"


def dur_secs(iso):
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso or "")
    return sum(int(v or 0) * k for v, k in zip(m.groups(), (3600, 60, 1))) if m else 0


def fetch(tok):
    _, out = y.call("GET", f"{y.API}/youtube/v3/channels?part=contentDetails,statistics&mine=true", tok)
    ch = json.loads(out)["items"][0]
    up = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    ids, page = [], ""
    while True:
        _, out = y.call("GET", f"{y.API}/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId={up}{page}", tok)
        d = json.loads(out)
        ids += [i["contentDetails"]["videoId"] for i in d.get("items", [])]
        if not d.get("nextPageToken") or len(ids) >= 500: break
        page = "&pageToken=" + d["nextPageToken"]
    vids = []
    for i in range(0, len(ids), 50):
        _, out = y.call("GET", f"{y.API}/youtube/v3/videos?part=snippet,statistics,status,contentDetails&id={','.join(ids[i:i+50])}", tok)
        vids += json.loads(out).get("items", [])
    return ch["statistics"], vids


def main():
    tok = y.access_token()
    chstats, vids = fetch(tok)
    now = datetime.now(JST)
    rows = []
    for v in vids:
        if v["status"].get("privacyStatus") != "public":
            continue
        if v["snippet"]["publishedAt"] < "2026-12-01":  # チャンネル再始動（麻雀クイズ開始）前の古い動画は除外
            continue
        sn, s = v["snippet"], v.get("statistics", {})
        pub = datetime.fromisoformat(sn["publishedAt"].replace("Z", "+00:00")).astimezone(JST)
        secs = dur_secs(v["contentDetails"].get("duration"))
        rows.append(dict(snapshot=now.strftime("%Y-%m-%d %H:%M"), id=v["id"], title=sn["title"],
                         published=pub.strftime("%Y-%m-%d %H:%M"), weekday="月火水木金土日"[pub.weekday()],
                         match_day=int(pub.weekday() in MATCH_DAYS), slot=pub.strftime("%H:00台"),
                         kind=kind_of(sn["title"], secs), seconds=secs,
                         age_days=round((now - pub).total_seconds() / 86400, 1),
                         views=int(s.get("viewCount", 0)), likes=int(s.get("likeCount", 0)),
                         comments=int(s.get("commentCount", 0))))
    OUT.mkdir(exist_ok=True)
    f = OUT / "snapshots.csv"; new = not f.exists()
    with f.open("a", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()));
        if new: w.writeheader()
        w.writerows(rows)

    # 要約：公開から2日以上たった動画で比較（Shortsは最初の数日でほぼ決まる）
    ripe = [r for r in rows if r["age_days"] >= 2]
    def grp(key):
        g = {}
        for r in ripe: g.setdefault(r[key], []).append(r["views"])
        return sorted(((k, len(v), int(st.median(v)), int(st.mean(v))) for k, v in g.items()), key=lambda x: -x[2])
    L = [f"# ダイスと牌 統計（{now:%Y-%m-%d %H:%M} JST）", "",
         f"- 登録者 {chstats.get('subscriberCount')} / 総再生 {chstats.get('viewCount')} / 公開動画 {len(rows)}本（比較対象：公開2日以上 {len(ripe)}本）", ""]
    for key, name in (("kind", "種類"), ("slot", "投稿時刻"), ("weekday", "曜日"), ("match_day", "試合日(1)/それ以外(0)")):
        L += [f"## {name}別（再生数）", "| 区分 | 本数 | 中央値 | 平均 |", "|---|---|---|---|"]
        L += [f"| {k} | {n} | {md} | {mn} |" for k, n, md, mn in grp(key)] + [""]
    top = sorted(ripe, key=lambda r: -r["views"])
    L += ["## 上位5本", "| 公開 | 種類 | 再生 | いいね | コメント | タイトル |", "|---|---|---|---|---|---|"]
    L += [f"| {r['published']} | {r['kind']} | {r['views']} | {r['likes']} | {r['comments']} | {r['title']} |" for r in top[:5]]
    L += ["", "## 下位5本", "| 公開 | 種類 | 再生 | タイトル |", "|---|---|---|---|"]
    L += [f"| {r['published']} | {r['kind']} | {r['views']} | {r['title']} |" for r in top[-5:]]
    (OUT / "latest.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print("\n".join(L))


if __name__ == "__main__":
    main()
