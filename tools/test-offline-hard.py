#!/usr/bin/env python3
"""Hard proof of offline capability: warm the SW cache, then KILL the origin
server by exact PID and reload. Nothing can be fetched — only the cache can serve.

Usage: test-offline-hard.py <port> <server-pid>
"""
import asyncio, json, os, signal, socket, sys, urllib.request
import websockets

CDP = "http://127.0.0.1:9222"
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 4188
PID = int(sys.argv[2]) if len(sys.argv) > 2 else None


def new_target():
    try:
        r = urllib.request.Request(f"{CDP}/json/new?about:blank", method="PUT")
        return json.load(urllib.request.urlopen(r, timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?about:blank", timeout=20))


def port_open(p):
    s = socket.socket()
    s.settimeout(2)
    try:
        s.connect(("127.0.0.1", p))
        return True
    except Exception:
        return False
    finally:
        s.close()


async def main():
    t = new_target()
    i = 0
    async with websockets.connect(t["webSocketDebuggerUrl"], max_size=10**8) as ws:
        async def send(m, **p):
            nonlocal i
            i += 1
            mid = i
            await ws.send(json.dumps({"id": mid, "method": m, "params": p}))
            while True:
                x = json.loads(await ws.recv())
                if x.get("id") == mid:
                    if "error" in x:
                        raise RuntimeError(x["error"])
                    return x.get("result", {})

        async def ev(e):
            r = await send("Runtime.evaluate", expression=e, returnByValue=True, awaitPromise=True)
            if r.get("exceptionDetails"):
                return "JSERR " + json.dumps(r["exceptionDetails"])[:250]
            return r.get("result", {}).get("value")

        await send("Page.enable")
        await send("Runtime.enable")
        await send("Emulation.setDeviceMetricsOverride", width=390, height=844,
                   deviceScaleFactor=2, mobile=True)
        await send("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)

        base = f"http://127.0.0.1:{PORT}/"
        await send("Page.navigate", url=base + "?view=map")
        await asyncio.sleep(4)
        await asyncio.sleep(2.5)
        print("warm visit   : controlling =", await ev("!!navigator.serviceWorker.controller"),
              "| leaves =", await ev("document.querySelectorAll('.leaf').length"))

        if PID:
            os.kill(PID, signal.SIGTERM)
            await asyncio.sleep(2.5)
        print(f"server pid {PID} killed; port {PORT} reachable =", port_open(PORT))

        await send("Page.reload")
        await asyncio.sleep(5)

        print("OFFLINE RELOAD:", await ev("""JSON.stringify({
            title: document.title,
            stage: !!document.querySelector('#stage'),
            leaves: document.querySelectorAll('.leaf').length,
            branch_cards: document.querySelectorAll('.bnode').length,
            topics: typeof TOPICS !== 'undefined' && TOPICS.length,
            episode: document.querySelector('#epNum') && document.querySelector('#epNum').textContent
        })"""))
        print("vocab offline:", await ev("""(async () => {
            document.querySelector('#tabVocab').click();
            await new Promise(r => setTimeout(r, 700));
            return document.querySelectorAll('.vcard').length + ' word cards';
        })()"""))
        print("about offline:", await ev("""(async () => {
            document.querySelector('#tabAbout').click();
            await new Promise(r => setTimeout(r, 500));
            return document.querySelector('#aboutView').classList.contains('on') ? 'renders' : 'FAIL';
        })()"""))

    try:
        urllib.request.urlopen(f"{CDP}/json/close/{t['id']}", timeout=10).read()
    except Exception:
        pass


asyncio.run(main())
