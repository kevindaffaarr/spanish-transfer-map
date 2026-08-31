(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const range = document.querySelector('#epRange');
  range.value = 68; range.dispatchEvent(new Event('input', {bubbles: true}));
  await w(900);

  const snap = () => {
    const m = {};
    document.querySelectorAll('.leaf').forEach(el => {
      m[el.dataset.id] = {
        x: Math.round(parseFloat(el.style.left)),
        y: Math.round(parseFloat(el.style.top)),
        vis: getComputedStyle(el).visibility === 'visible'
      };
    });
    document.querySelectorAll('.bnode').forEach(el => {
      m['branch:' + el.dataset.branchCard] = {
        x: Math.round(parseFloat(el.style.left)),
        y: Math.round(parseFloat(el.style.top)), vis: true};
    });
    return m;
  };
  const visCount = s => Object.values(s).filter(v => v.vis).length;
  const diff = (a, b) => {
    let n = 0, worst = 0;
    for (const id of Object.keys(a)) {
      const p = a[id], q = b[id];
      if (!q) { n++; continue; }
      const d = Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));
      if (d > 2) { n++; worst = Math.max(worst, d); }
    }
    return {moved: n, worst};
  };

  // find the branch with the MOST concepts
  const counts = [...document.querySelectorAll('.bnode')].map(el => {
    const id = el.dataset.branchCard;
    return {id, el, n: document.querySelectorAll('.leaf').length};
  });
  // count per branch via colour grouping is unreliable; instead fold each and measure
  const before = snap();
  out.total_cards = Object.keys(before).length;
  out.visible_before = visCount(before);
  out.canvas_before = [document.querySelector('#canvas').dataset.w,
                       document.querySelector('#canvas').dataset.h];

  // fold EVERY branch one at a time, assert nothing ever moves
  const results = [];
  for (const {id, el} of counts) {
    const b4 = snap();
    el.click(); await w(420);
    const af = snap();
    const d = diff(b4, af);
    results.push({branch: id, hidden: visCount(b4) - visCount(af),
                  moved: d.moved, worst: d.worst});
    el.click(); await w(420);   // unfold again
  }
  out.per_branch = results;
  out.max_moved_any_fold = Math.max(...results.map(r => r.moved));
  out.total_hidden_capacity = results.reduce((s, r) => s + r.hidden, 0);
  out.biggest_branch_hid = Math.max(...results.map(r => r.hidden));

  const after = snap();
  const back = diff(before, after);
  out.drift_after_all_toggles = back.moved;
  out.canvas_after = [document.querySelector('#canvas').dataset.w,
                      document.querySelector('#canvas').dataset.h];
  out.canvas_unchanged = out.canvas_before[0] === out.canvas_after[0] &&
                         out.canvas_before[1] === out.canvas_after[1];
  out.visible_restored = visCount(after) === out.visible_before;

  // fold several branches at once and confirm still no movement
  const some = counts.slice(0, 3);
  const b5 = snap();
  for (const {el} of some) { el.click(); await w(280); }
  const af5 = snap();
  const d5 = diff(b5, af5);
  out.multi_fold_moved = d5.moved;
  out.multi_fold_hidden = visCount(b5) - visCount(af5);

  const vis = [...document.querySelectorAll('.leaf,.bnode')]
    .filter(el => getComputedStyle(el).visibility === 'visible')
    .map(el => el.getBoundingClientRect());
  let ov = 0;
  for (let i = 0; i < vis.length; i++)
    for (let j = i + 1; j < vis.length; j++) {
      const a = vis[i], b = vis[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 &&
          a.top < b.bottom - 1 && b.top < a.bottom - 1) ov++;
    }
  out.overlaps_multi_fold = ov;

  return JSON.stringify(out, null, 1);
})()
