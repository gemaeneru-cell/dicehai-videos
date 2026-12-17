"""Build one week (Mon-Sun) of mahjong quiz Shorts.

usage: python3 pipeline/make_week.py --start 2026-12-21 [--seed N] [--no-render]

Writes build/<start>/:
  props/<date>_<kind>.json   Remotion props
  videos/<date>.mp4          loudness-normalised renders
  manifest.json              what to schedule (title, description, first comment, file)
and appends the used problems to pipeline/history.json (only after every check passes).
"""
import argparse, datetime as dt, json, os, random, shutil, subprocess, sys

sys.path.insert(0, os.path.dirname(__file__))
import mjlib  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIST = os.path.join(ROOT, "pipeline", "history.json")
REMOTION = os.path.join(ROOT, "remotion")

# Strong formats on weekdays, the weakest (nanikiru) on Saturday — weekend audience is about half.
# Posting time: M.LEAGUE match days (Mon/Tue/Thu/Fri) 18:30 = before the 19:00 broadcast; other days 17:30.
# Hypothesis being tested from 2026-12-21. Never earlier than 17:00 (Metricool YouTube quota resets at 17:00 JST).
MATCH_DAY_TIME, OTHER_DAY_TIME = "18:30", "17:30"
def post_time(day):
    return MATCH_DAY_TIME if day.weekday() in (0, 1, 3, 4) else OTHER_DAY_TIME

SLOTS = ["score", "machi", "score", "machi", "score", "nanikiru", "machi"]  # Mon..Sun

DESC = {
    "machi": "答えが分かった人はコメントで！何種類言えたかも教えてください👇 #麻雀 #何待ち #麻雀クイズ #shorts",
    "nanikiru": "あなたなら何を切る？コメントで教えてください👇 #麻雀 #何切る #麻雀クイズ #牌効率 #shorts",
    "score": "符まで計算できた？答えはコメントで👇 #麻雀 #点数計算 #符計算 #麻雀クイズ #shorts",
}
FIRST = {
    "machi": "あなたは何種類言えた？👇 数字だけでもOK！",
    "nanikiru": "あなたは何を切った？「○{suit}」でコメントしてね👇",
    "score": "あなたの答えは何点だった？👇 符まで合ってたら上級者！",
}
DEFAULTS = dict(note="", answerTiles=[], answerTilesCaption="", answerDetail=[], conditions=[], winTile="", discardIndex=-1,
                bgm="bgm.mp3")


def verify(p):
    """Recompute the answer from the props that will actually be rendered."""
    k = p["kind"]
    if k == "machi":
        su = p["hand"][0][1]
        w = mjlib.waits([int(t[0]) for t in p["hand"]])
        assert [f"{x}{su}" for x in w] == p["answerTiles"], (p["hand"], w)
    elif k == "nanikiru":
        su = p["hand"][0][1]
        h = [int(t[0]) for t in p["hand"]]
        a = mjlib.analyze(h)
        assert a[0][2] > a[1][2]
        assert p["hand"][p["discardIndex"]] == f"{a[0][0]}{su}"
        assert p["answerTiles"] == [f"{x}{su}" for x in a[0][1]]
    else:
        r = mjlib.score_hand(p["hand"], p["winTile"], p["scoreConfig"])
        assert r.han == p["check"]["han"] and r.fu == p["check"]["fu"], (r.han, r.fu, p["check"])
        assert r.cost["main"] == p["check"]["cost"]["main"]
        assert str(r.cost["main"]) in p["answerMain"]


def chrome():
    for c in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"):
        if os.path.exists(c):
            return ["--browser-executable=" + c]
    return []


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", required=True, help="Monday as YYYY-MM-DD, or 'auto' for the next Monday in Japan time")
    ap.add_argument("--seed", type=int, default=None)
    ap.add_argument("--no-render", action="store_true")
    a = ap.parse_args()
    if a.start == "auto":
        today = (dt.datetime.utcnow() + dt.timedelta(hours=9)).date()
        start = today + dt.timedelta(days=(7 - today.weekday()) % 7 or 7)
        a.start = start.isoformat()
    else:
        start = dt.date.fromisoformat(a.start)
    rng = random.Random(a.seed if a.seed is not None else int(start.strftime("%Y%m%d")))
    hist = json.load(open(HIST)) if os.path.exists(HIST) else {"used": []}
    used = set(hist["used"])

    out = os.path.join(ROOT, "build", a.start)
    shutil.rmtree(out, ignore_errors=True)
    os.makedirs(os.path.join(out, "props")); os.makedirs(os.path.join(out, "videos"))
    manifest, new_keys = [], []
    for i, kind in enumerate(SLOTS):
        day = start + dt.timedelta(days=i)
        gen = {"machi": mjlib.gen_machi, "nanikiru": mjlib.gen_nanikiru, "score": mjlib.gen_score}[kind]
        key, p = gen(rng, used)
        used.add(key); new_keys.append(key)
        for k, v in DEFAULTS.items():
            p.setdefault(k, v)
        verify(p)
        name = f"{day.isoformat()}_{kind}"
        json.dump(p, open(os.path.join(out, "props", name + ".json"), "w"), ensure_ascii=False)
        suit = mjlib.SUIT_SHORT.get(p["hand"][0][1], "")
        manifest.append(dict(
            date=day.isoformat(), time=post_time(day), kind=kind,
            title=f"{p['hook']}{p['sub']}【麻雀クイズ】",
            description=DESC[kind], firstComment=FIRST[kind].replace("{suit}", suit),
            video=f"{day.isoformat()}.mp4", answer=p["answerMain"]))
        print(f"{day} {kind:9s} {p['answerMain']}  {''.join(p['hand'])}{(' +' + p['winTile']) if p['winTile'] else ''}")

    if not a.no_render:
        for m in manifest:
            props = os.path.join(out, "props", f"{m['date']}_{m['kind']}.json")
            raw = os.path.join(out, "videos", "raw_" + m["video"])
            subprocess.run(["npx", "remotion", "render", "QuizV2", raw, f"--props={props}", "--x264-preset=veryfast", *chrome()],
                           cwd=REMOTION, check=True, stdout=subprocess.DEVNULL)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                            "-c:a", "aac", "-b:a", "192k", os.path.join(out, "videos", m["video"])], check=True)
            os.remove(raw)
            print("rendered", m["video"])
    json.dump(manifest, open(os.path.join(out, "manifest.json"), "w"), ensure_ascii=False, indent=1)
    hist["used"] = sorted(set(hist["used"]) | set(new_keys))
    json.dump(hist, open(HIST, "w"), ensure_ascii=False, indent=0)
    print("manifest:", os.path.join(out, "manifest.json"))
    print("START=" + a.start)


if __name__ == "__main__":
    main()
