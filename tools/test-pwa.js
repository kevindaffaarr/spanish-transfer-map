(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const o = {};
  const reg = await navigator.serviceWorker.getRegistration();
  o.sw_registered = !!reg;
  o.sw_scope = reg && reg.scope;
  for (let i = 0; i < 40 && !navigator.serviceWorker.controller; i++) await w(250);
  o.sw_controlling = !!navigator.serviceWorker.controller;

  const names = await caches.keys();
  o.cache_names = names;
  const c = await caches.open(names[0] || 'transfer-map-v3');
  const keys = await c.keys();
  o.cached = keys.map(k => new URL(k.url).pathname).sort();

  // manifest reachable and parseable
  const m = await fetch('manifest.webmanifest').then(r => r.json()).catch(e => ({err: String(e)}));
  o.manifest_name = m.name;
  o.manifest_display = m.display;
  o.manifest_icons = (m.icons || []).length;
  o.has_maskable = (m.icons || []).some(i => i.purpose === 'maskable');

  // icons actually serve as images
  o.icon_status = {};
  for (const p of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png']) {
    const r = await fetch(p).catch(() => null);
    o.icon_status[p] = r ? `${r.status} ${r.headers.get('content-type')}` : 'FAIL';
  }
  return JSON.stringify(o, null, 1);
})()
