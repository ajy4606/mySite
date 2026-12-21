(() => {
  const root = document.documentElement;
  const pointerInput = () => root.setAttribute('data-pointer','');
  document.addEventListener('pointerdown', pointerInput, true);
  document.addEventListener('touchstart', pointerInput, {capture:true,passive:true});
  document.addEventListener('keydown', e => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) root.removeAttribute('data-pointer');
  },true);
  const scope=document.getElementById('installation');
  if(!scope) return;
  const find = selector => scope.querySelector(selector);
  const folio = find('.folio');
  // Display-only proofing. Control points at 64 / 128 / 212 and RGB bias in the lit wall.
  // Roll the bias off to zero in the shadows and at paper white.
  if (folio) {
    const grades = {
       4:[62,129,214, 6,-1,-2],
       8:[63,129,214,-3,0,4], 7:[63,128,214,-1,0,1], 6:[64,130,214,-1,0,2],
      14:[69,135,214,3,0,-3],
      54:[61,126,212,1,0,-1],16:[63,127,212,3,0,-4],56:[63,127,212,2,0,-3],
      18:[64,130,217,0,0,0],57:[64,130,217,0,0,0],
      19:[60,124,212,0,2,-2],55:[61,127,212,1,0,-1],
      21:[63,126,210,0,0,0],23:[69,134,216,-1,0,2],25:[63,128,214,2,0,-2],
      28:[69,135,213,0,-2,6],29:[70,135,211,0,-2,5],27:[66,131,211,0,-2,6],53:[67,133,212,0,-2,6],
      32:[68,132,215,-2,0,2],34:[63,131,214,2,-1,0],
      38:[57,126,216,0,0,1],37:[65,134,218,1,1,-3],36:[65,132,214,0,0,0],
      42:[66,133,215,0,0,-2],40:[66,133,215,0,0,-2],41:[65,132,215,1,0,-3],43:[63,129,212,1,0,-1],
      46:[68,132,213,0,0,0],45:[67,131,213,0,0,0],
      48:[71,137,216,2,0,-3],51:[69,134,215,0,0,0]
    };
    // Busan has warm reflected light below the rails and cool exhibition lights.
    // Each row is input, red, green, blue. Hold black and white at the endpoints.
    const vault = {
      11: [[0,0,0,0],[24,24,24,24],[56,61,62,63],[100,112,115,119],
           [144,158,159,161],[180,193,192,191],[212,222,219,215],
           [238,239,238,235],[255,255,255,255]],
      12: [[0,0,0,0],[24,23,23,23],[56,58,59,61],[100,106,108,111],
           [144,154,154,155],[180,191,190,189],[212,222,220,217],
           [238,241,240,238],[255,255,255,255]],
      10: [[0,0,0,0],[24,18,18,17],[56,48,46,44],[100,97,92,87],
           [144,146,139,132],[180,181,175,169],[212,208,203,198],
           [235,227,223,217],[248,239,238,235],[255,255,255,255]]
    };
    const svg = name => document.createElementNS('http://www.w3.org/2000/svg',name);
    const defs=svg('defs'), bank=svg('svg');
    bank.setAttribute('class','tones');
    bank.setAttribute('aria-hidden','true');
    bank.append(defs);
    scope.append(bank);
    for(const link of folio.querySelectorAll('[data-print]')) {
      const id=link.dataset.print;
      const points=vault[id];
      const filter=svg('filter'),curve=svg('feComponentTransfer');
      filter.id='tone-'+id;
      filter.setAttribute('color-interpolation-filters','sRGB');
      for(const attr of ['x','y']) filter.setAttribute(attr,'0%');
      for(const attr of ['width','height']) filter.setAttribute(attr,'100%');
      const inputs=points ? points.map(p=>p[0]) : [0,64,128,212,255];
      ['R','G','B'].forEach((channel,c)=>{
        let knots;
        if (points) {
          knots=points.map(p=>p[c+1]);
        } else {
          const [shadow,mid,high,...bias]=grades[id],d=bias[c];
          knots=[0,shadow+d*.25,mid+d*.66,high+d,255];
        }
        const fn=svg('feFunc'+channel);
        fn.setAttribute('type','table');
        fn.setAttribute('tableValues',Array.from({length:256},(_,x)=>{
          if(!x) return 0;
          const i=inputs.findIndex(n=>n>=x);
          const t=(x-inputs[i-1])/(inputs[i]-inputs[i-1]);
          return ((knots[i-1]*(1-t)+knots[i]*t)/255).toFixed(5);
        }).join(' '));
        curve.append(fn);
      });
      filter.append(curve);
      defs.append(filter);
    }
    // Resolve filters against this document even when the root base and SPA route differ.
    function refreshFilters(){
      const docURL = location.href.split('#')[0];
      for(const a of folio.querySelectorAll('[data-print]')){
        a.querySelector('img').style.filter='url("'+docURL+'#tone-'+a.dataset.print+'")';
      }
    }
    refreshFilters();
    const view=scope.closest('.view');
    if(view) new MutationObserver(()=>{if(view.classList.contains('active')) refreshFilters()})
      .observe(view,{attributes:true,attributeFilter:['class']});
    addEventListener('popstate',refreshFilters);
  }
  const entries = Array.from(scope.querySelectorAll('.enlarge'));
  const dialog = find('dialog');
  if (!dialog?.showModal) return;
  const frame = find('.frame'), photo = find('.frame img');
  let current = 0, trigger, start;
  const number = n => String(n).padStart(2,'0');
  function display(index) {
    current = (index + entries.length) % entries.length;
    const link = entries[current];
    const source=link.querySelector('img');
    if (folio) {
      const w=Number(source.getAttribute('width')), h=Number(source.getAttribute('height'));
      photo.style.setProperty('--native',w+'px');
      if (source.srcset && matchMedia('(max-width:740px)').matches) {
        photo.sizes='min(100vw, '+(w/h*100).toFixed(2)+'vh)';
        photo.srcset=source.srcset;
      } else {
        photo.removeAttribute('srcset');
        photo.removeAttribute('sizes');
      }
    }
    photo.src = link.href;
    photo.style.filter=source.style.filter;
    photo.alt = link.querySelector('img').alt || link.dataset.name + ' 포스터';
    find('#counter').textContent = number(current + 1) + ' / ' + number(entries.length);
    const name = link.dataset.name || link.parentElement.querySelector('figcaption strong').textContent;
    find('#work').textContent = name;
    find('#meta').textContent = link.dataset.detail.slice(name.length).replace(/^ · /,'');
  }
  function show(index){
    trigger=entries[index];
    display(index);
    if(!dialog.open)dialog.showModal();
  }
  function move(index){
    display(index);
    if(history.state?.installationPhoto!=null)
      history.replaceState({...history.state,installationPhoto:current},'');
  }
  function dismiss(){
    dialog.close();
    if(history.state?.installationPhoto!=null) history.back();
  }
  function sync(){
    const index=history.state?.installationPhoto;
    if(entries[index]) show(index);
    else if(dialog.open) dialog.close();
  }
  addEventListener('popstate',sync);
  addEventListener('pageshow',sync);
  entries.forEach((link, index) => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0) return;
      e.preventDefault();
      if (e.detail > 0) pointerInput();
      history.replaceState({...history.state,scrollY:window.scrollY},'');
      history.pushState({...history.state,installationPhoto:index},'');
      show(index);
    });
  });
  find('#close').addEventListener('click',dismiss);
  dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  dialog.addEventListener('close', () => {
    if(dialog.open) return;
    photo.removeAttribute('srcset');
    photo.removeAttribute('src');
    trigger?.focus({preventScroll:true});
    start = null;
  });
  find('#prev').addEventListener('click', () => move(current-1));
  find('#next').addEventListener('click', () => move(current+1));
  dialog.addEventListener('keydown', e => {
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    if (e.key === 'ArrowLeft') move(current-1);
    if (e.key === 'ArrowRight') move(current+1);
  });
  frame.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  frame.addEventListener('touchcancel', () => {start = null;});
  frame.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(48,Math.abs(dy)*1.6) && !(window.visualViewport?.scale > 1.05))
      move(current + (dx < 0 ? 1 : -1));
  },{passive:true});
})();
