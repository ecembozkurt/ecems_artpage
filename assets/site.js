// Gallery, exhibition wall and painting viewer. All three read data/artworks.json.
const $ = id => document.getElementById(id);
const gallery = $('gallery'), wall = $('wall'), viewer = $('viewer');
const EMAIL = 'ecemartworks@gmail.com';
let works = [], shown = [], current = 0;

// Unconfirmed titles are left off the page until the real one is in artworks.json.
const title = a => /^(title to confirm|untitled)?$/i.test((a.title || '').trim()) ? '' : a.title.trim();
// Title and credit together, e.g. "4 Men, reproduction" or "After Caravaggio".
const label = a => {
  const t = title(a), c = a.credit || '';
  return t && c ? t + ', ' + c[0].toLowerCase() + c.slice(1) : t || c;
};
const unavailable = a => /^(sold|no longer available|not for sale)$/i.test(a.status || '');
const details = a => [a.year, a.medium, a.dimensions].filter(Boolean).join(', ');

function card(a, className) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = className;
  const img = new Image();
  const size = (w, h) => {
    b.style.setProperty('--r', (w / h).toFixed(4));
    b.style.setProperty('--s', Math.sqrt(w / h).toFixed(4)); // similar area for every painting on the wall
  };
  size(a.width || 4, a.height || 5);
  if (!a.width || !a.height) img.onload = () => size(img.naturalWidth, img.naturalHeight);
  img.loading = 'lazy';
  img.alt = a.alt || title(a) || 'Painting by Ecem Bozkurt';
  img.src = a.thumb || a.image;
  const caption = document.createElement('span');
  caption.className = 'work-caption';
  caption.textContent = [[label(a), a.year].filter(Boolean).join(', '), unavailable(a) && a.status].filter(Boolean).join('. ');
  b.append(img, caption);
  b.onclick = () => open(a);
  return b;
}

function renderGallery(category) {
  shown = works.filter(a => !category || a.category === category);
  gallery.replaceChildren(...shown.map(a => card(a, 'work')));
}

function show(i) {
  current = (i + shown.length) % shown.length;
  const a = shown[current], name = title(a);
  const img = $('viewer-img');
  img.src = a.image;
  img.alt = a.alt || name || 'Painting by Ecem Bozkurt';
  const strong = document.createElement('strong'), span = document.createElement('span');
  strong.textContent = label(a) || a.category;
  const status = unavailable(a) ? a.status : a.price || 'Price and availability on request';
  span.textContent = [details(a), status].filter(Boolean).join('. ');
  $('viewer-caption').replaceChildren(strong, span);
  const link = $('viewer-link');
  const page = new URL('index.html#work/' + a.id, location.href).href;
  link.textContent = a.etsy_url ? 'View on Etsy' : 'Ask about this painting';
  link.href = a.etsy_url || `mailto:${EMAIL}?subject=${encodeURIComponent('Inquiry about ' + (label(a) || 'a painting'))}&body=${encodeURIComponent('\n\nPainting: ' + page)}`;
  link.hidden = unavailable(a);
  link.target = a.etsy_url ? '_blank' : '';
  link.rel = 'noopener';
  history.replaceState(null, '', '#work/' + a.id);
}

function open(a) {
  if (!shown.includes(a)) shown = works;
  show(shown.indexOf(a));
  if (!viewer.open) viewer.showModal();
}

function openFromHash() {
  const id = (location.hash.match(/^#work\/(.+)$/) || [])[1];
  const a = id && works.find(w => w.id === id);
  if (a) open(a);
}

$('viewer-prev').onclick = () => show(current - 1);
$('viewer-next').onclick = () => show(current + 1);
$('viewer-close').onclick = () => viewer.close();
viewer.addEventListener('click', e => { if (e.target.className === 'viewer-stage') viewer.close(); });
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') show(current - 1);
  if (e.key === 'ArrowRight') show(current + 1);
});
viewer.addEventListener('close', () => {
  history.replaceState(null, '', location.pathname + location.search);
});
window.addEventListener('hashchange', openFromHash);

const filters = document.querySelectorAll('[data-filter]');
filters.forEach(b => b.onclick = () => {
  filters.forEach(x => x.setAttribute('aria-pressed', x === b));
  renderGallery(b.dataset.filter);
});

if (wall) {
  const prev = $('wall-prev'), next = $('wall-next');
  const update = () => {
    prev.disabled = wall.scrollLeft < 2;
    next.disabled = wall.scrollLeft > wall.scrollWidth - wall.clientWidth - 2;
  };
  const move = dir => wall.scrollBy({
    left: dir * wall.clientWidth * .7,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
  });
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  wall.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  wall.update = update;
}

$('year').textContent = new Date().getFullYear();

// Videos come from data/videos.json. The section stays hidden while the list is empty.
function videoCard(v) {
  const box = document.createElement('figure');
  let player;
  if (v.file) {
    player = document.createElement('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'metadata';
    player.src = v.file;
  } else {
    player = document.createElement('iframe');
    player.src = v.youtube ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.youtube) : 'https://player.vimeo.com/video/' + encodeURIComponent(v.vimeo);
    player.loading = 'lazy';
    player.allow = 'fullscreen; picture-in-picture';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
  }
  player.title = v.title;
  const caption = document.createElement('figcaption');
  caption.textContent = [v.title, v.text].filter(Boolean).join('. ');
  box.append(player, caption);
  return box;
}
if ($('videos')) {
  fetch('data/videos.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : [])
    .then(list => {
      $('video-list').replaceChildren(...list.map(videoCard));
      $('videos').hidden = !list.length;
    })
    .catch(console.error);
}

fetch('data/artworks.json', { cache: 'no-cache' })
  .then(r => { if (!r.ok) throw Error('artworks.json: ' + r.status); return r.json(); })
  .then(all => {
    works = all.filter(a => !a.detail_of);
    if (gallery) renderGallery('');
    if (wall) {
      works = shown = works.filter(a => a.category === 'Figures & Portraits');
      wall.replaceChildren(...works.map(a => card(a, 'hung')));
      wall.update();
    }
    openFromHash();
  })
  .catch(err => {
    console.error(err);
    (gallery || wall).textContent = 'The paintings could not be loaded. Please reload the page.';
  });
