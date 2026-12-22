(() => {
  const cases=[
    {
      shell:document.getElementById('case-study-shell'),
      scroll:document.getElementById('case-study-scroll'),
      body:document.getElementById('case-study-content')
    },
    {
      shell:document.getElementById('customDashboards-case-shell'),
      scroll:document.getElementById('customDashboards-case-scroll'),
      body:document.querySelector('#customDashboards-case-shell .cd-body')
    }
  ].filter(item=>item.shell&&item.scroll&&item.body);
  if(!cases.length)return;

  const infoSelector='.v27-overview-card,.v12-impact,.v27-note,.v12-summary-block,.v33-goal-card,.case-surface,.cd-overview-card,.cd-impact,.cd-goal,.dashboards-flow-source,.dashboards-flow-targets>div';
  const mediaSelector='.v12-compare,.v12-large-media,.v12-explorer-breakdown,[data-website-grid-frame],.v12-shot,#clients .v12-proof-strip img,.cd-shot,.v35-navigation-comparison .case-study-table,.dashboards-view,.dashboards-process-table';
  const cellCeil=(value,cell)=>Math.ceil((value-.01)/cell)*cell;
  const rootStyle=getComputedStyle(document.documentElement);
  const gridlineWidth=parseFloat(rootStyle.getPropertyValue('--gridline-width'))||1;
  const gridEdgeInset=0;
  let frame=0;

  function sharedGeometry(width,cell){
    const pad=width<=760?20:36;
    const maxWidth=Math.min(1100,Math.max(cell*3,width-pad*2));
    let cols=Math.max(3,Math.floor(maxWidth/cell));
    const mod=width>1050?12:width>760?6:width>540?2:1;
    const residue=mod-1;
    while(cols>3&&cols%mod!==residue)cols--;
    const caseWidth=cols*cell;
    // The homepage grid begins at viewport x=0. Centre as closely as
    // possible while keeping both case-study edges on those same lines.
    const caseLeft=Math.round(((innerWidth-caseWidth)/2)/cell)*cell;
    return {cols,width:caseWidth,left:caseLeft,gridPhase:0};
  }

  function gridGeometry(phaseX,cell){
    const lineX=value=>phaseX+Math.round((value-phaseX)/cell)*cell;
    const lineY=value=>cellCeil(value,cell);
    const contentEdge=line=>line+gridlineWidth;
    const boxFrame=(left,right)=>{
      const start=contentEdge(lineX(left));
      const end=lineX(right);
      return {left:start-left,width:Math.max(1,end-start-gridEdgeInset)};
    };
    const topOffset=value=>Math.max(0,contentEdge(lineY(value))-value);
    return {frame:boxFrame,topOffset};
  }

  function applyInfoGeometry(item,cell){
    const boxes=[...item.body.querySelectorAll(infoSelector)];
    for(const box of boxes){
      box.classList.add('portfolio-info-box');
      for(const property of ['--info-height','--info-width','--info-left','--info-top','--info-extra'])
        box.style.removeProperty(property);
    }
    const scrollRect=item.scroll.getBoundingClientRect();
    for(const box of boxes){
      const rect=box.getBoundingClientRect();
      const localX=rect.left-scrollRect.left+item.scroll.scrollLeft;
      const rightX=rect.right-scrollRect.left+item.scroll.scrollLeft;
      const frame=item.grid.frame(localX,rightX);
      box.style.setProperty('--info-width',frame.width+'px');
      box.style.setProperty('--info-left',frame.left+'px');
    }

    const rows=[];
    for(const box of boxes){
      const rect=box.getBoundingClientRect();
      let row=rows.find(candidate=>candidate.parent===box.parentElement&&Math.abs(candidate.y-rect.top)<1);
      if(!row){row={parent:box.parentElement,y:rect.top,items:[]};rows.push(row);}
      row.items.push({box,height:rect.height});
    }
    for(const row of rows){
      const naturalHeight=Math.max(...row.items.map(entry=>entry.height));
      let height=cellCeil(naturalHeight+gridlineWidth,cell)-gridlineWidth;
      if(height<naturalHeight)height+=cell;
      for(const {box,height:natural} of row.items){
        box.style.setProperty('--info-height',height+'px');
        box.style.setProperty('--info-extra',Math.max(0,height-natural)+'px');
      }
    }
    for(const box of boxes){
      const y=box.getBoundingClientRect().top-scrollRect.top+item.scroll.scrollTop;
      box.style.setProperty('--info-top',(cellCeil(y,cell)+gridlineWidth-y)+'px');
    }
  }

  function alignDashboardFlow(item,cell){
    const targets=item.body.querySelectorAll('.dashboards-flow-targets > div');
    const arrow=item.body.querySelector('.dashboards-flow-arrow');
    if(targets.length!==2||!arrow||innerWidth<=780)return;
    const first=targets[0], second=targets[1];
    const firstRect=first.getBoundingClientRect(), secondRect=second.getBoundingClientRect();
    const top=parseFloat(second.style.getPropertyValue('--info-top'))||0;
    second.style.setProperty('--info-top',(top+firstRect.bottom+cell+gridlineWidth-secondRect.top)+'px');
    arrow.style.removeProperty('--flow-arrow-top');
    const gapTop=first.getBoundingClientRect().bottom;
    const gapBottom=second.getBoundingClientRect().top;
    const arrowRect=arrow.getBoundingClientRect();
    const currentTop=parseFloat(getComputedStyle(arrow).top)||0;
    arrow.style.setProperty('--flow-arrow-top',(currentTop+(gapTop+gapBottom)/2-(arrowRect.top+arrowRect.height/2)-2.5)+'px');
  }

  function alignDashboardTable(item,cell){
    const table=item.body.querySelector('.dashboards-process-table');
    if(!table)return;
    const cols=[...table.querySelectorAll('col')];
    const rows=[...table.querySelectorAll('tr')];
    const cells=[...table.querySelectorAll('tbody td')];
    for(const row of rows)row.style.height='';
    for(const td of cells)td.style.height='';
    for(const col of cols)col.style.width='';
    const zone=table.querySelector('.dashboards-zone-view');
    const collapse=table.querySelector('.dashboards-collapse-view');
    const menu=table.querySelector('.dashboards-menu-view');
    const menuImage=menu?.querySelector('img');
    const menuVisibleRatio=290/480;
    const linked=table.querySelector('.dashboards-linked-view');
    for(const view of [zone,menu,collapse,linked])if(view)view.style.top='';
    for(const view of [zone,collapse,linked])if(view)view.style.removeProperty('height');
    menuImage?.style.removeProperty('height');
    if(zone)zone.style.marginTop='';
    if(collapse){collapse.style.marginTop='';collapse.style.width='';collapse.style.left='';}
    function alignCollapse(){
      if(!collapse)return;
      const scrollRect=item.scroll.getBoundingClientRect();
      const rect=collapse.getBoundingClientRect();
      const y=rect.top-scrollRect.top+item.scroll.scrollTop;
      const offset=item.grid.topOffset(y);
      const cellRect=collapse.parentElement.getBoundingClientRect();
      const paddingRight=parseFloat(getComputedStyle(collapse.parentElement).paddingRight)||0;
      const frame=item.grid.frame(rect.left-scrollRect.left+item.scroll.scrollLeft,cellRect.right-paddingRight-scrollRect.left+item.scroll.scrollLeft);
      collapse.style.marginTop=(cell+offset)+'px';
      collapse.style.left=frame.left+'px';
      collapse.style.width=(frame.width+cell+gridEdgeInset+1)+'px';
    }
    function fitTableMedia(container){
      if(container.contains(collapse))alignCollapse();
      for(const view of [zone,collapse,linked]){
        if(!view||!container.contains(view))continue;
        const height=view.getBoundingClientRect().height;
        view.style.height=(Math.max(1,Math.floor((height+gridlineWidth)/cell))*cell-gridlineWidth)+'px';
      }
      if(menuImage&&container.contains(menuImage)){
        const height=menuImage.getBoundingClientRect().height*menuVisibleRatio;
        const fitted=Math.max(1,Math.floor((height+gridlineWidth)/cell))*cell-gridlineWidth;
        menuImage.style.height=(fitted/menuVisibleRatio)+'px';
      }
    }
    if(innerWidth>780){
      const count=Math.round(item.geom.cols/4);
      cols[0].style.width=(count*cell-gridlineWidth)+'px';
      cols[1].style.width=((item.geom.cols-2*count)*cell)+'px';
      const header=rows[0];
      header.style.height=(cellCeil(header.getBoundingClientRect().height+gridlineWidth,cell)-gridlineWidth)+'px';
      if(zone){
        const y=zone.getBoundingClientRect().top-item.scroll.getBoundingClientRect().top+item.scroll.scrollTop;
        const offset=((y-gridlineWidth)%cell+cell)%cell;
        zone.style.marginTop=(cell-offset)+'px';
      }
      rows.slice(1).forEach(row=>{
        fitTableMedia(row);
        row.style.height=cellCeil(row.getBoundingClientRect().height,cell)+'px';
      });
    }else{
      cells.forEach((td,index)=>{
        fitTableMedia(td);
        const natural=td.getBoundingClientRect().height;
        td.style.height=(cellCeil(natural+(index===0?gridlineWidth:0),cell)-(index===0?gridlineWidth:0))+'px';
      });
    }
    if(zone&&innerWidth<=780){
      const y=zone.getBoundingClientRect().top-item.scroll.getBoundingClientRect().top+item.scroll.scrollTop;
      const offset=((y-gridlineWidth)%cell+cell)%cell;
      zone.style.marginTop=(cell-offset)+'px';
    }
    // Center each visual between the end of its text and the row boundary.
    for(const view of [zone,menu,collapse,linked]){
      if(!view)continue;
      const textNode=view.previousSibling;
      if(!textNode||textNode.nodeType!==Node.TEXT_NODE)continue;
      const range=document.createRange();
      range.selectNodeContents(textNode);
      const textBottom=range.getBoundingClientRect().bottom;
      const bottom=(innerWidth>780?view.closest('tr'):view.closest('td')).getBoundingClientRect().bottom;
      const rect=view===menu?view.querySelector('img').getBoundingClientRect():view.getBoundingClientRect();
      const visibleTop=rect.top+(view===menu?rect.height*142/480:0);
      const visibleHeight=view===menu?rect.height*menuVisibleRatio:rect.height;
      const currentTop=parseFloat(getComputedStyle(view).top)||0;
      view.style.position='relative';
      const scrollTop=item.scroll.getBoundingClientRect().top-item.scroll.scrollTop;
      const earliest=cellCeil(textBottom-scrollTop,cell)+gridlineWidth;
      const latest=Math.floor((bottom-scrollTop-visibleHeight-gridlineWidth)/cell)*cell+gridlineWidth;
      const centered=Math.round(((textBottom+bottom-visibleHeight)/2-scrollTop-gridlineWidth)/cell)*cell+gridlineWidth;
      const target=latest>=earliest?Math.max(earliest,Math.min(centered,latest)):earliest;
      view.style.top=(currentTop+scrollTop+target-visibleTop)+'px';
    }
  }

  function alignMedia(item,cell,dashboard=false){
    const selector=dashboard?mediaSelector+',.dashboards-comparison-nav':mediaSelector;
    const frames=[...item.body.querySelectorAll(selector)].filter(element=>!element.parentElement.closest(selector));
    for(const element of frames){
      element.classList.remove('portfolio-grid-media');
      if(element.matches('.dashboards-comparison-nav'))element.style.removeProperty('padding-top');
      for(const property of ['--media-grid-offset','--media-base-bottom','--media-grid-left','--media-grid-width','--media-grid-height'])
        element.style.removeProperty(property);
      if(element.dataset.websiteGridFrame==='brand')element.style.removeProperty('--brand-grid-tail');
    }
    const scrollRect=item.scroll.getBoundingClientRect();
    for(const element of frames){
      if(element.matches('.dashboards-comparison-nav')){
        const y=element.getBoundingClientRect().top-scrollRect.top+item.scroll.scrollTop;
        element.style.paddingTop=Math.max(0,cellCeil(y,cell)-y)+'px';
        continue;
      }
      const rect=element.getBoundingClientRect();
      if(!rect.width||!rect.height)continue;
      const y=element.matches('[data-website-grid-frame],#clients .v12-proof-strip img')
        ?rect.top-item.body.getBoundingClientRect().top
        :rect.top-scrollRect.top+item.scroll.scrollTop;
      const topOffset=dashboard?Math.max(0,cellCeil(y-gridlineWidth,cell)+gridlineWidth-y):item.grid.topOffset(y);
      const localX=rect.left-scrollRect.left+item.scroll.scrollLeft;
      const rightX=rect.right-scrollRect.left+item.scroll.scrollLeft;
      const frame=item.grid.frame(localX,rightX);
      if(element.matches('#clients .v12-proof-strip img,.v12-iteration--three .v12-shot'))
        element.style.setProperty('--media-grid-height',(Math.max(1,Math.round(rect.height/cell))*cell-gridlineWidth)+'px');
      element.style.setProperty('--media-grid-offset',topOffset+'px');
      element.style.setProperty('--media-grid-left',frame.left+'px');
      element.style.setProperty('--media-grid-width',frame.width+'px');
      element.style.setProperty('--media-base-bottom',(parseFloat(getComputedStyle(element).marginBottom)||0)+'px');
      element.classList.add('portfolio-grid-media');
      window.sizeWebsiteGridFrame(element,cell,gridlineWidth);
      if(element.matches('.case-study-table'))window.alignComparisonTable(item,cell);
      if(dashboard&&element.matches('#dashboards-comparison button,#sharing .dashboards-view,#homepage .dashboards-view')){
        const height=element.getBoundingClientRect().height;
        element.style.setProperty('--media-grid-height',(Math.max(1,Math.round((height+gridlineWidth)/cell))*cell-gridlineWidth)+'px');
      }
      if(dashboard&&element.matches('.dashboards-process-table'))alignDashboardTable(item,cell);
    }
  }

  function alignDividers(item,cell){
    const scrollRect=item.scroll.getBoundingClientRect();
    for(const element of item.body.querySelectorAll('.case-grid-divider,.v35-nav-comparison-row')){
      const y=element.getBoundingClientRect().top-scrollRect.top+item.scroll.scrollTop;
      element.style.setProperty('--case-divider-offset',(cellCeil(y,cell)-y).toFixed(3)+'px');
    }
  }

  function coverGeometry(x,cell,W){
    const shell=x.body.querySelector('.v26-hero-shell,.cd-hero-inner');
    const meta=shell?.querySelector('.v26-hero-eyebrow,.cd-kicker');
    const title=shell?.querySelector('h1');
    const deck=shell?.querySelector('.v26-hero-description,.cd-deck');
    const back=x.shell.querySelector('.case-back,.cd-back');
    const right=x.shell.querySelector('.case-header-links,.cd-nav-right');
    if(!shell||!meta||!title||!deck||!back||!right)return;


    shell.classList.remove('case-cover-desktop');
    const viewport=x.scroll.getBoundingClientRect();
    const H=window.caseStudyCoverHeight(x.scroll);
    const backRect=back.getBoundingClientRect(),rightRect=right.getBoundingClientRect();
    const rightLinks=[...right.querySelectorAll('.case-neighbor,.cd-neighbor')];
    const navBottom=Math.max(backRect.bottom,rightRect.bottom,...rightLinks.map(el=>el.getBoundingClientRect().bottom))-viewport.top;
    const metaRect=meta.getBoundingClientRect(),center=viewport.left+W/2;
    const fits=center-metaRect.width/2>=backRect.right+cell*2
      &&center+metaRect.width/2<=rightRect.left-cell*2;
    shell.classList.toggle('case-meta-inline',fits);
    shell.style.setProperty('--case-meta-top',(backRect.top-viewport.top+(backRect.height-metaRect.height)/2)+'px');
    window.alignCaseStudyHeaderInk(x.shell,right,backRect,rightRect,viewport,cell);
    const reserve=Math.ceil(navBottom+cell);
    shell.style.setProperty('--case-nav-reserve',reserve+'px');
    const style=getComputedStyle(shell);
    const gap=parseFloat(style.rowGap)||16,bottom=parseFloat(style.paddingBottom)||cell*2;
    // CURATE's desktop cover reserves two title lines and three description lines.
    // Keep the device geometry independent of this project's actual line breaks.
    const referenceTitle= W>=1000 ? (parseFloat(getComputedStyle(title).lineHeight)||0)*2 : title.getBoundingClientRect().height;
    const referenceDeck= W>=1000 ? (parseFloat(getComputedStyle(deck).lineHeight)||0)*3 : deck.getBoundingClientRect().height;
    const fixed=reserve+(fits?0:meta.getBoundingClientRect().height)
      +referenceTitle+referenceDeck+gap*3+bottom;
    const desired=Math.min(1080,W-cell*2);
    const ratio=1284/2048;


    const landscape=Math.max(0,Math.min(1,(W/H-1.08)/.35));
    const fitting=Math.max(Math.min(desired,320),Math.min(desired,(H-fixed)/ratio));
    const width=desired+(fitting-desired)*landscape;
    shell.style.setProperty('--case-laptop-width',width.toFixed(3)+'px');
    const flowHeight=Math.max(H,Math.ceil(fixed+width*ratio));
    shell.style.setProperty('--case-cover-height',flowHeight+'px');
    const desktop=Math.max(0,Math.min(1,(W-1000)/200))
      *Math.max(0,Math.min(1,(W/H-1.05)/.35));
    if(!desktop)return;
    const laptop=shell.querySelector('.escentral-device-laptop');
    const device=shell.querySelector('.v26-device-stage,.cd-hero-image');
    if(!laptop||!device)return;
    const origin=shell.getBoundingClientRect().top;
    const metaNow=meta.getBoundingClientRect(),titleNow=title.getBoundingClientRect(),deckNow=deck.getBoundingClientRect();
    const metaTop=metaNow.top-origin,metaBottom=metaNow.bottom-origin;
    const laptopRatio=laptop.naturalWidth?laptop.naturalHeight/laptop.naturalWidth:1212/2048;
    const padding=cell*2;


    const maxLaptopHeight=Math.min(
      H-2*metaBottom-2*referenceTitle-4*padding,
      H-2*referenceDeck-4*padding
    );
    const phoneLimit=(H/4-referenceDeck/2-padding)/(ratio-.75*laptopRatio);
    const desktopWidth=Math.min(900,W*.58,H*.9,maxLaptopHeight/laptopRatio,phoneLimit,desired);
    if(desktopWidth<320)return;
    const targetTop=(H-desktopWidth*laptopRatio)/2;
    const targetBottom=targetTop+desktopWidth*laptopRatio;
    const titleMid=(metaBottom+targetTop)/2;
    const descriptionMid=(targetBottom+H)/2;
    const mix=(from,to)=>from+(to-from)*desktop;
    shell.style.setProperty('--case-desktop-meta-top',metaTop+'px');
    shell.style.setProperty('--case-desktop-title-mid',mix(titleNow.top-origin+titleNow.height/2,titleMid)+'px');
    shell.style.setProperty('--case-desktop-description-mid',mix(deckNow.top-origin+deckNow.height/2,descriptionMid)+'px');
    shell.style.setProperty('--case-desktop-device-top',mix(device.getBoundingClientRect().top-origin,targetTop)+'px');
    shell.style.setProperty('--case-laptop-width',mix(width,desktopWidth).toFixed(3)+'px');
    shell.style.setProperty('--case-cover-height',mix(flowHeight,H)+'px');
    shell.classList.add('case-cover-desktop');
  }
  function layout(){
    frame=0;
    // Mirror index.html's responsive grid size on standalone case pages.
    const cell=innerWidth<620?12.4:innerWidth<900?15:14.5;
    document.documentElement.style.setProperty('--cell',cell+'px');
    for(const item of cases){
      if(!item.scroll.clientWidth)continue;
      const geometry=sharedGeometry(item.scroll.clientWidth,cell);
      item.grid=gridGeometry(geometry.gridPhase,cell);
      item.scroll.style.setProperty('--portfolio-grid-phase',geometry.gridPhase.toFixed(3)+'px');
      item.shell.style.setProperty('--portfolio-scrollbar-width',(innerWidth-item.scroll.clientWidth).toFixed(3)+'px');
      item.body.style.setProperty('--portfolio-case-width',geometry.width.toFixed(3)+'px');
      item.body.style.setProperty('--portfolio-case-left',geometry.left.toFixed(3)+'px');
      item.body.style.setProperty('--portfolio-three-col',String(Math.floor((geometry.cols-2)/3)));
      item.body.style.setProperty('--portfolio-two-col',String(Math.floor((geometry.cols-1)/2)));
      item.body.style.setProperty('--dashboard-flow-side-cols',String(Math.floor((geometry.cols-3)/2)));
      if(item.shell.id==='case-study-shell'){
        item.body.style.setProperty('--v30-shell-width',geometry.width+'px');
        item.body.style.setProperty('--v30-shell-left',geometry.left+'px');
      }
      item.geom=geometry;
      window.alignCaseStudySpacing(item,cell,true);
      coverGeometry(item,cell,item.scroll.clientWidth);
      window.alignCaseStudyLabels(item,cell);
      applyInfoGeometry(item,cell);
      window.alignComparisonTable(item,cell,true);
      const dashboard=item.body.querySelector('.dashboards-flow');
      alignMedia(item,cell);
      if(dashboard){
        applyInfoGeometry(item,cell);
      }
      if(dashboard){
        // Align in document order after earlier cards have their final heights.
        alignMedia(item,cell,true);
        window.alignCaseStudyVisualLabels(item,cell,'.dashboards-comparison-tabs > *,.v12-stage,.v12-label');
      }
      if(item.body.querySelector('#navigation .v35-navigation-comparison')){
        window.alignCaseStudyVisualLabels(item,cell,'.v12-label,.v12-stage,.cd-index');
      }
      // Label alignment can change the flow after surfaces were measured.
      // Snap their final positions after all layout adjustments.
      const scrollRect=item.scroll.getBoundingClientRect();
      for(const box of item.body.querySelectorAll(infoSelector)){
        box.style.removeProperty('--info-top');
        const y=box.getBoundingClientRect().top-scrollRect.top+item.scroll.scrollTop;
        box.style.setProperty('--info-top',(cellCeil(y,cell)+gridlineWidth-y)+'px');
      }
      alignDashboardFlow(item,cell);
      alignDividers(item,cell);
      window.alignImpactDividers(item,cell);
      window.alignCaseStudySpacing(item,cell);
    }
  }

  function scheduleLayout(){
    if(frame)return;
    frame=requestAnimationFrame(layout);
  }
  window.addEventListener('resize',scheduleLayout,{passive:true});
  window.addEventListener('load',scheduleLayout,{once:true});
  document.addEventListener('load',event=>{
    if(event.target.matches?.('#dashboards-comparison img'))return;
    scheduleLayout();
  },true);
  document.fonts?.ready.then(scheduleLayout);
  document.fonts?.addEventListener('loadingdone',scheduleLayout);
  scheduleLayout();
})();
