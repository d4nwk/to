
(() => {
  const identity = document.querySelector('#case-study-content #identity');
  const clients = document.querySelector('#case-study-content #clients');
  if (identity && clients && identity.parentElement === clients.parentElement) {
    identity.parentElement.insertBefore(clients, identity);
    window.dispatchEvent(new Event('portfolio-case-ready'));
  }
})();

(function(){
  const dialog=document.getElementById('imageDialog'),image=document.getElementById('dialogImage'),label=document.getElementById('dialogTitle');
  document.querySelectorAll('[data-zoom], [data-open]').forEach(button=>button.addEventListener('click',()=>{
    const preview=button.querySelector('img');
    image.src=button.dataset.zoom||button.dataset.open||preview?.src;
    image.alt=preview?.alt||'';
    label.textContent=window.getCaseStudyFigureCaption(button)||image.alt||'Full-length image';
    dialog.showModal();
    document.getElementById('dialogScroll').scrollTop=0;
  }));
  document.getElementById('dialogClose').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  const frame=document.querySelector('#case-study-content .v12-map-panel'),iframe=frame?.querySelector('iframe');
  function connectMapScroll(){
    iframe?.contentWindow?.postMessage({type:'portfolio-map-scroll-connect'},'*');
  }
  window.addEventListener('message',event=>{
    if(event.source!==iframe?.contentWindow||event.data?.type!=='portfolio-map-wheel'||event.data.ctrlKey)return;
    const scroller=frame?.closest('.case-study-scroll');
    if(!scroller)return;
    const unit=event.data.deltaMode===1?16:event.data.deltaMode===2?scroller.clientHeight:1;
    scroller.scrollBy({top:event.data.deltaY*unit,left:event.data.deltaX*unit,behavior:'instant'});
  });
  iframe?.addEventListener('load',connectMapScroll);
  connectMapScroll();

  /* Home/About source: six staggered peaks, 7s lifecycle, growing 5–14px
     strokes, and two arms whose dash patterns both start at the apex.
     A single canvas supplies geometry and phase across both color variants. */
  (function mountOriginalPeaks(){
    const canvas=document.getElementById('brandPeaksPrimary');
    const pair=canvas?.closest('.brand-hero-pair');
    if(!canvas||!pair)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const primary=pair.querySelector('.brand-variant--primary');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CYCLE=7000,SPAWN=CYCLE/6,OFFSET=SPAWN*5;
    const start=performance.now();
    const SOURCE_HEIGHT=720;
    let width=0,height=0,dpr=1,scale=1,canvasLeft=0,stroke,onScreen=false,raf=0;
    function dashFor(p){
      const period=46*scale;
      if(p<.05)return [2.4*scale,period-2.4*scale];
      const dash=p*period,gap=period-dash;
      return gap<.8*scale?[]:[dash,gap];
    }
    function opacityFor(p){
      if(p<.12)return p/.12;
      if(p>.82)return Math.max(0,1-(p-.82)/.12);
      return 1;
    }
    function triangle(p){
      const alpha=opacityFor(p);if(alpha<=0)return;
      const apexX=canvasLeft+height*.98,apexY=height*(1.06-p*1.14);
      const delta=height-apexY;
      ctx.globalAlpha=alpha;
      ctx.strokeStyle=stroke;
      ctx.lineWidth=(5+p*9)*scale;
      ctx.lineCap='round';
      ctx.setLineDash(dashFor(p));
      // Both arms begin at the apex, keeping the dash pattern anchored there.
      ctx.beginPath();ctx.moveTo(apexX,apexY);
      ctx.lineTo(apexX-delta,height);ctx.stroke();
      ctx.beginPath();ctx.moveTo(apexX,apexY);
      ctx.lineTo(apexX+delta,height);ctx.stroke();
      ctx.globalAlpha=1;
    }
    function draw(now){
      if(!width||!height)return;
      ctx.clearRect(0,0,width,height);
      if(reduced){[.38,.52,.67].forEach(triangle);return}
      const t=now-start+OFFSET;
      for(let i=Math.floor((t-CYCLE)/SPAWN);i<=Math.floor(t/SPAWN);i++){
        const p=(t-i*SPAWN)/CYCLE;
        if(p>=0&&p<=1)triangle(p);
      }
    }
    function frame(now){
      raf=0;
      if(!onScreen||document.hidden)return;
      draw(now);
      if(!reduced)raf=requestAnimationFrame(frame);
    }
    function kick(){
      if(onScreen&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);
    }
    function resize(){
      // Layout is measured only on size changes, never on animation frames.
      const bounds=pair.getBoundingClientRect();
      width=bounds.width;height=bounds.height;
      if(!width||!height)return;
      // The supplied hero is 720px tall. Scale geometry, stroke, dash and dot
      // sizes as one unit, retaining its responsive left offset and 45° arms.
      scale=height/SOURCE_HEIGHT;
      const sourceWidth=width/scale;
      const sourceLeft=sourceWidth<=860?20:Math.max(48,sourceWidth/2-660);
      canvasLeft=sourceLeft*scale;
      dpr=Math.min(window.devicePixelRatio||1,2);
      canvas.width=Math.max(1,Math.round(width*dpr));
      canvas.height=Math.max(1,Math.round(height*dpr));
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const boundary=primary.getBoundingClientRect().height/height;
      stroke=ctx.createLinearGradient(0,0,0,height);
      stroke.addColorStop(0,'#f7fbfb');
      stroke.addColorStop(boundary,'#f7fbfb');
      stroke.addColorStop(boundary,'#ffffff');
      stroke.addColorStop(1,'#ffffff');
      if(onScreen)draw(performance.now());
      kick();
    }
    new ResizeObserver(resize).observe(pair);
    new ResizeObserver(resize).observe(primary);
    if('IntersectionObserver'in window){
      new IntersectionObserver(entries=>{
        onScreen=entries[0].isIntersecting;
        if(!onScreen&&raf){cancelAnimationFrame(raf);raf=0}
        kick();
      },{rootMargin:'160px'}).observe(pair);
    }else onScreen=true;
    document.addEventListener('visibilitychange',kick);
    window.addEventListener('resize',resize,{passive:true});
    resize();kick();
  })();

  /* Automatically demonstrate the existing hover SVG states, staggering
     their loops so each retains its original transitions and artwork. */
  (function cycleToolAnimations(){
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    const tools=[...document.querySelectorAll('.brand-tools-dark .esc-tool')];
    const timers=[];let visible=true;
    const section=document.querySelector('.brand-tools-dark');
    if('IntersectionObserver'in window&&section){
      new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(!visible)tools.forEach(el=>el.classList.remove('loop-active'));},{rootMargin:'170px'}).observe(section);
    }
    tools.forEach((el,i)=>{
      const beat=()=>{
        if(!visible||document.hidden)return;
        el.classList.add('loop-active');
        window.setTimeout(()=>el.classList.remove('loop-active'),1100);
      };
      window.setTimeout(()=>{beat();window.setInterval(beat,3300+i*160)},i*340);
    });
  })();
})();


