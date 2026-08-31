#!/usr/bin/env python3
"""Trigger the in-app PNG export and save the real bytes to disk, so the
exported image can be inspected rather than trusted.

Usage: grab_export.py <url> <out.png> [episode] [width] [height]
"""
import asyncio, base64, json, sys, urllib.request
import websockets

CDP = "http://127.0.0.1:9222"


def new_target():
    try:
        r = urllib.request.Request(f"{CDP}/json/new?about:blank", method="PUT")
        return json.load(urllib.request.urlopen(r, timeout=20))
    except Exception:
        return json.load(urllib.request.urlopen(f"{CDP}/json/new?about:blank", timeout=20))


async def main(url, out, ep="68", w="1500", h="950"):
    t = new_target()
    i = 0
    async with websockets.connect(t["webSocketDebuggerUrl"], max_size=400 * 1024 * 1024) as ws:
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

        async def ev(expr):
            r = await send("Runtime.evaluate", expression=expr,
                           returnByValue=True, awaitPromise=True)
            if r.get("exceptionDetails"):
                return "JSERR " + json.dumps(r["exceptionDetails"])[:400]
            return r.get("result", {}).get("value")

        await send("Page.enable")
        await send("Runtime.enable")
        await send("Emulation.setDeviceMetricsOverride", width=int(w), height=int(h),
                   deviceScaleFactor=1, mobile=False)
        await send("Page.navigate", url=url)
        await asyncio.sleep(3.5)

        # build the export through the app's own code path, then hand back base64
        b64 = await ev("""(async () => {
            localStorage.clear();
            document.querySelector('#tabMap').click();
            const r = document.querySelector('#epRange');
            r.value = %s; r.dispatchEvent(new Event('input', {bubbles:true}));
            await new Promise(z => setTimeout(z, 900));
            // reuse the real exporter, but capture the blob instead of downloading
            let captured = null;
            const realClick = HTMLAnchorElement.prototype.click;
            HTMLAnchorElement.prototype.click = function () {
                if (this.download) { captured = this.href; return; }
                return realClick.apply(this, arguments);
            };
            await exportPNG();
            HTMLAnchorElement.prototype.click = realClick;
            if (!captured) return 'NO_BLOB';
            const blob = await fetch(captured).then(r => r.blob());
            const buf = await blob.arrayBuffer();
            let s = ''; const bytes = new Uint8Array(buf);
            const CH = 0x8000;
            for (let i = 0; i < bytes.length; i += CH)
                s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
            return btoa(s);
        })()""" % ep)

        if not isinstance(b64, str) or b64 in ("NO_BLOB",) or b64.startswith("JSERR"):
            print("FAILED:", str(b64)[:400])
        else:
            data = base64.b64decode(b64)
            open(out, "wb").write(data)
            print(f"SAVED {out} ({len(data)} bytes)")

    try:
        urllib.request.urlopen(f"{CDP}/json/close/{t['id']}", timeout=10).read()
    except Exception:
        pass


asyncio.run(main(*sys.argv[1:]))
