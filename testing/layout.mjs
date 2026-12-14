// Only numeric coordinates and timing values from the renderers are accepted.
export function applyLayout(root) {
  for (const el of root.querySelectorAll('[data-map-x]')) {
    el.style.left = Number(el.dataset.mapX) + '%';
    el.style.top = Number(el.dataset.mapY) + '%';
  }
  for (const el of root.querySelectorAll('[data-map-scale]')) {
    el.style.setProperty('--map-zoom', String(Number(el.dataset.mapScale)));
  }
  for (const el of root.querySelectorAll('[data-card-index]')) {
    const index = Number(el.dataset.cardIndex);
    el.style.setProperty('--deal', index * .12 + 's');
    el.style.setProperty('--flip', 1.65 + index * .37 + 's');
  }
}
