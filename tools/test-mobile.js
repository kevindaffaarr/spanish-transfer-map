(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const o = {};
  localStorage.clear();
  const stage = document.querySelector('#stage');

  document.querySelector('#tabMap').click();
  const r = document.querySelector('#epRange');
  r.value = 40; r.dispatchEvent(new Event('input', {bubbles: true}));
  await w(700);

  // ---- pinch zoom via synthetic two-finger pointer events ----
  const box = stage.getBoundingClientRect();
  const zoomOf = () => parseFloat(document.querySelector('#zVal').textContent);
  o.zoom_before = zoomOf();

  const pe = (type, id, x, y) => stage.dispatchEvent(new PointerEvent(type, {
    pointerId: id, pointerType: 'touch', isPrimary: id === 1,
    clientX: box.left + x, clientY: box.top + y, bubbles: true, cancelable: true
  }));
  // two fingers 100px apart, spread to 300px
  pe('pointerdown', 1, 300, 300); pe('pointerdown', 2, 400, 300);
  await w(60);
  for (const d of [140, 180, 220, 260, 300]) {
    pe('pointermove', 1, 350 - d / 2, 300);
    pe('pointermove', 2, 350 + d / 2, 300);
    await w(35);
  }
  o.zoom_after_spread = zoomOf();
  pe('pointerup', 1, 200, 300); pe('pointerup', 2, 500, 300);
  await w(120);
  // pinch back in
  pe('pointerdown', 3, 250, 300); pe('pointerdown', 4, 450, 300);
  await w(60);
  for (const d of [160, 120, 80, 50]) {
    pe('pointermove', 3, 350 - d / 2, 300);
    pe('pointermove', 4, 350 + d / 2, 300);
    await w(35);
  }
  o.zoom_after_squeeze = zoomOf();
  pe('pointerup', 3, 330, 300); pe('pointerup', 4, 370, 300);
  await w(100);
  o.pinch_works = o.zoom_after_spread > o.zoom_before + 5 && o.zoom_after_squeeze < o.zoom_after_spread - 5;

  // single-finger pan must still work after pinching
  const tx = () => document.querySelector('#canvas').style.transform;
  const before = tx();
  pe('pointerdown', 5, 300, 400); await w(40);
  pe('pointermove', 5, 380, 430); await w(60);
  pe('pointerup', 5, 380, 430); await w(60);
  o.pan_still_works = tx() !== before;

  // ---- bottom sheet ----
  const side = document.querySelector('#side');
  const grip = document.querySelector('#grip');
  const sheetVh = () => Math.round(side.getBoundingClientRect().height / innerHeight * 100);
  o.sheet_start = sheetVh();
  o.grip_visible = getComputedStyle(grip).display !== 'none';

  const leaf = document.querySelector('.leaf');
  leaf.click(); await w(450);
  o.sheet_after_select = sheetVh();
  o.grip_label = document.querySelector('#gripLabel').textContent.slice(0, 28);

  // drag the grip upward to fill the screen
  const gb = grip.getBoundingClientRect();
  const ge = (type, x, y) => grip.dispatchEvent(new PointerEvent(type, {
    pointerId: 9, pointerType: 'touch', isPrimary: true,
    clientX: x, clientY: y, bubbles: true, cancelable: true
  }));
  ge('pointerdown', gb.left + gb.width / 2, gb.top + 8); await w(40);
  for (const dy of [60, 160, 260, 380, 500]) { ge('pointermove', gb.left + gb.width / 2, gb.top + 8 - dy); await w(35); }
  ge('pointerup', gb.left + gb.width / 2, gb.top + 8 - 500); await w(420);
  o.sheet_after_drag_up = sheetVh();
  o.sheet_expanded = o.sheet_after_drag_up > 70;
  o.body_scrollable = document.querySelector('#sheetBody').scrollHeight > 0;

  // tap cycles the snap points
  ge('pointerdown', gb.left + gb.width / 2, gb.top + 8); await w(30);
  ge('pointerup', gb.left + gb.width / 2, gb.top + 8); await w(420);
  o.sheet_after_tap = sheetVh();

  o.donate_button_gone = !document.body.innerHTML.includes('Donate to Language Transfer');
  o.paypal_support_link_gone = !document.body.innerHTML.includes('languagetransfer.org/support');
  return JSON.stringify(o, null, 1);
})()
