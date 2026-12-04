(() => {
  'use strict';
  const viewer = document.querySelector('#viewer');
  const photos = Array.from(document.querySelectorAll('a.photo'));
  if (!viewer || !photos.length || typeof viewer.showModal !== 'function') return;
  const image = viewer.querySelector('#large');
  const caption = viewer.querySelector('#caption');
  const instagram = viewer.querySelector('#viewer-instagram');
  let current = 0, opener;
  function show(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    image.src = photo.href;
    image.alt = photo.querySelector('img').alt;
    caption.hidden = Boolean(photo.closest('#wedding, #nature'));
    caption.textContent = caption.hidden ? '' : `${photo.dataset.caption || image.alt} · ${current + 1} / ${photos.length}`;
    const url = photo.dataset.instagram;
    instagram.hidden = !url;
    if (url) instagram.href = url; else instagram.removeAttribute('href');
  }
  photos.forEach((photo, index) => photo.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); opener = photo; show(index); viewer.showModal();
    viewer.querySelector('#close').focus();
  }));
  viewer.querySelector('#close').addEventListener('click', () => viewer.close());
  viewer.querySelector('#prev').addEventListener('click', () => show(current - 1));
  viewer.querySelector('#next').addEventListener('click', () => show(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('click', event => { if (event.target === viewer) { const r = viewer.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close(); } });
  viewer.addEventListener('close', () => { image.removeAttribute('src'); opener?.focus(); });
})();
