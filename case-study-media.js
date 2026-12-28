(() => {
  const framed = window.parent !== window;
  const mobileCanvas = framed && new URLSearchParams(location.search).has('case-canvas');
  const preload = () => {
    for (const image of document.querySelectorAll('.case-body img[loading="lazy"]')) {
      image.loading = 'eager';
    }
    document.dispatchEvent(new Event('portfolio-case-preload'));
  };

  if (!framed) {
    // The scaled mobile view has its own document and compact image sources.
    const mobile = matchMedia('(max-width: 1000px)');
    if (!mobile.matches) preload();
    else mobile.addEventListener('change', preload, {once:true});
    return;
  }

  if (mobileCanvas) {
    for (const image of document.querySelectorAll('.case-body img[data-case-preview]')) {
      image.srcset = image.dataset.casePreview;
    }
    // Let the browser load previews near the scroll viewport. Decoding the
    // entire study competes with the backing surfaces used during pinch zoom.
  } else {
    for (const image of document.querySelectorAll('.case-body img[data-case-desktop-eager]')) image.loading = 'eager';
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
    if (event.data?.type === 'portfolio-case-preload' && !mobileCanvas) preload();
    if (event.data?.type === 'portfolio-case-open') {
      scroll.scrollTo({top:0, behavior:'instant'});
      window.dispatchEvent(new Event('resize'));
    }
    if (event.data?.type === 'portfolio-case-focus') scroll.focus({preventScroll:true});
  });
  document.addEventListener('DOMContentLoaded', async () => {
    const cover = document.querySelectorAll('.case-body .v26-device-stage img');
    for (const image of cover) image.loading = 'eager';
    await Promise.allSettled([...cover].map(image => image.decode()));
    window.parent.postMessage({type:'portfolio-case-prepared'}, '*');
  }, {once:true});
})();
