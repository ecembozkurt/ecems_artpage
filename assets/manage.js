// Editing page for the art page. It saves by making one commit through GitHub's API,
// using a key that only Ecem has. Without a key this page can't change anything.
const OWNER = 'ecembozkurt', REPO = 'ecems_artpage', BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const RAW = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/`;
const PAINTINGS = 'data/artworks.json', VIDEOS = 'data/videos.json', KEY = 'artpage-key';
const $ = id => document.getElementById(id);
const editor = $('editor'), videoEditor = $('video-editor');
let key = localStorage.getItem(KEY), paintings = [], videos = [], editing = null, source = null, corners = null, busy = false;

$('key-link').href = 'https://github.com/settings/personal-access-tokens/new?name=Edit+my+art+page' +
  `&description=Used+by+the+editing+page+of+my+art+page&target_name=${OWNER}&expires_in=366&contents=write`;

/* Messages and screens */
function say(text, isError = false) {
  const m = $('message');
  m.hidden = !text;
  m.textContent = text || '';
  m.className = isError ? 'error' : '';
}
function screen(id) {
  for (const s of ['connect', 'list', 'editor', 'video-editor']) $(s).hidden = s !== id;
  $('sign-out').hidden = !key;
  scrollTo(0, 0);
}
function explain(err) {
  console.error(err);
  if (err.friendly) return err.message;
  if (err.status === 401) return localStorage.getItem(KEY)
    ? 'GitHub didn’t accept the key. It may have expired. Make a new one and paste it here.'
    : 'GitHub didn’t accept the key. Check that you copied all of it.';
  if (err.status === 403 || err.status === 404) return 'The key isn’t allowed to change your art page. Make a new one and check that ecems_artpage is selected.';
  return 'That didn’t work, and nothing was changed. Check your internet connection and try again.';
}
const problem = text => Object.assign(Error(text), { friendly: true });

/* GitHub */
async function api(path, method = 'GET', body, accept = 'application/vnd.github+json') {
  const r = await fetch(API + path, {
    method, cache: 'no-store',
    headers: { Authorization: 'Bearer ' + key, Accept: accept, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body)
  });
  if (!r.ok) throw Object.assign(Error(`${method} ${path}: ${r.status}`), { status: r.status });
  return accept.includes('raw') ? r.text() : r.json();
}
async function readJson(path, ref) {
  try {
    return JSON.parse(await api(`/contents/${path}?ref=${ref}`, 'GET', null, 'application/vnd.github.raw+json'));
  } catch (e) {
    if (e.status === 404 && path === VIDEOS) return [];
    throw e;
  }
}
const base64 = blob => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.split(',')[1]);
  r.onerror = no;
  r.readAsDataURL(blob);
});
// Applies `change` to the newest version of the list, so edits from another device are kept.
async function save(path, change, files, message) {
  const tree = [];
  for (const [name, blob] of Object.entries(files)) {
    const b = await api('/git/blobs', 'POST', { content: await base64(blob), encoding: 'base64' });
    tree.push({ path: name, mode: '100644', type: 'blob', sha: b.sha });
  }
  for (let attempt = 1; ; attempt++) {
    const head = (await api(`/git/ref/heads/${BRANCH}`)).object.sha;
    const list = change(await readJson(path, head));
    const base = (await api(`/git/commits/${head}`)).tree.sha;
    const t = await api('/git/trees', 'POST', {
      base_tree: base,
      tree: [...tree, { path, mode: '100644', type: 'blob', content: JSON.stringify(list, null, 2) + '\n' }]
    });
    const c = await api('/git/commits', 'POST', { message, tree: t.sha, parents: [head] });
    try {
      await api(`/git/refs/heads/${BRANCH}`, 'PATCH', { sha: c.sha });
      return list;
    } catch (e) {
      if (![409, 422].includes(e.status) || attempt === 3) throw e;
    }
  }
}
async function work(form, text, task) {
  if (busy) return;
  busy = true;
  const buttons = form.querySelectorAll('button');
  buttons.forEach(b => b.disabled = true);
  say(text);
  try {
    await task();
    drawList();
    screen('list');
    say('Saved. Your page updates in about two minutes.');
  } catch (e) {
    say(explain(e), true);
  } finally {
    busy = false;
    buttons.forEach(b => b.disabled = false);
  }
}

/* List */
const realTitle = a => /^(title to confirm|untitled)?$/i.test((a.title || '').trim()) ? '' : a.title;
function picture(img, path) {
  img.onerror = () => { img.onerror = null; img.src = RAW + path; }; // just saved, not published yet
  img.src = path;
}
function drawList() {
  $('paintings').replaceChildren(...paintings.map(a => {
    const li = document.createElement('li'), b = document.createElement('button'), img = new Image(), small = document.createElement('small');
    b.type = 'button';
    img.alt = a.alt || '';
    img.loading = 'lazy';
    picture(img, a.thumb || a.image);
    small.textContent = [a.price, a.status === 'On inquiry' ? 'Available' : a.status].filter(Boolean).join(', ');
    b.append(img, realTitle(a) || 'No title', small);
    b.onclick = () => edit(a);
    li.append(b);
    return li;
  }));
  $('videos').replaceChildren(...videos.map(v => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button';
    b.className = 'link danger';
    b.textContent = 'Remove';
    b.onclick = () => {
      if (b.textContent === 'Remove') { b.textContent = 'Yes, remove this video'; return; }
      work($('list'), 'Removing the video…', async () => {
        videos = await save(VIDEOS, l => l.filter(x => x.id !== v.id), {}, `Remove video: ${v.title}`);
      });
    };
    li.append(v.title, b);
    return li;
  }));
  if (!videos.length) $('videos').textContent = 'None yet. The video section appears on your page when you add one.';
}
async function load() {
  say('Opening your paintings…');
  try {
    [paintings, videos] = await Promise.all([readJson(PAINTINGS, BRANCH), readJson(VIDEOS, BRANCH)]);
    drawList();
    screen('list');
    say('');
    return true;
  } catch (e) {
    screen('connect');
    say(explain(e), true);
    return false;
  }
}

/* Painting form */
const FIELDS = ['title', 'category', 'year', 'price', 'medium', 'dimensions', 'status', 'etsy_url', 'credit', 'alt'];
function edit(a) {
  editing = a;
  source = corners = null;
  editor.reset();
  $('editor-title').textContent = a ? realTitle(a) || 'Painting without a title' : 'Add a painting';
  if (a) {
    for (const f of FIELDS) editor.elements[f].value = f === 'title' ? realTitle(a) : a[f] || '';
    if (!['Sold', 'No longer available', 'Not for sale'].includes(a.status)) editor.elements.status.value = 'On inquiry';
    picture($('current-photo'), a.thumb || a.image);
    $('current-photo').alt = a.alt || '';
  }
  editor.elements.place.options[0].text = a ? 'Keep its place' : 'First';
  editor.elements.place.options[1].hidden = editor.elements.place.options[1].disabled = !a;
  $('current-photo').hidden = !a;
  $('crop').hidden = $('crop-help').hidden = true;
  $('remove-box').hidden = !a;
  $('remove').hidden = false;
  $('remove-confirm').hidden = true;
  say('');
  screen('editor');
}

const handles = [...$('crop').querySelectorAll('button')];
function drawCorners() {
  handles.forEach((h, i) => { h.style.left = corners[i][0] * 100 + '%'; h.style.top = corners[i][1] * 100 + '%'; });
  $('crop-shape').setAttribute('points', corners.map(c => c.map(v => v * 100).join(',')).join(' '));
}
const clamp = v => Math.min(1, Math.max(0, v));
handles.forEach((h, i) => {
  h.onpointerdown = e => { h.setPointerCapture(e.pointerId); };
  h.onpointermove = e => {
    if (!h.hasPointerCapture(e.pointerId)) return;
    const r = $('crop').getBoundingClientRect();
    corners[i] = [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
    drawCorners();
  };
  h.onkeydown = e => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    corners[i] = corners[i].map((v, k) => clamp(v + d[k] * .005));
    drawCorners();
  };
});
$('photo').onchange = async () => {
  const file = $('photo').files[0];
  if (!file) return;
  const img = new Image(), url = URL.createObjectURL(file);
  img.src = url;
  try {
    await img.decode();
  } catch {
    $('photo').value = '';
    say('This browser can’t open that photo. Save it as a JPEG and try again.', true);
    return;
  } finally {
    URL.revokeObjectURL(url);
  }
  const k = Math.min(1, 2600 / Math.max(img.naturalWidth, img.naturalHeight));
  source = $('crop-canvas');
  source.width = Math.round(img.naturalWidth * k);
  source.height = Math.round(img.naturalHeight * k);
  source.getContext('2d').drawImage(img, 0, 0, source.width, source.height);
  corners = [[0, 0], [1, 0], [1, 1], [0, 1]];
  $('current-photo').hidden = true;
  $('crop').hidden = $('crop-help').hidden = false;
  drawCorners();
  say('');
};

// Solves the 8 numbers that map the straight output rectangle onto the four chosen corners.
function perspective(W, H, q) {
  const m = [];
  [[0, 0], [W, 0], [W, H], [0, H]].forEach(([X, Y], i) => {
    const [x, y] = q[i];
    m.push([X, Y, 1, 0, 0, 0, -x * X, -x * Y, x], [0, 0, 0, X, Y, 1, -y * X, -y * Y, y]);
  });
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    if (Math.abs(m[c][c]) < 1e-9) throw problem('The four dots need to sit on the four corners of the painting.');
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const f = m[r][c] / m[c][c];
      for (let k = c; k < 9; k++) m[r][k] -= f * m[c][k];
    }
  }
  return m.map((row, i) => row[8] / row[i]);
}
function straighten() {
  const w = source.width, h = source.height, q = corners.map(([x, y]) => [x * (w - 1), y * (h - 1)]);
  // The corners must run clockwise around a simple shape.
  for (let i = 0; i < 4; i++) {
    const [a, b, c] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]];
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < w * h / 500)
      throw problem('The four dots need to sit on the four corners of the painting.');
  }
  const d = (i, j) => Math.hypot(q[i][0] - q[j][0], q[i][1] - q[j][1]);
  let W = (d(0, 1) + d(3, 2)) / 2, H = (d(0, 3) + d(1, 2)) / 2;
  const k = Math.min(1, 1800 / Math.max(W, H));
  W = Math.round(W * k); H = Math.round(H * k);
  const out = document.createElement('canvas'), ctx = out.getContext('2d');
  out.width = W; out.height = H;
  const from = source.getContext('2d').getImageData(0, 0, w, h).data, to = ctx.createImageData(W, H);
  const [a, b, c, e, f, g, u, v] = perspective(W - 1, H - 1, q);
  for (let Y = 0, o = 0; Y < H; Y++) for (let X = 0; X < W; X++, o += 4) {
    const z = u * X + v * Y + 1;
    const x = Math.min(w - 1.001, Math.max(0, (a * X + b * Y + c) / z)), y = Math.min(h - 1.001, Math.max(0, (e * X + f * Y + g) / z));
    const x0 = x | 0, y0 = y | 0, s = x - x0, t = y - y0, p = (y0 * w + x0) * 4;
    for (let n = 0; n < 3; n++)
      to.data[o + n] = (from[p + n] * (1 - s) + from[p + 4 + n] * s) * (1 - t) + (from[p + w * 4 + n] * (1 - s) + from[p + w * 4 + 4 + n] * s) * t;
    to.data[o + 3] = 255;
  }
  ctx.putImageData(to, 0, 0);
  return out;
}
const jpeg = (canvas, q) => new Promise((ok, no) => canvas.toBlob(b => b ? ok(b) : no(Error('toBlob')), 'image/jpeg', q));
function smaller(canvas, max) {
  const k = Math.min(1, max / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
  c.width = Math.round(canvas.width * k); c.height = Math.round(canvas.height * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, c.width, c.height);
  return c;
}

const slug = s => s.normalize('NFKD').toLowerCase().replace(/ı/g, 'i').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const stamp = () => new Date().toISOString().replace(/\D/g, '').slice(0, 14);

editor.onsubmit = e => {
  e.preventDefault();
  const values = Object.fromEntries(FIELDS.map(f => [f, editor.elements[f].value.trim()]));
  const place = editor.elements.place.value || (editing ? '' : 'first');
  if (!editing && !source) return say('Choose a photo of the painting first.', true);
  if (values.etsy_url && !/^https:\/\/([\w-]+\.)*etsy\.com\//.test(values.etsy_url)) return say('The Etsy link should start with https://www.etsy.com/', true);
  if (/^\d+([.,]\d+)*$/.test(values.price)) values.price = '$' + values.price;
  if (editing && !values.title) values.title = editing.title; // keeps “Title to confirm” as it was
  if (editing && realTitle(editing) && !editor.elements.title.value.trim()) values.title = '';
  const was = editing, name = values.title && realTitle(values) || 'painting without a title';
  work(editor, 'Saving…', async () => {
    const id = was ? was.id : `${slug(realTitle(values)) || 'painting'}-${stamp()}`, files = {}, photo = {};
    if (source) {
      const full = straighten(), file = `${id}-${stamp()}.jpg`;
      photo.image = `assets/img/works/${file}`;
      photo.thumb = `assets/img/thumbs/${file}`;
      files[photo.image] = await jpeg(full, .88);
      files[photo.thumb] = await jpeg(smaller(full, 1000), .82);
      photo.width = full.width;
      photo.height = full.height;
    }
    paintings = await save(PAINTINGS, list => {
      let i = list.findIndex(a => a.id === id);
      if (was && i < 0) throw problem('This painting was removed from another device. Reload this page.');
      const item = { ...(was ? list[i] : { id }), ...values, ...photo };
      if (photo.image) delete item.original_image;
      if (!was) { list.unshift(item); i = 0; } else list[i] = item;
      if (place) { list.splice(i, 1); place === 'first' ? list.unshift(item) : list.push(item); }
      return list;
    }, files, `${was ? 'Update' : 'Add'} ${name}`);
  });
};
$('remove').onclick = () => { $('remove').hidden = true; $('remove-confirm').hidden = false; };
$('remove-no').onclick = () => { $('remove').hidden = false; $('remove-confirm').hidden = true; };
$('remove-yes').onclick = () => {
  const a = editing;
  work(editor, 'Removing…', async () => {
    paintings = await save(PAINTINGS, l => l.filter(x => x.id !== a.id), {}, `Remove ${realTitle(a) || 'a painting'}`);
  });
};

/* Videos */
function embed(url) {
  const y = url.match(/^https:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  const v = url.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/);
  return y ? { youtube: y[1] } : v ? { vimeo: v[1] } : null;
}
videoEditor.onsubmit = e => {
  e.preventDefault();
  const el = videoEditor.elements, url = el.url.value.trim(), file = el.file.files[0], title = el.title.value.trim();
  const link = url && embed(url);
  if (!url && !file) return say('Add a link or choose a video file.', true);
  if (url && !link) return say('That link isn’t a YouTube or Vimeo video.', true);
  if (!url && !/\.mp4$/i.test(file.name)) return say('The file needs to be an MP4. For other videos, upload to YouTube and paste the link.', true);
  if (!url && file.size > 40e6) return say('That file is larger than 40 MB. Upload it to YouTube and paste the link instead.', true);
  if (!title) return say('Give the video a title.', true);
  work(videoEditor, 'Saving the video. A large file can take a minute…', async () => {
    const id = `video-${stamp()}`, item = { id, title, text: el.text.value.trim(), ...(link || { file: `assets/video/${id}.mp4` }) };
    videos = await save(VIDEOS, l => [item, ...l], link ? {} : { [item.file]: file }, `Add video: ${title}`);
  });
};

/* Start */
$('add').onclick = () => edit(null);
$('add-video').onclick = () => { videoEditor.reset(); say(''); screen('video-editor'); };
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { say(''); screen('list'); });
$('sign-out').onclick = () => { localStorage.removeItem(KEY); key = null; say('This device is disconnected.'); screen('connect'); };
$('connect-form').onsubmit = async e => {
  e.preventDefault();
  key = $('key').value.trim();
  if (await load()) { localStorage.setItem(KEY, key); $('key').value = ''; } else { key = null; $('sign-out').hidden = true; }
};
key ? load() : screen('connect');
