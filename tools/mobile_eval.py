#!/usr/bin/env python3
"""Run a JS expression in headless Chromium at a given viewport size.

Usage: mobile_eval.py <url> <js-file> [width] [height]
"""
import asyncio, json, sys, urllib.request
import websockets

CDP = "http://127.0.0.1:9222"


def new_target(url):
    try:
        req = urllib.request.Request(f"{CDP}/json/new?{url}", method="PUT")
        return json.load(urllib.request.urlopen(req, timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?{url}", timeout=20))


def close_target(tid):
    try:
        urllib.request.urlopen(f"{CDP}/json/close/{tid}", timeout=10).read()
    except Exception:
        pass


async def main(url, jsfile, w=390, h=844):
    expr = open(jsfile).read()
    t = new_target("about:blank")
    tid, ws_url = t["id"], t["webSocketDebuggerUrl"]
    i = 0

    async with websockets.connect(ws_url, max_size=200 * 1024 * 1024) as ws:
        async def send(method, **params):
            nonlocal i
            i += 1
            mid = i
            await ws.send(json.dumps({"id": mid, "method": method, "params": params}))
            while True:
                m = json.loads(await ws.recv())
                if m.get("id") == mid:
                    if "error" in m:
                        raise RuntimeError(m["error"])
                    return m.get("result", {})

        await send("Page.enable")
        await send("Runtime.enable")
        # emulate a touch phone BEFORE navigating so media queries + PointerEvent match
        await send("Emulation.setDeviceMetricsOverride", width=int(w), height=int(h),
                   deviceScaleFactor=2, mobile=True)
        await send("Emulation.setTouchEmulationEnabled", enabled=True, maxTouchPoints=5)
        await send("Emulation.setEmitTouchEventsForMouse", enabled=True, configuration="mobile")
        # start from a clean slate: persisted state must not leak between tests
        try:
            await send("Storage.clearDataForOrigin",
                       origin=url.split('/')[0] + '//' + url.split('/')[2],
                       storageTypes="local_storage,service_workers,cache_storage")
        except Exception:
            pass
        await send("Page.navigate", url=url)
        await asyncio.sleep(3.2)

        r = await send("Runtime.evaluate", expression=expr, returnByValue=True, awaitPromise=True)
        if r.get("exceptionDetails"):
            print("JS ERROR:", json.dumps(r["exceptionDetails"])[:900])
        else:
            v = r.get("result", {}).get("value")
            print(v if isinstance(v, str) else json.dumps(v, indent=1))

    close_target(tid)


if __name__ == "__main__":
    asyncio.run(main(*sys.argv[1:]))
