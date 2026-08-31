(async () => {
  const w = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const range = document.querySelector('#epRange');
  range.value = 46; range.dispatchEvent(new Event('input', {bubbles: true}));
  await w(800);

  // snapshot canvas-space position of every card, plus what is visible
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
        y: Math.round(parseFloat(el.style.top)),
        vis: true
      };
    });
    return m;
  };
  const canvasSize = () => {
    const c = document.querySelector('#canvas');
    return [c.dataset.w, c.dataset.h];
  };

  const before = snap();
  out.size_before = canvasSize();
  out.cards_before = Object.keys(before).length;
  out.visible_before = Object.values(before).filter(v => v.vis).length;

  // pick a branch with several concepts, and remember a card in ANOTHER branch
  const branches = [...document.querySelectorAll('.bnode')];
  const target = branches[0].dataset.branchCard;
  const otherLeaf = [...document.querySelectorAll('.leaf')]
    .find(el => !el.classList.contains('is-hidden'));
  const watchId = otherLeaf.dataset.id;
  out.watched_card = watchId;

  // ---- fold a whole branch ----
  branches[0].click();
  await w(600);
  const afterFold = snap();
  out.size_after_fold = canvasSize();
  out.visible_after_fold = Object.values(afterFold).filter(v => v.vis).length;

  // how many cards MOVED (the whole point of the fix)
  const moved = [];
  for (const id of Object.keys(before)) {
    const a = before[id], b = afterFold[id];
    if (!b) { moved.push({id, reason: 'vanished'}); continue; }
    const dx = Math.abs(a.x - b.x), dy = Math.abs(a.y - b.y);
    if (dx > 2 || dy > 2) moved.push({id, dx, dy});
  }
  out.moved_count_after_fold = moved.length;
  out.moved_sample = moved.slice(0, 6);
  out.watched_moved = (() => {
    const a = before[watchId], b = afterFold[watchId];
    return b ? {dx: Math.abs(a.x - b.x), dy: Math.abs(a.y - b.y)} : 'vanished';
  })();
  out.fold_actually_hid_cards = out.visible_after_fold < out.visible_before;

  // ---- unfold again: must return to the exact original arrangement ----
  document.querySelector(`.bnode[data-branch-card="${target}"]`).click();
  await w(600);
  const afterUnfold = snap();
  let drift = 0;
  for (const id of Object.keys(before)) {
    const a = before[id], b = afterUnfold[id];
    if (!b || Math.abs(a.x - b.x) > 2 || Math.abs(a.y - b.y) > 2) drift++;
  }
  out.drift_after_unfold = drift;
  out.visible_after_unfold = Object.values(afterUnfold).filter(v => v.vis).length;
  out.restores_exactly = drift === 0 && out.visible_after_unfold === out.visible_before;

  // ---- fold a single concept's sub-branches ----
  const withKids = document.querySelector('.leaf.haskids');
  if (withKids) {
    const kidId = withKids.dataset.id;
    const b4 = snap();
    withKids.click();
    await w(600);
    const af = snap();
    let m2 = 0;
    for (const id of Object.keys(b4)) {
      const a = b4[id], b = af[id];
      if (!b || Math.abs(a.x - b.x) > 2 || Math.abs(a.y - b.y) > 2) m2++;
    }
    out.subfold_card = kidId;
    out.moved_after_subfold = m2;
    out.subfold_hid_cards = Object.values(af).filter(v => v.vis).length <
                            Object.values(b4).filter(v => v.vis).length;
  }

  // overlap check among VISIBLE cards only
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
  out.overlaps = ov;

  return JSON.stringify(out, null, 1);
})()
