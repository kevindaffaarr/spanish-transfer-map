(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const out = {};
  localStorage.clear();

  const r = document.querySelector('#epRange');
  r.value = 68; r.dispatchEvent(new Event('input', {bubbles: true}));
  await wait(600);

  // --- 1. default state must be fully expanded ---
  const subs = () => document.querySelectorAll('.leaf.sub').length;
  const parents = () => [...document.querySelectorAll('.leaf.haskids')];
  out.default_subs_visible = subs();
  out.parents_with_kids = parents().length;
  out.twist_handles = document.querySelectorAll('.twist').length;

  // --- 2. collapse one parent, its children should vanish ---
  const p = parents().find(e => /it, him/i.test(e.textContent)) || parents()[0];
  out.collapsing = p.querySelector('.lt').textContent;
  p.click();
  await wait(400);
  out.subs_after_collapse = subs();
  out.collapsed_class_applied = !!document.querySelector('.leaf.collapsed');

  // --- 3. expand again, children return ---
  const p2 = [...document.querySelectorAll('.leaf.haskids')].find(e => e.querySelector('.lt').textContent === out.collapsing);
  p2.click();
  await wait(400);
  out.subs_after_expand = subs();

  // --- 4. overlap check while one branch is collapsed ---
  p2.click(); await wait(400);
  const boxes = [...document.querySelectorAll('.leaf,.bnode,.hub')].map(el => ({
    x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: el.offsetWidth, h: el.offsetHeight
  }));
  let bad = 0;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x) > 1 && Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y) > 1) bad++;
  }
  out.overlaps_while_collapsed = bad;
  p2.click(); await wait(300);

  // --- 5. vocabulary tab grows with episodes ---
  document.querySelector('#tabVocab').click(); await wait(400);
  const count = () => document.querySelectorAll('.vcard').length;
  out.vocab_at_68 = count();
  r.value = 12; r.dispatchEvent(new Event('input', {bubbles: true})); await wait(400);
  out.vocab_at_12 = count();
  r.value = 1; r.dispatchEvent(new Event('input', {bubbles: true})); await wait(400);
  out.vocab_at_1 = count();
  r.value = 68; r.dispatchEvent(new Event('input', {bubbles: true})); await wait(400);
  out.vocab_back_at_68 = count();
  out.vocab_sections = document.querySelectorAll('.vsec').length;

  // --- 6. vocab search ---
  const si = document.querySelector('#vSearch');
  si.value = 'hablamos'; si.dispatchEvent(new Event('input', {bubbles: true}));
  await wait(400);
  out.search_hits = document.querySelectorAll('.vcard').length;
  const si2 = document.querySelector('#vSearch');
  si2.value = ''; si2.dispatchEvent(new Event('input', {bubbles: true}));
  await wait(300);

  out.console_errors = window.__errs || 0;
  return JSON.stringify(out, null, 1);
})()
