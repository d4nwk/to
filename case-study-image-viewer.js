(() => {
  if (window.__caseStudyImageViewerInitialized) return;
  window.__caseStudyImageViewerInitialized = true;

  const selector = 'dialog.case-image-viewer';
  const mediaSelector = 'img:not([hidden]),video:not([hidden])';
  const bound = new WeakSet();

  window.getCaseStudyFigureCaption = element =>
    element.closest('figure')?.querySelector(':scope > figcaption')?.innerText.replace(/\s+/g, ' ').trim() || '';

  function reset(dialog) {
    dialog.classList.remove('is-wide');
    dialog.scrollTop = 0;
  }

  function setImageAccess(dialog) {
    if (!bound.has(dialog)) {
      bound.add(dialog);
      dialog.addEventListener('close', () => {
        if (!dialog.open) reset(dialog);
      });
    }

    for (const image of dialog.querySelectorAll(mediaSelector)) {
      const description = image.alt || image.dataset.description || 'Expanded image';
      image.setAttribute('role', 'button');
      image.tabIndex = 0;
      image.draggable = false;
      image.setAttribute('aria-pressed', String(dialog.classList.contains('is-wide')));
      image.setAttribute(
        'aria-label',
        `${description} - click to ${dialog.classList.contains('is-wide') ? 'fit to screen height' : 'view full width'}`
      );
    }
  }

  function toggleSize(dialog) {
    dialog.classList.toggle('is-wide');
    dialog.scrollTop = 0;
    setImageAccess(dialog);
  }

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const dialog = event.target.closest(selector);
    if (!dialog?.open) return;

    if (event.target === dialog) {
      dialog.close();
      return;
    }

    if (event.target.closest(mediaSelector)?.closest(selector) === dialog) {
      toggleSize(dialog);
    }
  }, true);

  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (!(event.target instanceof Element)) return;
    const image = event.target.closest(mediaSelector);
    const dialog = image?.closest(selector);
    if (!image || !dialog?.open) return;

    event.preventDefault();
    toggleSize(dialog);
  }, true);

  const observer = new MutationObserver(records => {
    for (const { target, attributeName } of records) {
      if (target instanceof HTMLDialogElement && target.matches(selector)) {
        if (target.open) {
          setImageAccess(target);
        if (document.activeElement === target) target.querySelector(mediaSelector)?.focus({preventScroll: true});
        } else reset(target);
      } else if (attributeName === 'hidden' && target.matches(mediaSelector)) {
        const dialog = target.closest(selector);
        if (dialog?.open) setImageAccess(dialog);
      }
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    attributes: true,
    attributeFilter: ['open', 'hidden']
  });

  document.querySelectorAll(selector).forEach(dialog => {
    if (dialog.open) setImageAccess(dialog);
  });
})();
