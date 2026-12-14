"""Mahjong quiz problem generators with machine-checked answers.

- waits(): all winning tiles for a 13-tile one-suit hand (standard shape + seven pairs)
- analyze(): for a 14-tile one-suit hand, every tenpai discard with its waits and ukeire
- gen_machi / gen_nanikiru / gen_score: random problems filtered for quiz quality
"""
import random
from functools import lru_cache

from mahjong.constants import EAST, SOUTH, WEST, NORTH
from mahjong.hand_calculating.hand import HandCalculator
from mahjong.hand_calculating.hand_config import HandConfig
from mahjong.tile import TilesConverter as T

SUIT_JA = {"m": "萬子", "p": "筒子", "s": "索子"}
SUIT_SHORT = {"m": "萬", "p": "筒", "s": "索"}
HONOR_JA = ["東", "南", "西", "北", "白", "發", "中"]
COUNT_JA = {2: "二", 3: "三", 4: "四", 5: "五", 6: "六", 7: "七", 8: "八", 9: "九"}


# ---------------------------------------------------------------- one-suit waits
@lru_cache(None)
def _melds(c):
    c = list(c)
    i = next((k for k in range(9) if c[k]), None)
    if i is None:
        return True
    if c[i] >= 3:
        d = c[:]; d[i] -= 3
        if _melds(tuple(d)):
            return True
    if i <= 6 and c[i + 1] and c[i + 2]:
        d = c[:]; d[i] -= 1; d[i + 1] -= 1; d[i + 2] -= 1
        if _melds(tuple(d)):
            return True
    return False


def _agari(counts):
    if sum(1 for x in counts if x == 2) == 7:
        return True
    for p in range(9):
        if counts[p] >= 2:
            c = list(counts); c[p] -= 2
            if _melds(tuple(c)):
                return True
    return False


def waits(hand):
    cnt = [0] * 9
    for t in hand:
        cnt[t - 1] += 1
    out = []
    for w in range(9):
        if cnt[w] >= 4:
            continue
        c = cnt[:]; c[w] += 1
        if _agari(c):
            out.append(w + 1)
    return out


def analyze(h14):
    res = []
    for d in sorted(set(h14)):
        h = list(h14); h.remove(d)
        w = waits(h)
        if w:
            res.append((d, w, sum(4 - h14.count(x) for x in w)))
    return sorted(res, key=lambda x: -x[2])


def _rand_hand(n, rng):
    cnt = [0] * 9
    k = 0
    while k < n:
        i = rng.randrange(9)
        if cnt[i] < 4:
            cnt[i] += 1; k += 1
    return [i + 1 for i in range(9) for _ in range(cnt[i])]


def hand_key(kind, hand_ids, extra=""):
    return f"{kind}:{''.join(hand_ids)}:{extra}"


# ---------------------------------------------------------------- generators
def gen_machi(rng, used, min_w=2, max_w=5):
    """Trick-style wait quiz: few waits that look like more (2-5)."""
    for _ in range(200000):
        h = _rand_hand(13, rng)
        w = waits(h)
        if not (min_w <= len(w) <= max_w):
            continue
        su = rng.choice("mps")
        ids = [f"{x}{su}" for x in h]
        key = hand_key("machi", [str(x) for x in h])
        if key in used:
            continue
        nums = "・".join(str(x) for x in w)
        main = (f"実は{nums}{SUIT_SHORT[su]}の{len(w)}種類だけ！" if len(w) <= 2
                else f"{nums}{SUIT_SHORT[su]}の{COUNT_JA[len(w)]}面待ち！")
        return key, dict(kind="machi", hook="これ何待ち？", sub=rng.choice(["3秒で言えたら上級者", "見た目にだまされるな", "全部言えたら上級者"]),
                         hand=ids, note=f"※13枚すべて{SUIT_JA[su]}", answerTiles=[f"{x}{su}" for x in w],
                         answerMain=main, cta="何個言えた？コメントで教えて！",
                         check=dict(waits=w))
    raise RuntimeError("no machi found")


