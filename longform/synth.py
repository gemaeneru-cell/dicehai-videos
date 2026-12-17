import json, os, sys, subprocess, urllib.request, urllib.parse, importlib.util
spec=importlib.util.spec_from_file_location("s", sys.argv[1]); s=importlib.util.module_from_spec(spec); spec.loader.exec_module(s)
outdir=sys.argv[2]; os.makedirs(outdir, exist_ok=True)
SPK={"M":2,"Z":3}; SPEED={"M":1.12,"Z":1.15}
def q(path, data=None, params=None):
    url="http://127.0.0.1:50021"+path+("?"+urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url, data=data, method="POST", headers={"Content-Type":"application/json"})
    return urllib.request.urlopen(req, timeout=300).read()
scenes=[]; n=0
for si,sc in enumerate(s.SCENES):
    lines=[]
    for who,sub,say,opt in sc["lines"]:
        n+=1; fn=f"l{n:03d}.wav"; path=os.path.join(outdir,fn)
        text=say or sub
        if not os.path.exists(path) or os.environ.get("FORCE"):
            aq=json.loads(q("/audio_query", params={"text":text,"speaker":SPK[who]}))
            aq["speedScale"]=SPEED[who]; aq["prePhonemeLength"]=0.05; aq["postPhonemeLength"]=0.15
            aq["outputSamplingRate"]=48000
            open(path,"wb").write(q("/synthesis", json.dumps(aq).encode(), {"speaker":SPK[who]}))
        dur=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",path]))
        lines.append(dict(who=who, sub=sub, audio=fn, dur=round(dur,3), **opt))
        print(n, who, round(dur,2), sub[:30], flush=True)
    d={k:v for k,v in sc.items() if k!="lines"}; d["lines"]=lines; scenes.append(d)
json.dump(dict(scenes=scenes), open(os.path.join(outdir,"script.json"),"w"), ensure_ascii=False, indent=1)
print("total", round(sum(l["dur"] for sc in scenes for l in sc["lines"]),1))
