(() => {
  const script=document.currentScript;
  const site=new URL('./',script.src);
  const supported=location.protocol!=='file:';
  const names=['rtcl','dashboards','curate','website'];
  const parameter='case-route';
  const historyKey='portfolio-route-reload';
  const route=name=>new URL(name==='website'?'escentral':name+'/',site);
  const documentURL=name=>new URL('case-studies/'+name+'.html',site);
  const currentDocument=new URL(location.href);
  const mobile=()=>matchMedia('(max-width: 1000px)').matches;
  const caseDocument=(name,source)=>{
    const url=documentURL(name);
    if(source){
      url.search=source.search;
      url.hash=source.hash;
    }
    if(supported)url.searchParams.set(parameter,name);
    return url;
  };
  const opening=script.dataset.openCase;
  if(names.includes(opening)){
    const standalone=mobile()||!supported;
    const target=standalone?caseDocument(opening,currentDocument):new URL(site);
    if(!standalone){
      target.search=currentDocument.search;
      target.hash=currentDocument.hash;
      target.searchParams.set(parameter,opening);
    }
    try{
      // A refresh loads the static entry first. Carry its History API state
      // through the replacement navigation, within this tab only.
      if(history.state?.portfolioCaseDepth>0){
        sessionStorage.setItem(historyKey,JSON.stringify({name:opening,state:history.state}));
      }
    }catch{}
    location.replace(target.href);
    return;
  }

  const requested=currentDocument.searchParams.get(parameter);
  const portfolio=script.hasAttribute('data-portfolio');
  const isCaseRequest=names.includes(requested)&&(portfolio||currentDocument.pathname===documentURL(requested).pathname);
  const initialCase=supported&&window===window.top&&isCaseRequest?requested:null;
  if(portfolio||initialCase){
    const base=document.querySelector('base')||document.createElement('base');
    base.href=portfolio?site.href:document.baseURI;
    if(!base.isConnected)document.head.prepend(base);
  }
  if(initialCase){
    let state=history.state;
    try{
      const pending=JSON.parse(sessionStorage.getItem(historyKey));
      sessionStorage.removeItem(historyKey);
      if(pending?.name===initialCase)state=pending.state;
    }catch{}
    const canonical=route(initialCase);
    canonical.search=currentDocument.search;
    canonical.searchParams.delete(parameter);
    canonical.hash=currentDocument.hash;
    history.replaceState(state,'',canonical);
    if(portfolio)document.documentElement.classList.add('case-route-loading');
  }

  window.portfolioCaseRoutes={
    supported,site,route,documentURL,caseDocument,initialCase,currentDocument,
    activeCase:()=>names.find(name=>location.pathname===route(name).pathname)||null
  };
})();
