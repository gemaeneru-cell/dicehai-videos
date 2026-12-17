import json, re, collections
from bs4 import BeautifulSoup
rows=[]; teamtables={}
for s in range(2018,2026):
    soup=BeautifulSoup(open(f"html/{s}.html",encoding="utf-8").read(),"html.parser")
    for sec in soup.select("section.history-stage"):
        stage=sec.get("id")
        tt=sec.select_one("table.history-ranking")
        if tt:
            teamtables[(s,stage)]={tr.th.get_text(strip=True):(float(tr.find_all("td")[1].get_text(strip=True)),int(tr.find_all("td")[2].get_text(strip=True))) for tr in tt.tbody.find_all("tr")}
        for det in sec.select("details.history-match"):
            date=det.summary.span.get_text(strip=True)
            for col in det.select("div.history-game-columns > div"):
                game=col.h4.get_text(strip=True)
                for tr in col.tbody.find_all("tr"):
                    th=tr.th; team=th.small.get_text(strip=True); th.small.extract()
                    name=re.sub(r"\s+","",th.get_text(strip=True))
                    tds=tr.find_all("td")
                    rows.append(dict(season=s,stage=stage,date=date,game=game,rank=int(tds[0].get_text(strip=True)),player=name,team=team,pt=float(tds[1].get_text(strip=True).replace("▲","-"))))
json.dump(rows,open("games.json","w"),ensure_ascii=False)
print("rows",len(rows))
# --- verification against official team tables ---
bad=0
for (s,stage),tab in sorted(teamtables.items()):
    agg=collections.defaultdict(float); games=collections.Counter()
    for r in rows:
        if r["season"]==s and r["stage"]==stage:
            agg[r["team"]]+=r["pt"]; games[r["team"]]+=1
    for team,(pt,g) in tab.items():
        ok = abs(round(agg[team],1)-pt)<0.05 and games[team]==g
        if not ok:
            bad+=1; print("MISMATCH",s,stage,team,"official",pt,g,"ours",round(agg[team],1),games[team])
    n=len({(r['date'],r['game']) for r in rows if r['season']==s and r['stage']==stage})
    print(s,stage,"games",n,"teams",len(tab),"OK" if not bad else "")
print("total mismatches",bad)
