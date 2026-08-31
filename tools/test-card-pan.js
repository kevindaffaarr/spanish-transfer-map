(async () => {
  const w=ms=>new Promise(r=>setTimeout(r,ms));
  const out={};
  localStorage.clear();
  document.querySelector('#tabMap').click();
  const range=document.querySelector('#epRange');
  range.value=46; range.dispatchEvent(new Event('input',{bubbles:true}));
  await w(650);
  const card=document.querySelector('.leaf');
  const stage=document.querySelector('#stage');
  const point=()=>{const r=card.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};};
  const emit=(type,id,x,y)=>card.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  const before={x:S.x,y:S.y,sel:S.sel,card:card.dataset.id};
  let p=point();
  // Small movement should remain a tap, not pan.
  emit('pointerdown',10,p.x,p.y); emit('pointermove',10,p.x+3,p.y+3); emit('pointerup',10,p.x+3,p.y+3);
  await w(120);
  out.small_move={x:S.x,y:S.y,sel:S.sel};
  // A large drag starting on the card should pan the canvas.
  p=point(); const start={x:p.x,y:p.y};
  emit('pointerdown',11,start.x,start.y);
  emit('pointermove',11,start.x+80,start.y+45);
  emit('pointermove',11,start.x+140,start.y+75);
  emit('pointerup',11,start.x+140,start.y+75);
  await w(180);
  out.large_drag={x:S.x,y:S.y,sel:S.sel,card:card.dataset.id};
  out.pan_dx=Math.round(S.x-before.x); out.pan_dy=Math.round(S.y-before.y);
  out.pan_worked=Math.abs(out.pan_dx)>30 && Math.abs(out.pan_dy)>20;
  out.selection_unchanged=out.large_drag.sel===before.sel;
  out.card_still_in_dom=!!document.querySelector('.leaf[data-id="'+before.card+'"]');
  // Branch card should also initiate a pan.
  const branch=document.querySelector('.bnode');
  p=(()=>{const r=branch.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})();
  const bx=S.x,by=S.y;
  const emitB=(type,x,y)=>branch.dispatchEvent(new PointerEvent(type,{pointerId:12,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,bubbles:true,cancelable:true}));
  emitB('pointerdown',p.x,p.y); emitB('pointermove',p.x-90,p.y+35); emitB('pointerup',p.x-90,p.y+35);
  await w(100);
  out.branch_pan_dx=Math.round(S.x-bx); out.branch_pan_worked=Math.abs(out.branch_pan_dx)>30;
  return JSON.stringify(out,null,1);
})()
