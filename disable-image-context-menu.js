document.addEventListener('contextmenu', event => {
  if (event.target instanceof Element && event.target.closest('img')) {
    event.preventDefault();
  }
});

document.querySelectorAll('img').forEach(image => {
  image.draggable = false;
});

document.addEventListener('dragstart', event => {
  const target = event.target;
  if (
    target instanceof Element &&
    (target.closest('img') || (target.matches('a') && target.querySelector('img')))
  ) {
    event.preventDefault();
  }
}, true);
