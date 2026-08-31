(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const o = {};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const r = document.querySelector('#epRange');
  r.value = 46; r.dispatchEvent(new Event('input', {bubbles: true}));
  await w(700);

  const zoom = () => parseFloat(document.querySelector('#zVal').textContent);
  const side = document.querySelector('#side');
  const vh = () => Math.round(side.getBoundingClientRect().height / innerHeight * 100);

  // real tap (pointer + click), not a synthetic .click(), so overlap counts
  const tap = id => {
    const el = document.querySelector(id), b = el.getBoundingClientRect();
    const x = Math.round(b.left + b.width / 2), y = Math.round(b.top + b.height / 2);
    const top = document.elementFromPoint(x, y);
    if (!(top === el || el.contains(top))) return 'BLOCKED by ' + (top && (top.id || top.className));
    ['pointerdown', 'pointerup', 'click'].forEach(t => el.dispatchEvent(
      t === 'click' ? new MouseEvent('click', {bubbles: true, clientX: x, clientY: y})
        : new PointerEvent(t, {pointerId: 55, pointerType: 'touch', isPrimary: true,
            clientX: x, clientY: y, bubbles: true, cancelable: true})));
    return 'tapped';
  };

  // ---- with the drawer at peek height ----
  o.zoom_start = zoom();
  o.tap_zIn = tap('#zIn'); await w(250);
  o.zoom_after_in = zoom();
  o.tap_zFit = tap('#zFit'); await w(350);
  o.zoom_after_fit = zoom();
  o.fit_changed_zoom = o.zoom_after_fit !== o.zoom_after_in;

  // ---- now open the drawer FULL and check the tools survive ----
  document.querySelector('.leaf').click(); await w(400);
  const g = document.querySelector('#grip'), gb = g.getBoundingClientRect();
  const pe = (t, y) => g.dispatchEvent(new PointerEvent(t, {pointerId: 66, pointerType: 'touch',
    isPrimary: true, clientX: gb.left + gb.width / 2, clientY: y, bubbles: true, cancelable: true}));
  pe('pointerdown', gb.top + 8); await w(40);
  for (const d of [120, 300, 500]) { pe('pointermove', gb.top + 8 - d); await w(40); }
  pe('pointerup', gb.top + 8 - 500); await w(500);
  o.sheet_full = vh();

  const tb = document.querySelector('.tools').getBoundingClientRect();
  o.tools_still_visible = tb.top >= 0 && tb.bottom <= innerHeight;
  o.tools_above_sheet = tb.bottom <= side.getBoundingClientRect().top + 1;

  // export must still be tappable with the sheet wide open
  let dl = null;
  const realClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download) { dl = this.download; return; } return realClick.apply(this, arguments); };
  o.tap_zPng = tap('#zPng');
  for (let i = 0; i < 50 && !dl; i++) await w(150);
  HTMLAnchorElement.prototype.click = realClick;
  o.png_downloaded = dl;

  return JSON.stringify(o, null, 1);
})()
