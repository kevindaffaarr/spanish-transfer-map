#!/usr/bin/env python3
"""Minimal CDP driver for the headless Chromium on :9222.

Usage:
  cdp.py eval  <url> '<js-expression>'
  cdp.py shot  <url> <out.png> [width] [height] [preScriptFile]
"""
import asyncio, base64, json, sys, urllib.request
import websockets

CDP = "http://127.0.0.1:9222"


def new_target(url):
    req = urllib.request.Request(f"{CDP}/json/new?{url}", method="PUT")
    try:
        return json.load(urllib.request.urlopen(req, timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?{url}", timeout=20))


def close_target(tid):
    try:
        urllib.request.urlopen(f"{CDP}/json/close/{tid}", timeout=10).read()
    except Exception:
        pass


class Session:
    def __init__(self, ws):
        self.ws = ws
        self.i = 0

    async def send(self, method, **params):
        self.i += 1
        mid = self.i
        await self.ws.send(json.dumps({"id": mid, "method": method, "params": params}))
        while True:
            msg = json.loads(await self.ws.recv())
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(msg["error"])
                return msg.get("result", {})

    async def evaluate(self, expr):
        r = await self.send("Runtime.evaluate", expression=expr,
                            returnByValue=True, awaitPromise=True)
        res = r.get("result", {})
        if r.get("exceptionDetails"):
            return {"__error__": str(r["exceptionDetails"].get("text")) + " " +
                    str(r["exceptionDetails"].get("exception", {}).get("description", ""))}
        return res.get("value")


async def run(mode, url, arg1=None, arg2=None, arg3=None, arg4=None):
    t = new_target(url)
    tid, wsurl = t["id"], t["webSocketDebuggerUrl"]
    try:
        async with websockets.connect(wsurl, max_size=200 * 1024 * 1024) as ws:
            s = Session(ws)
            await s.send("Page.enable")
            await s.send("Runtime.enable")
            await asyncio.sleep(1.6)
            if mode == "eval":
                out = await s.evaluate(arg1)
                print(json.dumps(out, ensure_ascii=False, indent=1, default=str))
            elif mode == "shot":
                w = int(arg2 or 1500)
                h = int(arg3 or 1000)
                await s.send("Emulation.setDeviceMetricsOverride", width=w, height=h,
                             deviceScaleFactor=1, mobile=False)
                if arg4:
                    pre = open(arg4).read()
                    r = await s.evaluate(pre)
                    if isinstance(r, dict) and "__error__" in r:
                        print("PRESCRIPT ERROR", r["__error__"])
                    await asyncio.sleep(0.6)
                await asyncio.sleep(0.5)
                shot = await s.send("Page.captureScreenshot", format="png",
                                    captureBeyondViewport=True)
                open(arg1, "wb").write(base64.b64decode(shot["data"]))
                print("SAVED", arg1)
    finally:
        close_target(tid)


if __name__ == "__main__":
    asyncio.run(run(sys.argv[1], sys.argv[2], *sys.argv[3:]))