// Case-study-only controls. All comparison imagery comes from source screenshots.
for(const b of document.querySelectorAll('.case-explorer-tabs button')) b.addEventListener('click',()=>{document.querySelectorAll('.case-explorer-tabs button').forEach(x=>x.setAttribute('aria-selected','false')); b.setAttribute('aria-selected','true');document.querySelectorAll('.case-explorer-panel').forEach(p=>p.classList.toggle('active',p.id===b.dataset.tab));});

(function(){
  const el=document.querySelector('.v12-hero');const cv=el?.querySelector('canvas.v12-hero-canvas');if(!el||!cv)return;
  function hex(s){s=s.trim().replace('#','');if(s.length===3)s=[...s].map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(s.slice(i,i+2),16));}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function fract(v){return v-Math.floor(v);}
  function hash(x,y,seed){return fract(Math.sin((x*127.1+y*311.7+seed*74.7)*.13)*43758.5453123);}
  function smooth(t){return t*t*(3-2*t);}
  function noise(x,y,seed){let ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);
    let a=hash(ix,iy,seed),b=hash(ix+1,iy,seed),c=hash(ix,iy+1,seed),d=hash(ix+1,iy+1,seed);
    return (a+(b-a)*fx)+(c+(d-c)*fx-a-(b-a)*fx)*fy;}
  function render(){
    const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
    // Low-res painting deliberately upsampled for soft, organic interlocking fields.
    const pw=clamp(Math.round(w/3),260,660),ph=clamp(Math.round(h/3),210,470);
    cv.width=pw;cv.height=ph;const ctx=cv.getContext('2d',{alpha:false});const image=ctx.createImageData(pw,ph);
    const styles=getComputedStyle(el),a=hex(styles.getPropertyValue('--hero-base')||'#11454a'),b=hex(styles.getPropertyValue('--hero-accent')||'#1faea8');
    const share=clamp(parseFloat(el.dataset.accentShare||'0.25'),0,1);
    for(let y=0;y<ph;y++){for(let x=0;x<pw;x++){
      const u=x/pw,v=y/ph;
      const macro=noise(u*3.1+.3,v*3.0+.65,11)-.5;
      const mid=noise(u*8.4+3.2,v*5.7+.4,17)-.5;
      const fine=noise(u*29+1.3,v*19+.8,31)-.5;
      // The mean blend follows `share`; spatial fluctuations remain visibly nonuniform.
      let accent=clamp(share + macro*.54 + mid*.22 + Math.sin(6.6*u+4.2*v)*.048, .02,.76);
      // Tiny tonal variation enriches the field without a uniform gradient overlay.
      const grain=(hash(x,y,97)-.5)*4.4 +fine*9;
      const i=(y*pw+x)*4;
      for(let c=0;c<3;c++)image.data[i+c]=clamp(Math.round(a[c]*(1-accent)+b[c]*accent+grain),0,255);
      image.data[i+3]=255;
    }}
    ctx.putImageData(image,0,0);
  }
  render();let r;addEventListener('resize',()=>{cancelAnimationFrame(r);r=requestAnimationFrame(render)},{passive:true});
})();
(function(){
 document.querySelectorAll('[data-compare]').forEach(comp=>{
  const range=comp.querySelector('input[type=range]'),before=comp.querySelector('.v12-compare-before'),thumb=comp.querySelector('.v12-compare-thumb');
  const beforeChip=comp.querySelector('.v12-compare-label.before'),afterChip=comp.querySelector('.v12-compare-label.after');
  const midpoint=.5;
  let fraction=midpoint,shown=midpoint,animation=null,dragging=false,frame=0,rect=null,leftSnap=0,rightSnap=0;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  range.min='0';range.max='100';range.step='any';
  function measure(){
    rect=comp.getBoundingClientRect();
    // Include half the handle width: its nearest edge must still leave a
    // chip-padding-sized gap when the edge snap starts.
    const beforeStyle=getComputedStyle(beforeChip),afterStyle=getComputedStyle(afterChip);
    const halfHandle=thumb.offsetWidth/2;
    leftSnap=beforeChip.offsetLeft+beforeChip.offsetWidth+(parseFloat(beforeStyle.paddingRight)||0)+halfHandle;
    rightSnap=afterChip.offsetLeft-(parseFloat(afterStyle.paddingLeft)||0)-halfHandle;
  }
  function render(now){
    frame=0;if(!rect?.width)return;
    if(animation){
      const progress=Math.max(0,Math.min(1,(now-animation.start)/130));
      shown=animation.from+(fraction-animation.from)*(1-Math.pow(1-progress,3));
      if(progress>=1){shown=fraction;animation=null}
    }
    const x=shown*rect.width;
    const inset=rect.width-x;
    before.style.clipPath=`inset(0 ${inset}px 0 0)`;
    comp.style.setProperty('--split',x+'px');
    comp.style.setProperty('--divider-opacity',shown<=0||shown>=1?'0':'1');
    thumb.style.transform=`translate3d(${x}px,-50%,0) translateX(-50%)`;
    range.value=String(fraction*100);
    range.setAttribute('aria-valuetext',Math.round(fraction*100)+'% before');
    if(animation)frame=requestAnimationFrame(render);
  }
  function apply(value,snap=true){
    let target=Math.max(0,Math.min(1,value)),snapped=false;
    if(snap&&rect?.width){
      const x=target*rect.width;
      if(x<=leftSnap){target=0;snapped=true}
      else if(x>=rightSnap){target=1;snapped=true}
      else if(Math.abs(x-midpoint*rect.width)<=14.01){target=midpoint;snapped=true}
    }
    if(snapped&&!reduced){
      // Continuing to drag inside the same snap zone must not restart easing.
      if(target!==fraction)animation={from:shown,start:performance.now()};
    }else{animation=null;shown=target}
    fraction=target;
    if(!frame)frame=requestAnimationFrame(render);
  }
  range.addEventListener('input',()=>{if(!rect?.width)measure();apply(Number(range.value)/100)});
  range.addEventListener('keydown',e=>{
    if(!rect?.width)measure();if(!rect?.width)return;
    const direction={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
    if(direction){e.preventDefault();apply(fraction+direction*(e.shiftKey?10:1)/rect.width,false)}
    else if(e.key==='Home'||e.key==='End'){e.preventDefault();apply(e.key==='Home'?0:1,false)}
  });
  function move(e){apply((e.clientX-rect.left)/rect.width)}
  comp.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    e.preventDefault();range.focus({preventScroll:true});measure();
    if(!rect.width)return;
    dragging=true;comp.setPointerCapture(e.pointerId);move(e);
  });
  comp.addEventListener('pointermove',e=>{if(dragging)move(e)});
  comp.addEventListener('pointerup',e=>{if(dragging)move(e);dragging=false});
  comp.addEventListener('pointercancel',()=>dragging=false);
  comp.addEventListener('lostpointercapture',()=>dragging=false);
  new ResizeObserver(()=>{measure();apply(fraction,false)}).observe(comp);
  measure();apply(fraction);
 });
})();

