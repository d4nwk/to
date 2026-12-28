/* Shared alignment for case-study overlines and introductory text. */
(() => {
  const cellCeil=(value,cell)=>Math.ceil((value-.01)/cell)*cell;
  const sectionHeadings='.v12-two-col > h2,.v12-feature-header > div > h2';
  const mobileViewport=window.matchMedia('(max-width: 1000px)');
  const canvasWidth=1262;
  const canvasHeight=900;
  const desktopCell=14.5;
  // At this desktop width the shared layout uses 71 columns, starting at cell 8.
  const mobileCropWidth=73*desktopCell;
  const mobileCropLeft=7*desktopCell;
  const isCanvas=window.parent!==window&&new URLSearchParams(location.search).has('case-canvas');

  window.caseStudyMobileViewport=mobileViewport;
  window.caseStudyCoverHeight=scroll=>isCanvas?canvasHeight:scroll.clientHeight||innerHeight;
  window.watchCaseStudyViewport=layout=>{
    let width=document.documentElement.clientWidth;
    window.addEventListener('resize',()=>{
      const next=document.documentElement.clientWidth;
      if(isCanvas&&next===width)return;
      width=next;
      layout();
    },{passive:true});
  };

  if(isCanvas){
    document.documentElement.classList.add('case-mobile-canvas');
    document.documentElement.style.setProperty('--case-cover-viewport-height',canvasHeight+'px');
    document.documentElement.style.setProperty('--case-mobile-crop-width',mobileCropWidth+'px');
    document.querySelector('.case-study-topbar').inert=true;
    const scroll=document.getElementById('case-study-scroll');
    const sendGridPhase=()=>parent.postMessage({
      type:'case-grid-phase',
      offset:scroll.scrollTop%desktopCell,
      atTop:scroll.scrollTop<=0
    },'*');
    scroll.addEventListener('scroll',sendGridPhase,{passive:true});
    sendGridPhase();
    window.addEventListener('message',event=>{
      if(event.source!==parent)return;
      if(event.data?.type==='case-directory-state'){
        document.documentElement.classList.toggle('case-directory-open',event.data.expanded===true);
      }else if(event.data?.type==='case-mobile-clearance'&&Number.isFinite(event.data.space)){
        document.documentElement.style.setProperty('--case-end-clearance',event.data.space+'px');
      }
    });
    observeScrollIntent(document,()=>parent.postMessage({type:'case-scroll-intent'},'*'));
    const mockups=[...scroll.querySelectorAll('.v26-cover .v26-device-stage img')];
    if(mockups.length){
      const coverObserver=new ResizeObserver(()=>{
        const top=Math.min(...mockups.map(image=>image.getBoundingClientRect().top));
        parent.postMessage({type:'case-cover-position',top:top-scroll.getBoundingClientRect().top+scroll.scrollTop},'*');
      });
      mockups.forEach(image=>coverObserver.observe(image));
      coverObserver.observe(scroll.querySelector('.v26-cover'));
    }
  }else if(window.parent===window&&document.querySelector('#case-study-shell.open')){
    const shell=document.getElementById('case-study-shell');
    let mobileView;
    const updateMobileView=()=>{
      const active=mobileViewport.matches;
      if(active&&!mobileView)mobileView=createMobileView(shell);
      document.documentElement.classList.toggle('case-mobile-active',active);
    };
    mobileViewport.addEventListener('change',updateMobileView);
    updateMobileView();
  }

  function observeScrollIntent(target,close){
    let start;
    target.addEventListener('wheel',event=>{
      if(event.deltaY&&!event.ctrlKey)close();
    },{passive:true});
    target.addEventListener('touchstart',event=>{
      start=event.touches.length===1?event.touches[0]:null;
    },{passive:true});
    target.addEventListener('touchmove',event=>{
      if(!start||event.touches.length!==1)return;
      const touch=event.touches[0];
      const distance=Math.abs(touch.clientY-start.clientY);
      if(distance<6||distance<=Math.abs(touch.clientX-start.clientX))return;
      start=null;
      close();
    },{passive:true});
  }

  function createMobileView(shell){
    const view=document.createElement('div');
    view.className='case-mobile-view';
    view.innerHTML=`
      <nav class="case-mobile-header" aria-label="Case study navigation"></nav>
      <div class="case-mobile-stage"></div>`;
    const nav=view.querySelector('nav');
    const back=shell.querySelector('.case-back').cloneNode(true);
    const directory=shell.querySelector('.case-directory').cloneNode(true);
    const current=directory.querySelector('[aria-current]');
    const frame=document.createElement('iframe');
    back.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      if(window.playMobileCaseNavigation?.(back.href,back))event.preventDefault();
    });
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.setAttribute('aria-current','page');
    toggle.append(...current.childNodes);
    current.replaceWith(toggle);
    const links=directory.querySelectorAll('a');
    const setExpanded=expanded=>{
      toggle.setAttribute('aria-expanded',String(expanded));
      nav.classList.toggle('is-expanded',expanded);
      links.forEach(link=>{link.inert=!expanded});
      frame.contentWindow?.postMessage({type:'case-directory-state',expanded},'*');
    };
    const closeDirectory=()=>{
      if(nav.classList.contains('is-expanded'))setExpanded(false);
    };
    setExpanded(false);
    toggle.addEventListener('click',()=>setExpanded(toggle.getAttribute('aria-expanded')==='false'));
    observeScrollIntent(view,closeDirectory);
    nav.addEventListener('keydown',event=>{
      if(event.key!=='Escape'||toggle.getAttribute('aria-expanded')==='false')return;
      event.preventDefault();
      setExpanded(false);
      toggle.focus();
    });
    nav.append(back,directory);
    const stage=view.querySelector('.case-mobile-stage');
    frame.title=shell.querySelector('main').getAttribute('aria-label');
    const url=new URL(window.portfolioCaseRoutes.currentDocument);
    url.search=location.search;
    url.hash=location.hash;
    url.searchParams.set('case-canvas','');
    frame.style.width=canvasWidth+'px';
    let endClearance=0;
    const sendClearance=()=>frame.contentWindow.postMessage({type:'case-mobile-clearance',space:endClearance},'*');
    frame.addEventListener('load',()=>{
      sendClearance();
    },{once:true});
    document.body.append(view);
    let markReady;
    window.caseMobileRevealReady=new Promise(resolve=>{markReady=resolve});
    window.addEventListener('message',event=>{
      if(event.source!==frame.contentWindow)return;
      const {type,offset,atTop,top}=event.data??{};
      if(type==='case-grid-phase'&&Number.isFinite(offset)){
        view.style.setProperty('--case-grid-offset',String(offset));
        toggle.disabled=!atTop;
        if(!atTop)closeDirectory();
      }else if(type==='case-cover-position'&&top>0&&Number.isFinite(top)){
        view.style.setProperty('--case-mockup-top',top+'px');
      }else if(type==='case-scroll-intent'){
        closeDirectory();
      }else if(type==='portfolio-case-prepared'){
        markReady();
      }
    });
    let dimensions;
    function sizeCanvas(){
      // Keep the iframe's layout viewport stable during a pinch. Safari can
      // report intermediate sizes while it is scaling the visual viewport.
      if(dimensions&&window.visualViewport?.scale>1.01)return;
      const width=stage.clientWidth;
      const height=stage.clientHeight;
      if(!width||!height)return;
      const safeHeight=height-parseFloat(getComputedStyle(stage).paddingBottom);
      const next=[width,height,safeHeight].join();
      if(next===dimensions)return;
      dimensions=next;
      const scale=width/mobileCropWidth;
      endClearance=Math.max(0,height-safeHeight)/scale;
      frame.style.height=(height/scale)+'px';
      frame.style.left=(-mobileCropLeft*scale)+'px';
      frame.style.setProperty('--case-mobile-scale',scale);
      view.style.setProperty('--case-grid-scale',scale);
      if(frame.isConnected)sendClearance();
    }
    const observer=new ResizeObserver(sizeCanvas);
    observer.observe(stage);
    window.visualViewport?.addEventListener('resize',sizeCanvas,{passive:true});
    // The active class is set by the caller. Size the frame before its first
    // navigation so the child never lays out at the default iframe width.
    requestAnimationFrame(()=>{
      sizeCanvas();
      frame.src=url.href;
      stage.append(frame);
    });
    return view;
  }

  function firstLineInkTop(element,context,range){
    let baseline=element.querySelector(':scope > .case-text-baseline');
    if(!baseline){
      baseline=document.createElement('span');
      baseline.className='case-text-baseline';
      baseline.setAttribute('aria-hidden','true');
      element.prepend(baseline);
    }
    const baselineY=baseline.getBoundingClientRect().top;
    let inkTop=baselineY;
    const text=document.createTreeWalker(element,NodeFilter.SHOW_TEXT);
    for(let node=text.nextNode();node;node=text.nextNode()){
      const style=getComputedStyle(node.parentElement);
      context.font=`${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      for(const word of node.data.matchAll(/\S+/g)){
        range.setStart(node,word.index);
        range.setEnd(node,word.index+word[0].length);
        const rect=range.getClientRects()[0];
        if(!rect)continue;
        if(rect.top>=baselineY)return inkTop;
        inkTop=Math.min(inkTop,baselineY-context.measureText(word[0]).actualBoundingBoxAscent);
      }
    }
    return inkTop;
  }

  function alignDescription(heading,description,context,range){
    const headingBox=heading.getBoundingClientRect();
    const descriptionBox=description.getBoundingClientRect();
    // Stacked introductions retain their existing spacing.
    if(!headingBox.width||descriptionBox.left<=headingBox.left)return;
    const margin=parseFloat(getComputedStyle(description).marginTop)||0;
    const headingTop=firstLineInkTop(heading,context,range);
    const descriptionTop=firstLineInkTop(description,context,range);
    description.style.setProperty('--section-description-top',`${margin+headingTop-descriptionTop}px`);
  }

  function alignCaseStudyLabels(x,cell,options={}){
    const labelSelector=options.curate ? '.v12-label,.v12-stage,.cd-index,.curate-media-label,.curate-kicker,.curate-intake-tabs > *' : '.v12-label,.v12-stage,.cd-index,.dashboards-comparison-tabs > *';
    const targets=[...x.body.querySelectorAll(`${labelSelector},${sectionHeadings}`)];
    const labels=targets.filter(target=>target.matches(labelSelector));
    const aligned=labels.filter(label=>!label.closest('.dashboards-comparison-tabs,.curate-intake-tabs,.curate-model-box,.curate-component-box,.curate-state-figure,.curate-prototype-limitations'));
    const alignedLabels=new Set(aligned);
    const descriptions=new Map();
    for(const heading of targets.filter(target=>target.matches(sectionHeadings))){
      const description=heading.closest('.v12-two-col,.v12-feature-header').querySelector(':scope > p');
      if(!description)continue;
      description.style.removeProperty('--section-description-top');
      descriptions.set(heading,description);
    }
    aligned.forEach(label=>label.style.removeProperty('padding-top'));
    const scroll=x.scroll.getBoundingClientRect();
    const context=document.createElement('canvas').getContext('2d');
    const range=document.createRange();
    // Process in document order so a taller introduction cannot shift a later label off the grid.
    for(const target of targets){
      if(alignedLabels.has(target)){
        const y=target.getBoundingClientRect().top-scroll.top+x.scroll.scrollTop;
        target.style.paddingTop=Math.max(0,cellCeil(y,cell)-y)+'px';
      }else if(context&&descriptions.has(target)){
        alignDescription(target,descriptions.get(target),context,range);
      }
    }
    if(options.curate) x.body.querySelectorAll('.curate-prototype-limitations > div').forEach(item=>{
      item.style.top='0px';
      const y=item.getBoundingClientRect().top-scroll.top+x.scroll.scrollTop;
      item.style.top=(Math.round(y/cell)*cell-y)+'px';
    });
    labels.forEach(label=>{
      if(!label.querySelector('.curate-label-ink')){
        const ink=document.createElement('span');ink.className='curate-label-ink';
        while(label.firstChild)ink.appendChild(label.firstChild);
        label.appendChild(ink);
      }
      const style=getComputedStyle(label),ink=label.querySelector('.curate-label-ink');
      if(context){
        context.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const metrics=context.measureText(label.textContent.toLocaleUpperCase());
        if(Number.isFinite(metrics.actualBoundingBoxAscent)&&Number.isFinite(metrics.actualBoundingBoxDescent)){
          let baseline=ink.querySelector('.curate-label-baseline');
          if(!baseline){baseline=document.createElement('span');baseline.className='curate-label-baseline';baseline.setAttribute('aria-hidden','true');ink.appendChild(baseline)}
          ink.style.setProperty('--label-ink-offset','0px');
          const glyphCenter=baseline.getBoundingClientRect().top-(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
          ink.style.setProperty('--label-ink-offset',(label.getBoundingClientRect().top+(parseFloat(style.paddingTop)||0)+cell/2-glyphCenter)+'px');
        }
      }
    });
  }
  // Align the visible letters without changing the height of the surrounding flow.
  function alignCaseStudyVisualLabels(x,cell,selector){
    const labels=[...x.body.querySelectorAll(selector)];
    const context=document.createElement('canvas').getContext('2d');
    if(!context)return;
    const scroll=x.scroll.getBoundingClientRect();
    for(const label of labels){
      let ink=label.querySelector('.curate-label-ink');
      if(!ink){ink=document.createElement('span');ink.className='curate-label-ink';while(label.firstChild)ink.appendChild(label.firstChild);label.appendChild(ink)}
      let baseline=ink.querySelector('.curate-label-baseline');
      if(!baseline){baseline=document.createElement('span');baseline.className='curate-label-baseline';baseline.setAttribute('aria-hidden','true');ink.appendChild(baseline)}
      ink.style.setProperty('--label-ink-offset','0px');
      const style=getComputedStyle(label);
      context.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const metrics=context.measureText(label.textContent.toLocaleUpperCase());
      if(!Number.isFinite(metrics.actualBoundingBoxAscent)||!Number.isFinite(metrics.actualBoundingBoxDescent))continue;
      const center=baseline.getBoundingClientRect().top-(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2;
      const y=center-scroll.top+x.scroll.scrollTop;
      const target=(Math.round(y/cell-.5)+.5)*cell;
      ink.style.setProperty('--label-ink-offset',(target-y)+'px');
    }
  }
  window.alignCaseStudyVisualLabels=alignCaseStudyVisualLabels;
  window.alignCaseStudySpacing=(item,cell,reset=false)=>{
    const sections=[...item.body.querySelectorAll('.v12-body > section')];
    const rect=element=>element.getBoundingClientRect();
    const inFlow=parent=>[...parent.children].filter(element=>{
      const position=getComputedStyle(element).position;
      return position!=='absolute'&&position!=='fixed'&&rect(element).height>0;
    });
    const adjust=(element,property,desired,gap)=>{
      // Whole-cell corrections preserve the phase of already-snapped media and labels.
      const cells=Math.round((desired-gap)/cell);
      if(cells)element.style.setProperty(property,`${cells*cell}px`);
    };
    const headers=sections.map(section=>section.querySelector(':scope > .v12-feature-header'));
    if(reset){
      sections.forEach(section=>section.style.removeProperty('--case-section-grid-adjustment'));
      headers.forEach(header=>header?.style.removeProperty('--case-introduction-grid-adjustment'));
      return;
    }
    for(const header of headers){
      const content=header?.nextElementSibling;
      if(!content||!rect(content).height)continue;
      const first=inFlow(content)[0];
      const opening=content.querySelector(':scope > [role="tablist"]')
        || (first?.matches('.portfolio-grid-media') ? first : content);
      const desired=parseFloat(getComputedStyle(header).marginBottom);
      adjust(header,'--case-introduction-grid-adjustment',desired,rect(opening).top-rect(header).bottom);
    }
    for(let index=0;index<sections.length-1;index++){
      const section=sections[index],next=sections[index+1];
      const children=inFlow(section),opening=inFlow(next)[0];
      if(!children.length||!opening)continue;
      const label=opening.matches('.v12-label') ? opening : opening.querySelector('.v12-stage,.cd-index');
      const start=label ? rect(label).top+(parseFloat(getComputedStyle(label).paddingTop)||0) : rect(opening).top;
      const end=Math.max(...children.map(child=>rect(child).bottom));
      const desired=parseFloat(getComputedStyle(section).paddingBottom);
      adjust(section,'--case-section-grid-adjustment',desired,start-end);
    }
    const notes=item.body.querySelector('#outcome .v12-end-notes');
    if(!notes)return;
    const intro=notes.previousElementSibling;
    const introBox=rect(intro);
    const introBottom=Math.max(introBox.bottom,...inFlow(intro).map(column=>rect(column).bottom));
    const scrollOrigin=rect(item.scroll).top-item.scroll.scrollTop;
    const gap=parseFloat(getComputedStyle(notes).marginTop)||0;
    const divider=cellCeil(introBottom-scrollOrigin+gap,cell)+scrollOrigin;
    notes.style.setProperty('--case-reflection-top',`${divider-introBox.bottom-gap}px`);
  };
  window.sizeWebsiteGridFrame=(element,cell,gridlineWidth)=>{
    const type=element.dataset.websiteGridFrame;
    if(!type)return;
    const {width,height}=element.getBoundingClientRect();
    if(type==='brand'){
      element.style.setProperty('--brand-grid-tail',Math.max(0,cellCeil(height+gridlineWidth,cell)-gridlineWidth-height)+'px');
    }else if(type==='map'){
      element.style.setProperty('--media-grid-height',width+'px');
      // Keep the interactive iframe at its native coordinate size.
      element.style.setProperty('--map-native-scale',String(Math.min(1,width/1320)));
    }else{
      const rows=Math.max(1,Math.round((height+gridlineWidth)/cell));
      element.style.setProperty('--media-grid-height',(rows*cell-gridlineWidth)+'px');
    }
  };
  // Move only the header ink. Cover sizing still uses the original header boxes.
  const caseDirectories=new WeakSet();
  window.alignCaseStudyHeaderInk=(shell,nav,backRect,navRect,viewport,cell)=>{
    if(!nav.classList.contains('case-directory'))return;
    const [first,second]=nav.children;
    const backCenter=backRect.top+backRect.height/2;
    const target=viewport.top+(Math.floor((backCenter-viewport.top)/cell)+.5)*cell+1;
    shell.style.setProperty('--case-back-shift',(target-backCenter)+'px');
    nav.style.setProperty('--case-directory-shift',(target-navRect.top-first.offsetHeight/2)+'px');
    nav.style.setProperty('--case-directory-step',(2*cell-(second.offsetTop-first.offsetTop))+'px');
    const content=shell.querySelector('.v12-body')?.getBoundingClientRect();
    const railWidth=content?viewport.right-content.right:0;
    const railShift=railWidth>=navRect.width+cell
      ?viewport.right-(railWidth+navRect.width)/2-navRect.left:0;
    nav.style.setProperty('--case-directory-rail-shift',railShift+'px');
    if(caseDirectories.has(nav))return;
    const scroll=shell.querySelector('.case-study-scroll');
    const current=nav.querySelector('[aria-current]');
    const links=[...nav.querySelectorAll('a')];
    current.style.setProperty('--case-current-row',[...nav.children].indexOf(current));
    const updateDirectory=()=>{
      const collapsed=scroll.scrollTop>1;
      nav.classList.toggle('case-directory-collapsed',collapsed);
      links.forEach(link=>{link.inert=collapsed});
    };
    caseDirectories.add(nav);
    scroll.addEventListener('scroll',updateDirectory,{passive:true});
    updateDirectory();
  };
  function alignImpactDividers(x,cell){
    const scroll=x.scroll.getBoundingClientRect();
    for(const box of x.body.querySelectorAll('.v12-impact')){
      const bounds=box.getBoundingClientRect();
      const items=[...box.querySelectorAll('.v12-impact-item')];
      const dividers=items.slice(0,-1);
      const boxLeft=bounds.left-scroll.left+x.scroll.scrollLeft;
      const gridLeft=Math.round(boxLeft/cell)*cell;
      const columns=Math.round(bounds.width/cell);
      const outerColumns=Math.floor(columns/3);
      for(const [index,item] of dividers.entries()){
        const r=item.getBoundingClientRect();
        const itemLeft=r.left-scroll.left+x.scroll.scrollLeft;
        const dividerColumn=index===0 ? outerColumns : columns-outerColumns;
        const yPos=r.top-scroll.top+x.scroll.scrollTop;
        const topLine=Math.round(yPos/cell)*cell;
        const bottomPos=bounds.bottom-scroll.top+x.scroll.scrollTop;
        const bottomLine=Math.round((bottomPos-cell)/cell)*cell;
        const dividerX=gridLeft+dividerColumn*cell;
        const next=items[index+1];
        const nextLeft=next.getBoundingClientRect().left-scroll.left+x.scroll.scrollLeft;
        next.style.setProperty('--impact-content-offset',(dividerX+cell-nextLeft)+'px');
        item.style.setProperty('--impact-divider-left',(dividerX-itemLeft)+'px');
        item.style.setProperty('--impact-divider-top',(topLine-yPos)+'px');
        item.style.setProperty('--impact-divider-height',Math.max(0,bottomLine-topLine+1)+'px');
      }
    }
  }
  function alignComparisonTable(x,cell,prepare=false){
    const table=x.body.querySelector('.v35-navigation-comparison .case-study-table');
    if(!table)return;
    const cols=[...table.querySelectorAll('col')],rows=[...table.querySelectorAll('tr')];
    if(prepare){cols.forEach(col=>col.style.removeProperty('width'));rows.forEach(row=>row.style.removeProperty('height'));return}
    if(innerWidth<=780)return;
    const total=Math.round(table.getBoundingClientRect().width/cell);
    const first=Math.round(total*.2),second=Math.round((total-first)/2);
    const line=parseFloat(getComputedStyle(table).getPropertyValue('--gridline-width'))||1;
    cols[0].style.width=(first*cell-line)+'px';
    cols[1].style.width=(second*cell)+'px';
    rows.forEach((row,i)=>{const height=row.getBoundingClientRect().height;row.style.height=(i===0 ? cellCeil(height+line,cell)-line : cellCeil(height,cell))+'px'});
  }
  window.alignComparisonTable=alignComparisonTable;
  window.alignImpactDividers=alignImpactDividers;
  window.alignCaseStudyLabels=alignCaseStudyLabels;
})();