def gen_nanikiru(rng, used):
    for _ in range(300000):
        h = _rand_hand(14, rng)
        a = analyze(h)
        if len(a) < 3 or a[0][2] - a[1][2] < 4 or len(a[0][1]) < 3:
            continue
        key = hand_key("nanikiru", [str(x) for x in h])
        if key in used:
            continue
        su = rng.choice("mps")
        d, w, l = a[0]
        second = a[1]
        seconds = [x for x in a if x[2] == second[2]]
        sn = SUIT_SHORT[su]
        return key, dict(kind="nanikiru", hook="何切る？", sub="受け入れ最大はどれ？", hand=[f"{x}{su}" for x in h],
                         note=f"※14枚すべて{SUIT_JA[su]}・テンパイ取り",
                         discardIndex=max(i for i, t in enumerate(h) if t == d),
                         answerTiles=[f"{x}{su}" for x in w], answerTilesCaption=f"{len(w)}種{l}枚待ち",
                         answerMain=f"{d}{sn}切り！",
                         answerDetail=["2番手：" + "・".join(f"{x[0]}{sn}切り" for x in seconds) + f"（{len(second[1])}種{second[2]}枚）"],
                         cta="あなたは何切った？コメントで！", check=dict(discard=d, waits=w, ukeire=l))
    raise RuntimeError("no nanikiru found")


YAKU_JA = {
    "Riichi": "リーチ", "Menzen Tsumo": "門前ツモ", "Pinfu": "平和", "Tanyao": "断么九", "Iipeiko": "一盃口",
    "Chiitoitsu": "七対子", "San Ankou": "三暗刻", "Toitoi": "対々和", "Sanshoku Doujun": "三色同順",
    "Ittsu": "一気通貫", "Chantai": "混全帯么九", "Junchan": "純全帯么九", "Honitsu": "混一色", "Chinitsu": "清一色",
    "Ryanpeikou": "二盃口", "Honroto": "混老頭", "Shou Sangen": "小三元", "Sanshoku Doukou": "三色同刻",
    "Dora": "ドラ", "Yakuhai (haku)": "白", "Yakuhai (hatsu)": "發", "Yakuhai (chun)": "中",
    "Yakuhai (wind of place)": "自風", "Yakuhai (wind of round)": "場風",
}
FU_JA = {
    "base": "副底", "closed_pon": "中張暗刻", "closed_terminal_pon": "幺九暗刻", "kanchan": "嵌張",
    "penchan": "辺張", "pair_wait": "単騎", "valued_pair": "役牌の雀頭", "double_valued_pair": "連風牌の雀頭",
    "tsumo": "ツモ", "hand_without_fu": "平和", "open_pon": "中張明刻", "open_terminal_pon": "幺九明刻",
}


def yaku_ja(name):
    if name in YAKU_JA:
        return YAKU_JA[name]
    if name.startswith("Yakuhai (seat wind"):
        return "自風"
    if name.startswith("Yakuhai (round wind"):
        return "場風"
    return name
WIND = [EAST, SOUTH, WEST, NORTH]
WIND_JA = ["東", "南", "西", "北"]


def _ids_to_136(ids):
    d = {"m": "", "p": "", "s": "", "z": ""}
    for t in ids:
        d[t[1]] += t[0]
    return T.string_to_136_array(man=d["m"], pin=d["p"], sou=d["s"], honors=d["z"])


def _sort_ids(ids):
    order = {"m": 0, "p": 1, "s": 2, "z": 3}
    return sorted(ids, key=lambda t: (order[t[1]], t[0]))


def score_hand(hand13, win, cfg_d):
    """Recompute han/fu/cost from scratch (used both to build and to verify)."""
    cfg = HandConfig(is_tsumo=cfg_d["tsumo"], is_riichi=cfg_d["riichi"],
                     player_wind=WIND[cfg_d["seat"]], round_wind=WIND[cfg_d["round"]])
    dora = _ids_to_136([cfg_d["doraIndicator"]]) if cfg_d.get("doraIndicator") else None
    return HandCalculator().estimate_hand_value(_ids_to_136(hand13 + [win]), _ids_to_136([win])[0], config=cfg, dora_indicators=dora)


def _dora_from_indicator(ind):
    n, s = int(ind[0]), ind[1]
    if s == "z":
        return f"{(n % 4) + 1 if n <= 4 else 5 + ((n - 5 + 1) % 3)}z"
    return f"{n % 9 + 1}{s}"


def _tile_ja(t):
    return HONOR_JA[int(t[0]) - 1] if t[1] == "z" else f"{t[0]}{SUIT_SHORT[t[1]]}"


