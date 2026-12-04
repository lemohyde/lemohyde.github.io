(() => {
  'use strict';
  const drawer = document.querySelector('#site-menu');
  const trigger = document.querySelector('.menu-trigger');
  const closeButton = drawer?.querySelector('.drawer-close');
  if (!drawer || !trigger || !closeButton) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let state = 'closed';
  let timer = 0;
  let frame = 0;
  function finishClose() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (drawer.open) drawer.close();
    drawer.classList.remove('open');
    state = 'closed';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus({ preventScroll: true });
  }
  function closeMenu() {
    if (state !== 'open') return;
    state = 'closing';
    cancelAnimationFrame(frame);
    drawer.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
    if (reducedMotion.matches) finishClose();
    else timer = window.setTimeout(finishClose, 300);
  }
  trigger.addEventListener('click', () => {
    if (state !== 'closed' || drawer.open) return;
    drawer.showModal();
    state = 'open';
    trigger.setAttribute('aria-expanded', 'true');
    closeButton.focus({ preventScroll: true });
    if (reducedMotion.matches) drawer.classList.add('open');
    else frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (state === 'open') drawer.classList.add('open');
      });
    });
  });
  closeButton.addEventListener('click', closeMenu);
  drawer.addEventListener('cancel', event => {
    event.preventDefault();
    closeMenu();
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const rect = drawer.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) closeMenu();
  });
  drawer.addEventListener('transitionend', event => {
    if (event.target === drawer && event.propertyName === 'transform' && state === 'closing') finishClose();
  });
  drawer.addEventListener('close', () => {
    if (!drawer.open && state !== 'closed') finishClose();
  });
})();
