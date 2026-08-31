#!/usr/bin/env python3
"""Prove the PWA works offline: warm the cache, kill the network, reload."""
import asyncio, json, sys, urllib.request
import websockets

CDP = "http://127.0.0.1:9222"
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4173/"


def new_target():
    try:
        req = urllib.request.Request(f"{CDP}/json/new?about:blank", method="PUT")
        return json.load(urllib.request.urlopen(req, timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?about:blank", timeout=20))


async def main():
    t = new_target()
    i = 0
    async with websockets.connect(t["webSocketDebuggerUrl"], max_size=200 * 1024 * 1024) as ws:
        async def send(m, **p):
            nonlocal i
            i += 1
            mid = i
            await ws.send(json.dumps({"id": mid, "method": m, "params": p}))
            while True:
                msg = json.loads(await ws.recv())
                if msg.get("id") == mid:
                    if "error" in msg:
                        raise RuntimeError(msg["error"])
                    return msg.get("result", {})

        async def ev(expr):
            r = await send("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
            if r.get("exceptionDetails"):
                return "JSERR " + json.dumps(r["exceptionDetails"])[:300]
            return r.get("result", {}).get("value")

        await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable")
        await send("Emulation.setDeviceMetricsOverride", width=390, height=844,
                   deviceScaleFactor=2, mobile=True)
        await send("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)

        # 1. warm visit
        await send("Page.navigate", url=URL)
        await asyncio.sleep(3.5)
        print("warm visit  : sw_controlling =", await ev("!!navigator.serviceWorker.controller"))
        # let the SW finish caching, then set a marker to prove state survives
        await asyncio.sleep(2.0)
        await ev("localStorage.setItem('transfer-map', JSON.stringify({ep:33,view:'map'}))")

        # 2. cut the network entirely
        await send("Network.emulateNetworkConditions", offline=True, latency=0,
                   downloadThroughput=0, uploadThroughput=0)
        print("network     : OFFLINE")

        # 3. reload with no network at all
        await send("Page.reload", ignoreCache=False)
        await asyncio.sleep(4.5)

        res = await ev("""(() => JSON.stringify({
            title: document.title,
            served: !!document.querySelector('#stage'),
            leaves: document.querySelectorAll('.leaf').length,
            branch_cards: document.querySelectorAll('.bnode').length,
            episode: document.querySelector('#epNum') && document.querySelector('#epNum').textContent,
            curriculum_loaded: typeof TOPICS !== 'undefined' && TOPICS.length,
            tabs: document.querySelectorAll('[role=tab]').length,
            online: navigator.onLine
        }))()""")
        print("OFFLINE RELOAD:", res)

        # 4. the data-driven views must also work offline
        print("vocab offline :", await ev("""(async () => {
            document.querySelector('#tabVocab').click();
            await new Promise(r => setTimeout(r, 500));
            return document.querySelectorAll('.vcard').length + ' word cards';
        })()"""))

    try:
        urllib.request.urlopen(f"{CDP}/json/close/{t['id']}", timeout=10).read()
    except Exception:
        pass


asyncio.run(main())
