// Only numeric coordinates and timing values from the renderers are accepted.
export function applyLayout(root) {
  for (const el of root.querySelectorAll('[data-map-x]')) {
    el.style.left = Number(el.dataset.mapX) + '%';
    el.style.top = Number(el.dataset.mapY) + '%';
  }
  // Limit adjacent markers on their widest separation axis, keeping each centre fixed.
  for (const map of root.querySelectorAll('.parking-diagram')) {
    if (!map.closest('#practice,#meeting')) continue;
    const points = Array.from(map.querySelectorAll('.on-diagram[data-map-x]'), el => ({
      el, x: Number(el.dataset.mapX)*10.43+9, y: Number(el.dataset.mapY)*9.6+9
    }));
    for (const point of points) {
      let w=18, h=18;
      for (const other of points) {
        if (point===other) continue;
        const dx=Math.abs(other.x-point.x), dy=Math.abs(other.y-point.y);
        if (Math.max(dx,dy)<0.01) continue;
        if (dx>dy) w=Math.min(w,dx);
        else h=Math.min(h,dy);
      }
      const style=point.el.style;
      style.width=w/10.43+'%';
      style.height=h/9.6+'%';
      style.left=(point.x-w/2)/10.43+'%';
      style.top=(point.y-h/2)/9.6+'%';
      point.el.querySelector('b').style.fontSize=Math.min(1.22,w*.071,h*.083)+'cqw';
    }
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
