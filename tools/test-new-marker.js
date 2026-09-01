(async () => {
  const w=ms=>new Promise(r=>setTimeout(r,ms));
  const out={};
  localStorage.clear(); S.collapsed={};
  document.querySelector('#tabMap').click();
  const range=document.querySelector('#epRange');
  const inspect=()=>({
    lesson:S.ep,
    marked:[...document.querySelectorAll('.leaf.new-now')].map(e=>e.dataset.id),
    markedCount:document.querySelectorAll('.leaf.new-now').length,
    markerText:[...document.querySelectorAll('.leaf.new-now')].every(e=>getComputedStyle(e,'::after').content.includes('NEW IN THIS LESSON')),
    overflow:document.documentElement.scrollWidth>innerWidth
  });
  range.value=14; range.dispatchEvent(new Event('input',{bubbles:true})); await w(700);
  out.lesson14=inspect();
  range.value=15; range.dispatchEvent(new Event('input',{bubbles:true})); await w(700);
  out.lesson15=inspect();
  out.changedSet=JSON.stringify(out.lesson14.marked)!==JSON.stringify(out.lesson15.marked);
  const stale=out.lesson15.marked.some(id=>{
    const t=TOPICS.find(t=>t.id===id); return !t.layers.some(l=>l.episode===15) ||
      Math.max(...t.layers.filter(l=>l.episode<=S.ep).map(l=>l.episode))!==15;
  });
  out.no_stale_markers=!stale;
  return JSON.stringify(out,null,1);
})()
