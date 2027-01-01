// Gallery, exhibition room and painting details. All read data/artworks.json.
const $ = id => document.getElementById(id);
const gallery = $('gallery'), wallArt = $('wall-art'), dialog = $('art-dialog');
// One room per collection, in walking order. A painting's "category" decides its room.
const ROOMS = [
  { id: 'portraits', number: 'I', name: 'Figures & Portraits', text: 'A quiet encounter with gesture, character, and the human figure.' },
  { id: 'animals', number: 'II', name: 'Animals', text: 'Cats, a dog, a cow, and a full house at the cinema.' },
  { id: 'landscapes', number: 'III', name: 'Landscapes & Nature', text: 'Hills, a forest, and water under changing skies.' },
  { id: 'los-angeles', number: 'IV', name: 'Los Angeles', text: 'Palm trees and city light.' },
  { id: 'everyday', number: 'V', name: 'Everyday Impressions', text: 'Still lifes and familiar things, seen slowly.' }
];
const roomUrl = r => 'room-one.html?room=' + r.id;
// "Figures & Portraits" becomes two lines, with the last word in italics.
const roomTitle = r => {
  const words = r.name.split(' '), last = words.pop();
  return (words.length ? esc(words.join(' ')) + '<br>' : '') + `<em>${esc(last)}.</em>`;
};
const inRoom = r => works.filter(a => a.category === r.name);
let works = [], wall = 0, room, hung = [];

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Unconfirmed titles are left off the page until the real one is in artworks.json.
const title = a => /^(title to confirm|untitled)?$/i.test((a.title || '').trim()) ? '' : a.title.trim();
// Title and credit together, e.g. "4 Men, reproduction" or "After Caravaggio".
const label = a => {
  const t = title(a), c = a.credit || '';
  return t && c ? t + ', ' + c[0].toLowerCase() + c.slice(1) : t || c;
};
const alt = a => a.alt || title(a) || 'Painting by Ecem Bozkurt';
const unavailable = a => /^(sold|no longer available|not for sale)$/i.test(a.status || '');
const inquiry = a => {
  const page = new URL('index.html#work/' + a.id, location.href).href;
  return `mailto:ecemartworks@gmail.com?subject=${encodeURIComponent('Inquiry about ' + (label(a) || 'a painting'))}&body=${encodeURIComponent('\n\nPainting: ' + page)}`;
};

function card(a) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'art-card';
  b.innerHTML = `<div class="art-frame"><img loading="lazy" src="${esc(a.thumb || a.image)}" alt="${esc(alt(a))}"></div>
    <div class="art-info"><div>${title(a) ? `<h4>${esc(title(a))}</h4>` : ''}<p>${esc([a.category, a.year].filter(Boolean).join(' · '))}</p>${a.medium ? `<p>${esc(a.medium)}</p>` : ''}
    ${a.credit ? `<p>${esc(a.credit)}</p>` : ''}${unavailable(a) ? `<p class="work-status">${esc(a.status)}</p>` : ''}</div><span class="arrow" aria-hidden="true">↗</span></div>`;
  b.onclick = () => openArt(a);
  return b;
}

let group = 'All', material = '';
function renderGallery() {
  // "Acrylic and oil on canvas" counts as acrylic.
  const pick = r => inRoom(r).filter(a => (a.medium || '').toLowerCase().includes(material.toLowerCase()));
  const rooms = ROOMS.filter(r => (group === 'All' || r.name === group) && pick(r).length);
  if (!rooms.length) { gallery.innerHTML = '<p class="none">No works here in this material.</p>'; return; }
  gallery.replaceChildren(...rooms.map(r => {
    const box = document.createElement('section'), grid = document.createElement('div');
    box.className = 'collection';
    box.innerHTML = `<div class="collection-head"><h3>${esc(r.name)}</h3><a href="${roomUrl(r)}">Enter room ${r.number} ↗</a></div>`;
    grid.className = 'gallery';
    grid.append(...pick(r).map(card));
    box.append(grid);
    return box;
  }));
}

function renderDoors() {
  $('rooms').innerHTML = ROOMS.filter(r => inRoom(r).length).map(r => {
    const a = inRoom(r)[0];
    return `<a class="door" href="${roomUrl(r)}"><span class="door-wall"><img src="${esc(a.thumb || a.image)}" alt="" loading="lazy"></span>
      <span class="eyebrow">ROOM ${r.number}</span><span class="door-name">${esc(r.name)}</span></a>`;
  }).join('');
}

const phone = matchMedia('(max-width: 560px)');
const perWall = () => phone.matches ? 1 : 3;

