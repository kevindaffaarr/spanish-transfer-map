#!/usr/bin/env python3
"""Screenshot at a phone viewport with touch emulation: mobile_shot.py <url> <out.png> <js> [w] [h]"""
import asyncio, base64, json, sys, urllib.request
import websockets
CDP="http://127.0.0.1:9222"
def nt():
    try:
        r=urllib.request.Request(f"{CDP}/json/new?about:blank",method="PUT")
        return json.load(urllib.request.urlopen(r,timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?about:blank",timeout=20))
async def main(url,out,jsf,w=390,h=844):
    t=nt(); i=0
    async with websockets.connect(t["webSocketDebuggerUrl"],max_size=10**8) as ws:
        async def send(m,**p):
            nonlocal i; i+=1; mid=i
            await ws.send(json.dumps({"id":mid,"method":m,"params":p}))
            while True:
                x=json.loads(await ws.recv())
                if x.get("id")==mid:
                    if "error" in x: raise RuntimeError(x["error"])
                    return x.get("result",{})
        await send("Page.enable"); await send("Runtime.enable")
        await send("Emulation.setDeviceMetricsOverride",width=int(w),height=int(h),deviceScaleFactor=2,mobile=True)
        await send("Emulation.setTouchEmulationEnabled",enabled=True,maxTouchPoints=5)
        await send("Page.navigate",url=url); await asyncio.sleep(3.4)
        r=await send("Runtime.evaluate",expression=open(jsf).read(),returnByValue=True,awaitPromise=True)
        if r.get("exceptionDetails"): print("JSERR",json.dumps(r["exceptionDetails"])[:300])
        await asyncio.sleep(0.7)
        s=await send("Page.captureScreenshot",format="png")
        open(out,"wb").write(base64.b64decode(s["data"])); print("SAVED",out)
    try: urllib.request.urlopen(f"{CDP}/json/close/{t['id']}",timeout=10).read()
    except Exception: pass
asyncio.run(main(*sys.argv[1:]))
