(() => {
  const r = document.querySelector('#dockRange') || document.querySelector('#episodeRange');
  r.value = 45;
  r.dispatchEvent(new Event('input', {bubbles:true}));
  return 'set 45';
})()