function renderRoom() {
  const rooms = ROOMS.filter(r => inRoom(r).length);
  room = rooms.find(r => r.id === new URLSearchParams(location.search).get('room')) || rooms[0];
  hung = inRoom(room);
  const lead = hung[0];
  document.title = `Room ${room.number} · ${room.name} | Ecem Artworks`;
  document.querySelectorAll('[data-room]').forEach(x => { x.textContent = 'ROOM ' + room.number; });
  $('room-name').innerHTML = roomTitle(room);
  $('room-text').textContent = room.text;
  $('room-preview').src = lead.image;
  $('room-preview').alt = alt(lead);
  $('room-nav').innerHTML = rooms.map(r => `<a href="${roomUrl(r)}#exhibition"${r === room ? ' aria-current="page"' : ''}>${r.number}. ${esc(r.name)}</a>`).join('');
  room.next = rooms[(rooms.indexOf(room) + 1) % rooms.length];
  renderWall();
}

function renderWall() {
  const n = perWall(), last = Math.ceil(hung.length / n) - 1, two = x => String(x).padStart(2, '0');
  wall = Math.min(wall, last);
  wallArt.replaceChildren(...hung.slice(wall * n, wall * n + n).map((a, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hanging';
    b.innerHTML = `<span class="frame"><img src="${esc(a.thumb || a.image)}" alt="${esc(alt(a))}"></span>
      <span class="placard">${[two(wall * n + i + 1), esc(title(a))].filter(Boolean).join(' / ')}${a.medium ? '<br>' + esc(a.medium) : ''}${unavailable(a) ? `<br><span class="work-status">${esc(a.status)}</span>` : ''}</span>`;
    b.onclick = () => openArt(a);
    return b;
  }));
  $('wall-counter').textContent = `WALL ${two(wall + 1)} / ${two(last + 1)}`;
  $('prev').disabled = wall === 0;
  $('next').textContent = wall === last ? `Next room: ${room.next.name} →` : 'Next wall →';
  $('next').setAttribute('aria-label', wall === last ? 'Next room: ' + room.next.name : 'Next exhibition wall');
}

function openArt(a) {
  const facts = [a.medium, a.year, a.dimensions].filter(Boolean).join(' · ');
  const status = unavailable(a) ? a.status : a.price || 'Price and availability on request';
  // The gallery and the exhibition room each have their own look for this window.
  const [box, picture, text, small, button] = gallery ? ['detail', '', '', 'eyebrow', 'button'] : ['viewer-layout', 'viewer-image', 'viewer-details', 'kicker', ''];
  $('dialog-content').innerHTML = `<div class="${box}"><div class="${picture}"><img src="${esc(a.image)}" alt="${esc(alt(a))}"></div>
    <div class="${text}"><p class="${small}">${esc(a.category)}</p>${title(a) ? `<h2>${esc(title(a))}</h2>` : ''}
    ${a.credit ? `<p>${esc(a.credit)}</p>` : ''}${facts ? `<p>${esc(facts)}</p>` : ''}<p>${esc(status)}</p>
    ${unavailable(a) ? '' : `<a class="${button}" href="${esc(a.etsy_url || inquiry(a))}"${a.etsy_url ? ' target="_blank" rel="noopener"' : ''}>${a.etsy_url ? 'View on Etsy ↗' : 'Inquire about this work ↗'}</a>`}</div></div>`;
  history.replaceState(null, '', '#work/' + a.id);
  if (!dialog.open) dialog.showModal();
}

function openFromHash() {
  const id = (location.hash.match(/^#work\/(.+)$/) || [])[1];
  const a = id && works.find(w => w.id === id);
  if (a) openArt(a);
}

$('close-dialog').onclick = () => dialog.close();
dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => history.replaceState(null, '', location.pathname + location.search));
window.addEventListener('hashchange', openFromHash);

document.querySelectorAll('[data-filter], [data-material]').forEach(b => b.onclick = () => {
  b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-pressed', x === b); });
  if ('filter' in b.dataset) group = b.dataset.filter; else material = b.dataset.material;
  renderGallery();
});
if (wallArt) {
  $('prev').onclick = () => { wall--; renderWall(); };
  $('next').onclick = () => {
    if ((wall + 1) * perWall() >= hung.length) location.href = roomUrl(room.next) + '#exhibition';
    else { wall++; renderWall(); }
  };
  phone.addEventListener('change', () => room && renderWall());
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
    if (gallery) { renderDoors(); renderGallery(); }
    if (wallArt) renderRoom();
    openFromHash();
  })
  .catch(err => {
    console.error(err);
    (gallery || wallArt).textContent = 'The paintings could not be loaded. Please reload the page.';
  });
