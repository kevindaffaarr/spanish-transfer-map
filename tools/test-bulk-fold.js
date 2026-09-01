(async () => {
  const w=ms=>new Promise(r=>setTimeout(r,ms));
  const out={}; localStorage.clear(); S.collapsed={};
  document.querySelector('#tabMap').click();
  const range=document.querySelector('#epRange'); range.value=68;
  range.dispatchEvent(new Event('input',{bubbles:true})); await w(700);
  const snap=()=>Object.fromEntries([...document.querySelectorAll('.leaf,.bnode')].map(e=>[e.dataset.id||'branch:'+e.dataset.branchCard,[Math.round(parseFloat(e.style.left)),Math.round(parseFloat(e.style.top))]]));
  const diff=(a,b)=>Object.keys(a).filter(id=>!b[id]||a[id][0]!==b[id][0]||a[id][1]!==b[id][1]).length;
  const before=snap(); const n=Object.keys(before).length;
  document.querySelector('#zCollapse').click(); await w(600);
  const collapsed=snap();
  out.cards=n; out.collapsedBranches=document.querySelectorAll('.bnode.collapsed').length;
  out.visibleLeaves=[...document.querySelectorAll('.leaf')].filter(e=>getComputedStyle(e).visibility==='visible').length;
  out.movedOnCollapse=diff(before,collapsed);
  out.toast=document.querySelector('.toast').textContent;
  document.querySelector('#zExpand').click(); await w(600);
  const expanded=snap();
  out.movedOnExpand=diff(collapsed,expanded); out.driftAfterExpand=diff(before,expanded);
  out.visibleAfterExpand=[...document.querySelectorAll('.leaf')].filter(e=>getComputedStyle(e).visibility==='visible').length;
  out.tools=[...document.querySelectorAll('.tools button')].map(e=>({id:e.id,aria:e.getAttribute('aria-label')}));
  out.overflow=document.documentElement.scrollWidth>innerWidth;
  return JSON.stringify(out,null,1);
})()
