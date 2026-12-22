(() => {
  const chars=['あ','가','文','한','ア','∞','∑','λ','∂','∫','π','01','0','1','3','8','?','+','−','≠','{','}','↗','→','·','∆','φ','a','e','i','&','✓','数','Ω','字','語','学'];
  function hash(n){n=(n^61)^(n>>>16);n=Math.imul(n,9);n=n^(n>>>4);n=Math.imul(n,0x27d4eb2d);return((n^(n>>>15))>>>0)/4294967296}
  const cellEase=value=>{
    const t=Math.max(0,Math.min(1,value));
    return t*t*(3-2*t);
  };

  function paintGlyphWave(context,a,localPhase){
    const {grid,cell,W,H,dpr,atlas,atlasTileW,atlasTileH}=a;
    context.clearRect(0,0,W,H);
    const fronts=a.fronts;
    for(let i=0;i<grid.length;i++){
      fronts[i]=cellEase((localPhase-a.arrivals[i])/.108);
    }
    // First raise the SAME cells as opaque background tiles. At midpoint, this
    // single plane completely covers the previous page, including its text.
    context.fillStyle='#e9efeb';
    for(let i=0;i<grid.length;i++){
      const f=fronts[i];if(f<.004)continue;
      const g=grid[i];
      context.globalAlpha=f;
      context.fillRect(g.col*cell,g.row*cell,cell+.75,cell+.75);
    }
    // The fine grid RULES remain behind the visible mockup. The foreground
    // cell fills and glyphs intentionally continue over it. Once opaque tiles
    // fully cover the image, reveal the grid rules so the midpoint is continuous.
    context.fillStyle='rgba(10,44,46,.065)';
    const device=a.mockupBounds;
    for(let i=0;i<grid.length;i++){
      const f=fronts[i];if(f<.01)continue;
      const g=grid[i],x=g.col*cell,y=g.row*cell;
      const overVisibleDevice=device&&x<device.right&&x+cell>device.left&&y<device.bottom&&y+cell>device.top;
      // Keep the grid rules behind the physical mockup.
      if(overVisibleDevice)continue;
      context.globalAlpha=f;
      context.fillRect(x,y,0.7,cell+.2);
      context.fillRect(x,y,cell+.2,0.7);
    }
    // Only some of those already-existing cells retain or acquire glyphs.
    // Other cells intentionally have NO glyph; no giant new glyphs overlaid.
    if(atlas){
      for(let i=0;i<grid.length;i++){
        const f=fronts[i];if(f<.025)continue;
        const g=grid[i];if(!a.occupied[i])continue;
        const x=(g.col+.51)*cell,y=(g.row+.54)*cell;
        const tone=.43+.39*hash(i*193+23);
        const size=1+.07*(hash(i*27+607)-.5)*f;
        const destW=atlasTileW*size,destH=atlasTileH*size;
        context.globalAlpha=Math.min(.94,f*tone);
        context.drawImage(atlas,g.char*atlasTileW*dpr,0,atlasTileW*dpr,atlasTileH*dpr,
          x-destW/2,y-destH/2,destW,destH);
      }
    }
    context.globalAlpha=1;
  }
  window.portfolioGlyphCharacters=chars;
  window.paintPortfolioGlyphWave=paintGlyphWave;
  window.portfolioGlyphCellSize=width=>width<620?9:width<=1000?10.5:14.5;

  const parameter='case-glyph';
  const mobile=matchMedia('(max-width: 1000px)');
  const halfDuration=matchMedia('(prefers-reduced-motion:reduce)').matches?350:815;
  let overlay;

  function createWave(origin,source){
    const canvas=document.createElement('canvas');
    canvas.className='case-mobile-glyph-wave';
    canvas.setAttribute('aria-hidden','true');
    document.documentElement.append(canvas);
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    const cell=window.portfolioGlyphCellSize(W);
    const cols=Math.ceil(W/cell),rows=Math.ceil(H/cell);
    origin??=source?.width?[
      Math.min(1,Math.max(0,(source.left+source.width/2)/W)),
      Math.min(1,Math.max(0,(source.top+source.height/2)/H))
    ]:[.5,.6];
    const x=origin[0]*W,y=origin[1]*H;
    const farthest=Math.max(Math.hypot(x,y),Math.hypot(W-x,y),Math.hypot(x,H-y),Math.hypot(W-x,H-y),1);
    const grid=Array.from({length:cols*rows},(_,i)=>({
      col:i%cols,row:Math.floor(i/cols),char:Math.floor(hash(i*331+72)*chars.length)
    }));
    const atlasTileW=Math.ceil(cell*2.8),atlasTileH=Math.ceil(cell*2.3);
    const atlas=document.createElement('canvas');
    atlas.width=chars.length*atlasTileW*dpr;
    atlas.height=atlasTileH*dpr;
    const pen=atlas.getContext('2d');
    pen.setTransform(dpr,0,0,dpr,0,0);
    pen.font=`700 ${Math.min(13.2,cell*.79)}px 'Space Mono',ui-monospace,monospace`;
    pen.textAlign='center';
    pen.textBaseline='middle';
    pen.fillStyle='#0a2c2e';
    chars.forEach((char,index)=>pen.fillText(char,(index+.5)*atlasTileW,atlasTileH/2));

    canvas.width=Math.round(W*dpr);
    canvas.height=Math.round(H*dpr);
    const context=canvas.getContext('2d');
    context.setTransform(dpr,0,0,dpr,0,0);
    const field={
      W,H,dpr,cell,grid,atlas,atlasTileW,atlasTileH,
      fronts:new Float32Array(grid.length),
      arrivals:grid.map((g,i)=>.014+Math.hypot((g.col+.5)*cell-x,(g.row+.5)*cell-y)/farthest*.269+hash(i*79+49)*.051),
      occupied:grid.map((_,i)=>hash(i*137+283)<.615)
    };
    overlay=canvas;
    return {origin,paint:phase=>paintGlyphWave(context,field,phase)};
  }

  function animate(paint,reveal,done){
    let previous=performance.now(),elapsed=0;
    function frame(now){
      if(!overlay)return;
      elapsed+=Math.min(40,Math.max(0,now-previous));
      previous=now;
      const progress=Math.min(1,elapsed/halfDuration);
      paint((reveal?1-progress:progress)*.5);
      if(progress<1)requestAnimationFrame(frame);
      else if(reveal)removeOverlay();
      else requestAnimationFrame(done);
    }
    requestAnimationFrame(frame);
  }

  function removeOverlay(){
    overlay?.remove();
    overlay=null;
  }

  window.playMobileCaseNavigation=(destination,source)=>{
    if(window.parent!==window||!mobile.matches)return false;
    if(overlay)return true;
    const {origin,paint}=createWave(null,source?.getBoundingClientRect());
    const url=new URL(destination,location.href);
    url.searchParams.set(parameter,origin.map(value=>value.toFixed(5)).join(','));
    animate(paint,false,()=>location.assign(url.href));
    return true;
  };

  window.addEventListener('pagehide',removeOverlay);
  if(window.parent!==window||!mobile.matches)return;
  const url=new URL(location.href);
  const origin=url.searchParams.get(parameter)?.split(',').map(Number);
  if(origin?.length!==2||!origin.every(value=>Number.isFinite(value)&&value>=0&&value<=1))return;
  url.searchParams.delete(parameter);
  try{history.replaceState(history.state,'',url.href)}catch{}
  const {paint}=createWave(origin);
  paint(.5);
  document.addEventListener('DOMContentLoaded',async()=>{
    const ready=window.caseMobileRevealReady||window.portfolioMobileRevealReady;
    if(ready){
      let timeout;
      await Promise.race([ready,new Promise(resolve=>{timeout=setTimeout(resolve,3000)})]).finally(()=>clearTimeout(timeout));
    }
    animate(paint,true);
  },{once:true});
})();
