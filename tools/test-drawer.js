(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const o = {};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const r = document.querySelector('#epRange');
  r.value = 46; r.dispatchEvent(new Event('input', {bubbles: true}));
  await w(700);

  const side = document.querySelector('#side');
  const body = document.querySelector('#sheetBody');
  const vh = () => Math.round(side.getBoundingClientRect().height / innerHeight * 100);

  document.querySelector('.leaf').click();
  await w(500);
  o.after_select = vh();

  // helper: synthesise a touch drag on an element
  const drag = async (el, fromY, steps, hold = 40) => {
    const b = el.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const pe = (t, y) => el.dispatchEvent(new PointerEvent(t, {
      pointerId: 21, pointerType: 'touch', isPrimary: true,
      clientX: x, clientY: y, bubbles: true, cancelable: true
    }));
    pe('pointerdown', fromY); await w(hold);
    for (const y of steps) { pe('pointermove', y); await w(hold); }
    pe('pointerup', steps[steps.length - 1]); await w(480);
  };

  // ---- 1. drag UP on the CARD BODY should expand the sheet ----
  const bb = () => body.getBoundingClientRect();
  const startY = bb().top + 60;
  await drag(body, startY, [startY - 80, startY - 200, startY - 330, startY - 430], 45);
  o.body_drag_up = vh();
  o.body_drag_up_worked = o.body_drag_up > o.after_select + 10;

  // ---- 2. drag DOWN on the card body should retract it ----
  const s2 = bb().top + 60;
  await drag(body, s2, [s2 + 90, s2 + 220, s2 + 360, s2 + 470], 45);
  o.body_drag_down = vh();
  o.body_drag_down_worked = o.body_drag_down < o.body_drag_up - 10;

  // ---- 3. a hard flick UP should go all the way to full ----
  const s3 = bb().top + 50;
  await drag(body, s3, [s3 - 120, s3 - 300, s3 - 520], 12);   // fast = flick
  o.flick_up = vh();
  o.flick_reaches_full = o.flick_up >= 85;

  // ---- 4. scrolling mid-content must NOT resize the sheet ----
  body.scrollTop = 120;
  await w(120);
  const before = vh();
  const s4 = bb().top + 80;
  await drag(body, s4, [s4 + 60, s4 + 140], 45);
  o.sheet_while_scrolled = vh();
  o.scroll_does_not_resize = Math.abs(o.sheet_while_scrolled - before) < 6;

  // ---- 5. handle tap still cycles ----
  body.scrollTop = 0; await w(100);
  const g = document.querySelector('#grip'), gb = g.getBoundingClientRect();
  const tap = () => {
    ['pointerdown', 'pointerup'].forEach(t => g.dispatchEvent(new PointerEvent(t, {
      pointerId: 31, pointerType: 'touch', isPrimary: true,
      clientX: gb.left + gb.width / 2, clientY: gb.top + 8, bubbles: true, cancelable: true
    })));
  };
  tap(); await w(450);
  o.after_tap = vh();

  return JSON.stringify(o, null, 1);
})()
