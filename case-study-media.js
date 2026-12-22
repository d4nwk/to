(() => {
  const framed = window.parent !== window;
  const preload = () => {
    for (const image of document.querySelectorAll('.case-body img[loading="lazy"]')) {
      image.loading = 'eager';
    }
    document.dispatchEvent(new Event('portfolio-case-preload'));
  };

  if (!framed) {
    preload();
    return;
  }

  const send = (type, destination) => window.parent.postMessage({type, destination}, '*');
  const isModified = event => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const scroll = document.getElementById('case-study-scroll');
  const directory = document.querySelector('.case-directory');
  directory.addEventListener('click', event => {
    const link = event.target.closest('[data-case-destination]');
    if (!link || isModified(event)) return;
    event.preventDefault();
    send('portfolio-case-navigate', Number(link.dataset.caseDestination));
  });
  for (const type of ['pointerover', 'focusin']) {
    directory.addEventListener(type, event => {
      const link = event.target.closest('[data-case-destination]');
      if (link) send('portfolio-case-prefetch', Number(link.dataset.caseDestination));
    });
  }
  document.querySelector('.case-study-topbar .case-back').addEventListener('click', event => {
    if (isModified(event)) return;
    event.preventDefault();
    send('portfolio-case-close');
  });
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    send('portfolio-case-close');
  }, true);

  document.documentElement.setAttribute('data-portfolio-media', '');
  window.addEventListener('message', event => {
    if (event.source !== window.parent) return;
    if (event.data?.type === 'portfolio-case-preload') preload();
    if (event.data?.type === 'portfolio-case-open') {
      scroll.scrollTo({top:0, behavior:'instant'});
      window.dispatchEvent(new Event('resize'));
    }
    if (event.data?.type === 'portfolio-case-focus') scroll.focus({preventScroll:true});
  });
  document.addEventListener('DOMContentLoaded', async () => {
    const cover = document.querySelectorAll('.case-body .v26-device-stage img');
    await Promise.allSettled([...cover].map(image => image.decode()));
    window.parent.postMessage({type:'portfolio-case-prepared'}, '*');
  }, {once:true});
})();
