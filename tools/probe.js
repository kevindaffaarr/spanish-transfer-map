(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const r = document.querySelector('#epRange');
  if (!r) return 'NO SLIDER';
  r.value = 68;
  r.dispatchEvent(new Event('input', {bubbles: true}));
  await wait(700);
  document.querySelector('#zFit').click();
  await wait(400);

  // overlap detection on absolute layout boxes (pre-transform coordinates)
  const boxes = [...document.querySelectorAll('.leaf,.bnode,.hub')].map(el => ({
    tag: el.className.split(' ')[0],
    id: el.dataset.id || (el.querySelector('h3')?.textContent) || 'hub',
    x: parseFloat(el.style.left), y: parseFloat(el.style.top),
    w: el.offsetWidth, h: el.offsetHeight
  }));
  const bad = [];
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) bad.push({a: a.id, b: b.id, ox: Math.round(ox), oy: Math.round(oy)});
    }
  const c = document.querySelector('#canvas');
  return JSON.stringify({
    nodes: boxes.length,
    canvas: [c.dataset.w, c.dataset.h],
    overlaps: bad.length,
    sample: bad.slice(0, 6),
    wires: document.querySelectorAll('#wires path').length,
    zoom: document.querySelector('#zVal').textContent
  });
})()
