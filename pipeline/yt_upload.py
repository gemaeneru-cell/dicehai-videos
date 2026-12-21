#!/usr/bin/env python3
"""YouTube Data API で動画をアップロードし、公開時刻を予約する（自作アップローダー）。

認証情報は環境変数から読む（GitHub Actions の Secrets など。リポジトリには置かない）:
  YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
環境変数がなければ ~/.secrets/yt_client.json と ~/.secrets/yt_token.json を使う。

使い方:
  python3 pipeline/yt_upload.py --file v.mp4 --title "..." --desc "..." \
      --publish-at 2026-12-24T18:30:00+09:00 [--tags a,b] [--category 20] [--comment "..."]
  python3 pipeline/yt_upload.py --manifest build/<週>/manifest.json --videos-dir build/<週>/videos
"""
import argparse, json, os, sys, time, urllib.request, urllib.parse, urllib.error
from pathlib import Path

API = "https://www.googleapis.com"


def creds():
    cid, sec, rt = (os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"))
    f = os.environ.get("YT_CREDENTIALS_FILE", "/home/claude/dicehai-secrets/youtube/credentials.json")
    if not (cid and sec and rt) and Path(f).exists():
        c = json.loads(Path(f).read_text())
        cid, sec, rt = c["client_id"], c["client_secret"], c["refresh_token"]
    if not (cid and sec and rt):
        home = Path.home() / ".secrets"
        c = json.loads((home / "yt_client.json").read_text())
        t = json.loads((home / "yt_token.json").read_text())
        cid, sec, rt = c["client_id"], c["client_secret"], t["refresh_token"]
    return cid, sec, rt


def access_token():
    cid, sec, rt = creds()
    data = urllib.parse.urlencode(dict(client_id=cid, client_secret=sec, refresh_token=rt,
                                       grant_type="refresh_token")).encode()
    return json.loads(urllib.request.urlopen(API.replace("www", "oauth2") + "/token", data).read())["access_token"]


def call(method, url, tok, body=None, headers=None, raw=None):
    h = {"Authorization": "Bearer " + tok}
    h.update(headers or {})
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    if body is not None and raw is None:
        h.setdefault("Content-Type", "application/json; charset=UTF-8")
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        r = urllib.request.urlopen(req, timeout=600)
        return r, r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} {url}\n{e.read().decode(errors='replace')}")


def upload(tok, path, title, desc, publish_at, tags=None, category="20"):
    status = {"selfDeclaredMadeForKids": False, "containsSyntheticMedia": False}
    if publish_at:
        status.update(privacyStatus="private", publishAt=publish_at)  # 時刻になるとYouTubeが公開する
    else:
        status["privacyStatus"] = "public"
    meta = {"snippet": {"title": title[:100], "description": desc, "categoryId": str(category),
                        "tags": tags or [], "defaultLanguage": "ja"}, "status": status}
    r, _ = call("POST", API + "/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", tok, meta,
                {"X-Upload-Content-Type": "video/mp4"})
    loc = r.headers["Location"]
    _, out = call("PUT", loc, tok, raw=Path(path).read_bytes(), headers={"Content-Type": "video/mp4"})
    v = json.loads(out)
    return v["id"], v["status"]


def check(tok, vid):
    _, out = call("GET", f"{API}/youtube/v3/videos?part=status&id={vid}", tok)
    items = json.loads(out).get("items", [])
    return items[0]["status"] if items else None


def scheduled(tok, n=50):
    """チャンネルの最近のアップロードから、公開予約中/公開済みの日付(JST)とタイトルを返す。"""
    from datetime import datetime, timedelta, timezone
    _, out = call("GET", f"{API}/youtube/v3/channels?part=contentDetails&mine=true", tok)
    up = json.loads(out)["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    _, out = call("GET", f"{API}/youtube/v3/playlistItems?part=contentDetails&maxResults={n}&playlistId={up}", tok)
    ids = [i["contentDetails"]["videoId"] for i in json.loads(out).get("items", [])]
    if not ids:
        return []
    _, out = call("GET", f"{API}/youtube/v3/videos?part=snippet,status&id={','.join(ids)}", tok)
    jst = timezone(timedelta(hours=9)); rows = []
    for v in json.loads(out).get("items", []):
        st, sn = v["status"], v["snippet"]
        when = st.get("publishAt") if st.get("privacyStatus") == "private" else sn.get("publishedAt")
        if not when:
            continue
        t = datetime.fromisoformat(when.replace("Z", "+00:00")).astimezone(jst)
        rows.append(dict(id=v["id"], date=t.strftime("%Y-%m-%d"), time=t.strftime("%H:%M"), title=sn["title"],
                         state="scheduled" if st.get("publishAt") and st.get("privacyStatus") == "private" else st.get("privacyStatus")))
    return sorted(rows, key=lambda r: (r["date"], r["time"]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--file"); ap.add_argument("--title"); ap.add_argument("--desc", default="")
    ap.add_argument("--publish-at"); ap.add_argument("--tags", default="")
    ap.add_argument("--category", default="20")  # 20=Gaming, 27=Education
    ap.add_argument("--manifest"); ap.add_argument("--videos-dir")
    ap.add_argument("--log", default="")
    ap.add_argument("--skip-dates", default="", help="manifestモードで飛ばす日付（カンマ区切り）")
    ap.add_argument("--list", action="store_true", help="予約中・公開済みの動画を一覧表示")
    a = ap.parse_args()
    tok = access_token()
    if a.list:
        for r in scheduled(tok):
            print(json.dumps(r, ensure_ascii=False))
        return
    skip = set(d for d in a.skip_dates.split(",") if d)
    jobs = []
    if a.manifest:
        m = json.loads(Path(a.manifest).read_text())
        rows = m if isinstance(m, list) else m.get("items", m.get("videos", []))
        for r in rows:
            if r["date"] in skip:
                continue
            vf = Path(a.videos_dir) / f"{r['date']}.mp4"
            if not vf.exists() and r.get("video"):
                vf = Path(a.manifest).parent / r["video"]
            jobs.append(dict(file=str(vf), title=r["title"],
                             desc=r.get("description", r.get("text", "")), publish_at=f"{r['date']}T{r['time']}:00+09:00",
                             tags=[], category="20", key=r["date"]))
    else:
        jobs.append(dict(file=a.file, title=a.title, desc=a.desc, publish_at=a.publish_at,
                         tags=[t for t in a.tags.split(",") if t], category=a.category, key=a.title))
    results = []
    for j in jobs:
        vid, st = upload(tok, j["file"], j["title"], j["desc"], j["publish_at"], j["tags"], j["category"])
        print(json.dumps(dict(key=j["key"], id=vid, publishAt=st.get("publishAt"), privacy=st.get("privacyStatus")),
                         ensure_ascii=False), flush=True)
        results.append(dict(key=j["key"], id=vid, title=j["title"], publishAt=j["publish_at"]))
        time.sleep(2)
    if a.log:
        p = Path(a.log); old = json.loads(p.read_text()) if p.exists() else []
        p.write_text(json.dumps(old + results, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