// Original rotating headline from the supplied home.html; scoped to this exhibit.
(function mountOriginalRotatingWords(){
  var root=document.querySelector('#identity .brand-rising-headline');
  if(!root || root.dataset.rotationMounted)return;
  root.dataset.rotationMounted='true';

  var WORDS = ['timetables','estates','outcomes'];
  var TRAVEL = 22;
  var EASE = 'transform .58s cubic-bezier(.22,1,.36,1),opacity .38s ease';
  var EASE_IN = 'transform .58s cubic-bezier(.22,1,.36,1) .18s,opacity .38s ease .18s';
  var A = root.querySelector('[data-esc-word="a"]');
  var B = root.querySelector('[data-esc-word="b"]');
  if (A && B && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
    var wi = 0;
    setInterval(function(){
      if (document.hidden) return;
      B.style.transition = 'none';
      B.style.transform = 'translateY(' + TRAVEL + 'px)';
      B.style.opacity = '0';
      B.textContent = WORDS[(wi + 1) % WORDS.length];
      setTimeout(function(){
        A.style.transition = EASE; A.style.transform = 'translateY(-' + TRAVEL + 'px)'; A.style.opacity = '0';
        B.style.transition = EASE_IN; B.style.transform = 'translateY(0px)'; B.style.opacity = '1';
        setTimeout(function(){
          wi = (wi + 1) % WORDS.length;
          A.style.transition = 'none'; A.textContent = WORDS[wi]; A.style.transform = 'translateY(0px)'; A.style.opacity = '1';
          B.style.transition = 'none'; B.style.opacity = '0';
        }, 820);
      }, 40);
    }, 3500);
  }

  
})();
