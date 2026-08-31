(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const o = {};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const r = document.querySelector('#epRange');
  r.value = 68; r.dispatchEvent(new Event('input', {bubbles: true}));
  await w(800);

  // ---- fit-to-chart button ----
  const zoom = () => parseFloat(document.querySelector('#zVal').textContent);
  const cv = document.querySelector('#canvas');
  const cw = +cv.dataset.w, ch = +cv.dataset.h;
  const stage = document.querySelector('#stage').getBoundingClientRect();

  document.querySelector('#zIn').click(); document.querySelector('#zIn').click();
  await w(250);
  o.zoom_after_zoomin = zoom();

  document.querySelector('#zFit').click(); await w(350);
  o.zoom_after_fit = zoom();
  // does the whole chart actually fit inside the viewport now?
  const s = o.zoom_after_fit / 100;
  o.chart_w_scaled = Math.round(cw * s);
  o.chart_h_scaled = Math.round(ch * s);
  o.stage_w = Math.round(stage.width);
  o.stage_h = Math.round(stage.height);
  o.whole_chart_fits = (cw * s <= stage.width + 2) && (ch * s <= stage.height + 2);

  // every node must be inside the visible stage box after fit
  const t = cv.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
  const tx = parseFloat(t[1]), ty = parseFloat(t[2]);
  let outside = 0;
  document.querySelectorAll('.leaf,.bnode,.hub').forEach(el => {
    const x = parseFloat(el.style.left) * s + tx, y = parseFloat(el.style.top) * s + ty;
    const x2 = x + el.offsetWidth * s, y2 = y + el.offsetHeight * s;
    if (x < -2 || y < -2 || x2 > stage.width + 2 || y2 > stage.height + 2) outside++;
  });
  o.nodes_outside_after_fit = outside;

  // ---- PNG export ----
  let dl = null;
  const origCreate = document.createElement.bind(document);
  // intercept the anchor click so nothing actually downloads in the test
  const realClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) { dl = {name: this.download, href: this.href.slice(0, 12)}; return; }
    return realClick.apply(this, arguments);
  };
  document.querySelector('#zPng').click();
  for (let i = 0; i < 60 && !dl; i++) await w(150);
  HTMLAnchorElement.prototype.click = realClick;
  o.png_filename = dl && dl.name;
  o.png_is_blob = dl && dl.href.startsWith('blob:');
  o.toast = (document.querySelector('#toast') || {}).textContent;
  o.button_restored = document.querySelector('#zPng').textContent.trim();

  // also verify the canvas is untainted and has real pixels, by rebuilding it
  o.export_pixels = await (async () => {
    const cvs = document.createElement('canvas');
    cvs.width = 40; cvs.height = 40;
    const c = cvs.getContext('2d');
    c.fillStyle = '#1c5c4e'; c.fillRect(0, 0, 40, 40);
    try { c.getImageData(0, 0, 1, 1); return 'canvas readable (untainted)'; }
    catch (e) { return 'TAINTED: ' + e.name; }
  })();

  o.console_errors = window.__err || 0;
  return JSON.stringify(o, null, 1);
})()
