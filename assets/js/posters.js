(() => {
  const wall=document.querySelector('.poster-wall');
  const viewer=document.getElementById('poster-view');
  if(!wall || !viewer?.showModal) return;
  const items=Array.from(wall.querySelectorAll('a'));
  const get=s=>viewer.querySelector(s);
  const image=get('.pv-image img'), visit=get('.pv-caption a');
  const strip=get('.pv-strip');
  const thumbs=[];
  let current=-1, opener, start;
  const count=n=>String(n).padStart(2,'0');
  function select(index) {
    current=(index+items.length)%items.length;
    const a=items[current];
    image.alt=a.querySelector('img').alt;
    image.src=a.href;
    get('.pv-caption h2').textContent=a.dataset.title;
    get('.pv-caption p').textContent=a.dataset.meta;
    get('.pv-status span').textContent=count(current+1)+' / '+count(items.length);
    visit.hidden=!a.dataset.visit;
    if (visit.hidden) visit.removeAttribute('href');
    else visit.href=a.dataset.visit;
    thumbs.forEach((b,i)=>{
      if(i===current) b.setAttribute('aria-current','true');
      else b.removeAttribute('aria-current');
    });
  }
  function thumbnails(){
    if(thumbs.length) return;
    for(const row of wall.children){
      const line=document.createElement('div');
      line.className='poster-line';
      for(const a of row.children){
        const b=document.createElement('button'),i=thumbs.length;
        b.style.cssText=a.style.cssText;
        b.type='button';
        b.setAttribute('aria-label',a.dataset.title);
        const img=a.querySelector('img').cloneNode();
        img.alt='';img.loading='eager';
        b.append(img);
        b.addEventListener('click',()=>move(i));
        thumbs.push(b);line.append(b);
      }
      strip.append(line);
    }
  }
  function move(index){
    select(index);
    if(history.state?.poster) history.replaceState({...history.state,poster:items[current].id},'');
  }
  function show(index){
    opener=items[index];
    thumbnails();select(index);
    if(!viewer.open) viewer.showModal();
  }
  function close(){
    viewer.close();
    if(history.state?.poster) history.back();
  }
  items.forEach((item,i)=>{
    item.setAttribute('aria-haspopup','dialog');
    item.addEventListener('click',e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0) return;
      e.preventDefault();
      history.replaceState({...history.state,scrollY:window.scrollY},'');
      history.pushState({...history.state,poster:item.id},'');
      show(i);
    });
  });
  get('.pv-status button').addEventListener('click',close);
  get('.pv-prev').addEventListener('click',()=>move(current-1));
  get('.pv-next').addEventListener('click',()=>move(current+1));
  viewer.addEventListener('cancel',e=>{e.preventDefault();close()});
  viewer.addEventListener('close',()=>{
    start=null;
    if(!viewer.open) opener?.focus({preventScroll:true});
  });
  viewer.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();move(current+(e.key==='ArrowRight'?1:-1));
    }
  });
  visit.addEventListener('click',e=>{
    if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey) viewer.close();
  });
  const sync=()=>{
    const id=history.state?.poster,index=items.findIndex(a=>a.id===id);
    if(index>=0) show(index);
    else if(viewer.open) viewer.close();
  };
  addEventListener('popstate',sync);
  addEventListener('pageshow',sync);
  const area=get('.pv-image');
  area.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  area.addEventListener('touchcancel',()=>{start=null});
  area.addEventListener('touchend',e=>{
    if(!start)return;
    const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(x)>Math.max(46,1.5*Math.abs(y))&&!(window.visualViewport?.scale>1.05))move(current+(x<0?1:-1));
  },{passive:true});
})();