def gen_score(rng, used):
    """Random closed hand + random conditions; keep ones with an instructive fu or han point."""
    for _ in range(400000):
        cnt = {}
        tiles = []

        def take(t, k=1):
            if cnt.get(t, 0) + k > 4:
                return False
            cnt[t] = cnt.get(t, 0) + k
            tiles.extend([t] * k)
            return True

        ok = True
        for _m in range(4):
            r = rng.random()
            if r < 0.6:
                s = rng.choice("mps"); n = rng.randint(1, 7)
                ok &= all(take(f"{n + j}{s}") for j in range(3))
            elif r < 0.85:
                s = rng.choice("mps"); n = rng.randint(1, 9)
                ok &= take(f"{n}{s}", 3)
            else:
                ok &= take(f"{rng.randint(1, 7)}z", 3)
        if rng.random() < 0.75:
            ok &= take(f"{rng.randint(1, 9)}{rng.choice('mps')}", 2)
        else:
            ok &= take(f"{rng.randint(1, 7)}z", 2)
        if not ok:
            continue
        win = rng.choice(tiles)
        hand13 = list(tiles); hand13.remove(win)
        hand13 = _sort_ids(hand13)
        seat = rng.randrange(4)
        cfg_d = dict(tsumo=rng.random() < 0.45, riichi=rng.random() < 0.3, seat=seat, round=rng.choice([0, 0, 1]))
        if rng.random() < 0.6:
            cfg_d["doraIndicator"] = f"{rng.randint(1, 9)}{rng.choice('mps')}"
        try:
            r = score_hand(hand13, win, cfg_d)
        except Exception:
            continue
        if r.error or not r.cost or r.han > 5 or r.han < 1:
            continue
        # quiz-worthy: unusual fu, or the mangan boundary, or 3+ yaku to add up
        interesting = r.fu in (20, 25, 50, 60, 70) or (r.han == 4 and r.fu >= 40) or len(r.yaku) >= 3
        if not interesting:
            continue
        key = hand_key("score", hand13, win + str(sorted(cfg_d.items())))
        if key in used:
            continue
        oya = seat == 0
        if cfg_d["tsumo"]:
            main = f"{r.cost['main']}オール！" if oya else f"{r.cost['additional']}・{r.cost['main']}！"
        else:
            main = f"{r.cost['main']}点！"
        yaku = "＋".join(f"{yaku_ja(y.name)}{(y.han_closed or 0) if y.name != 'Dora' else ''}" for y in r.yaku)
        # Dora count = total han minus the other yaku
        dora_n = r.han - sum((y.han_closed or 0) for y in r.yaku if y.name != "Dora")
        yaku = yaku.replace("ドラ", f"ドラ{dora_n}") if dora_n else yaku
        if any(f["reason"] not in FU_JA for f in r.fu_details or []) or any(yaku_ja(y.name) == y.name for y in r.yaku):
            continue  # only use hands whose explanation we can write fully in Japanese
        fu_parts = []
        for f in r.fu_details or []:
            if f["reason"] == "base" and f["fu"] == 30:
                fu_parts += ["副底20", "門前ロン10"]
            elif f["reason"] == "base" and f["fu"] == 25:
                fu_parts.append("七対子25")
            else:
                fu_parts.append(f"{FU_JA[f['reason']]}{f['fu']}")
        detail = [f"{yaku}＝{r.han}翻{r.fu}符"]
        if fu_parts:
            detail.append("符：" + "＋".join(fu_parts))
        if r.cost.get("yaku_level") == "mangan" and r.han < 5:
            detail.append(f"{r.han}翻{r.fu}符は満貫！")
        cond = [f"{WIND_JA[cfg_d['round']]}場", f"{WIND_JA[seat]}家（{'親' if oya else '子'}）",
                "ツモ" if cfg_d["tsumo"] else "ロン"]
        if cfg_d["riichi"]:
            cond += ["リーチ", "裏ドラなし"]
        cond.append(f"ドラ {_tile_ja(_dora_from_indicator(cfg_d['doraIndicator']))}" if cfg_d.get("doraIndicator") else "ドラなし")
        return key, dict(kind="score", hook="これ何点？",
                         sub=rng.choice(["符まで分かる？", "即答できたら上級者", "役の見落としに注意", "符を数えると…？"]),
                         hand=hand13, winTile=win, conditions=cond, answerMain=main, answerDetail=detail[:4],
                         cta="符まで合ってた？コメントで！", scoreConfig=cfg_d,
                         check=dict(han=r.han, fu=r.fu, cost=dict(r.cost)))
    raise RuntimeError("no score problem found")
