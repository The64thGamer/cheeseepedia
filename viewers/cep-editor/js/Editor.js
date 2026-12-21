const FILE_MAP = {
  'content.md':    { name: 'Content',  type: 'text'  },
  'old.md':        { name: 'Old',      type: 'text'  },
  'meta.json':     { name: 'Meta',     type: 'text'  },
  'photo.avif':    { name: 'Photo',    type: 'image' },
  'lowphoto.avif': { name: 'LowPhoto', type: 'image' },
};

const TOAST_CSS = 'https://uicdn.toast.com/editor/latest/toastui-editor.min.css';
const TOAST_JS  = 'https://uicdn.toast.com/editor/latest/toastui-editor-all.min.js';
const JSZIP_JS  = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const SUGGESTIONS_URL = '/viewers/cep-js/compiled-json/Suggestions.json';
const TITLE_MAP_URL = '/viewers/cep-solid/compiled-json/titleToFolderIDMap.json';
const RELATED_URL = '/viewers/cep-js/compiled-json/related.json';
const SUBMIT_URL = '/submit';
const LOGIN_URL = '/viewers/cep-editor/Login.html';
const IMAGE_EXT = /\.(avif|jpe?g|png|webp|heic|heif)$/i;
const IMAGE_ACCEPT = '.avif,.jpg,.jpeg,.png,.webp,.heic,.heif';

const META_MAP = {
  title:              { type: 'line',     el: 'MetaTitle' },
  type:               { type: 'dropdown', el: 'MetaType' },
  pageThumbnailFile:  { type: 'line',     el: 'MetaThumbnail' },
  pageThumbnailVideo: { type: 'line',     el: 'MetaVideoLink' },
  downloadLinks:      { type: 'list',     el: 'MetaDownloads' },
  citations:          { type: 'list',     el: 'MetaCitations' },
  tags:               { type: 'list',     el: 'MetaTags', suggestions: 'tags' },
  startDate:          { type: 'date',     el: 'MetaStartDate' },
  endDate:            { type: 'date',     el: 'MetaEndDate' },
  recommend:          { type: 'boolean',  el: 'MetaRecommend' },
  latitudeLongitude:  { type: 'pair',     el: 'MetaLatLong', labels: ['Latitude', 'Longitude'] },
  credits: {
    type: 'objectList', el: 'MetaCredits',
    fields: [
      { key: 'role', label: 'Role', type: 'line' },
      { key: 'n',    label: 'Name', type: 'line', suggestions: 'credits' },
    ],
  },
  stages: {
    type: 'objectList', el: 'MetaStages',
    fields: [
      { key: 'n',    label: 'Name',        type: 'line', suggestions: 'stages' },
      { key: 'desc', label: 'Notes', type: 'line' },
      { key: 's',    label: 'Start',       type: 'date', break: true },
      { key: 'e',    label: 'End',         type: 'date' },
    ],
  },
  remodels: {
    type: 'objectList', el: 'MetaRemodels',
    fields: [
      { key: 'n', label: 'Name',  type: 'line', suggestions: 'remodels' },
      { key: 's', label: 'Start', type: 'date' },
    ],
  },
  franchisees: {
    type: 'objectList', el: 'MetaFranchisees',
    fields: [
      { key: 'n', label: 'Name',  type: 'line', suggestions: 'franchisees' },
      { key: 's', label: 'Start', type: 'date', break: true },
      { key: 'e',    label: 'End',   type: 'date' },
    ],
  },
  animatronics: {
    type: 'objectList', el: 'MetaAnimatronics',
    fields: [
      { key: 'n',    label: 'Name',        type: 'line', suggestions: 'animatronics' },
      { key: 'desc', label: 'Notes', type: 'line' },
      { key: 'l',    label: 'Serial Number',    type: 'line' },
      { key: 's',    label: 'Start',       type: 'date', break: true },
      { key: 'e',    label: 'End',         type: 'date' },
    ],
  },
  fixtures: {
    type: 'objectList', el: 'MetaFixtures',
    fields: [
      { key: 'n',    label: 'Name',        type: 'line', suggestions: 'fixtures' },
      { key: 'desc', label: 'Notes', type: 'line' },
      { key: 's',    label: 'Start',       type: 'date', break: true },
      { key: 'e',    label: 'End',         type: 'date' },
    ],
  },
  walkarounds: {
    type: 'objectList', el: 'MetaWalkarounds',
    fields: [
      { key: 'n',    label: 'Name',        type: 'line', suggestions: 'walkarounds' },
      { key: 'desc', label: 'Notes', type: 'line' },
      { key: 's',    label: 'Start',       type: 'date', break: true },
      { key: 'e',    label: 'End',         type: 'date' },
    ],
  },
  attractions: {
    type: 'objectList', el: 'MetaAttractions',
    fields: [
      { key: 'n',    label: 'Name',        type: 'line', suggestions: 'attractions' },
      { key: 'desc', label: 'Notes', type: 'line' },
      { key: 's',    label: 'Start',       type: 'date', break: true },
      { key: 'e',    label: 'End',         type: 'date' },
    ],
  },
  showtapeFormats: { type: 'list', el: 'MetaShowtapeFormats', suggestions: 'showtapeFormats' },
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

let scratch = {};
let currentFolder = null;
let toastEditor = null;
let firstValidFile = null;
let metaData = {};
let SUGGESTIONS = {};
let suggestionsLoaded = false;
let titlesLoaded = false;
let RELATED = [];
let relatedLoaded = false;
let galleryFiles = [];
let thumbUpload = null;

async function loadSuggestions() {
  if (suggestionsLoaded) return;
  try {
    const res = await fetch(SUGGESTIONS_URL);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    SUGGESTIONS = await res.json();
    suggestionsLoaded = true;
  } catch (err) {
    console.warn('Failed to load suggestions:', err);
  }
}

async function loadTitles() {
  if (titlesLoaded) return;
  try {
    const res = await fetch(TITLE_MAP_URL);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const map = await res.json();
    SUGGESTIONS.tags = Object.keys(map).filter(k => !/^https?:\/\//i.test(k) && !/\.avif$/i.test(k));
    titlesLoaded = true;
  } catch (err) {
    console.warn('Failed to load title map:', err);
  }
}

async function loadRelated() {
  if (relatedLoaded) return;
  try {
    const res = await fetch(RELATED_URL);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json();
    RELATED = Object.values(data).flatMap(v => Array.isArray(v?.photos) ? v.photos : []);
    relatedLoaded = true;
  } catch (err) {
    console.warn('Failed to load related.json:', err);
  }
}

const sugg = key => SUGGESTIONS[key] || [];

async function loadToast() {
  if (window.toastui?.Editor) return window.toastui.Editor;
  if (!document.querySelector(`link[href="${TOAST_CSS}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = TOAST_CSS;
    document.head.appendChild(link);
  }
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TOAST_JS;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return window.toastui.Editor;
}

async function loadJSZip() {
  if (window.JSZip) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = JSZIP_JS;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function showEdit() {
  document.getElementById('EditBlock').style.display = '';
  document.getElementById('EditRawBlock').style.display = 'none';
  document.getElementById('HelpBlock').style.display = 'none';

  initMetaFields();

  if (!toastEditor) {
    const Editor = await loadToast();
    toastEditor = new Editor({
      el: document.getElementById('ToastUI'),
                             initialEditType: 'wysiwyg',
                             previewStyle: 'tab',
                             height: '50em',
                             initialValue: scratch['content.md'] || '',
                             events: { change: () => { scratch['content.md'] = toastEditor.getMarkdown(); } },
    });
  } else {
    toastEditor.setMarkdown(scratch['content.md'] || '');
  }
}

function hasSession() {
  return !!localStorage.getItem('discourse_user_api_key');
}

function updateAuthUI() {
  const loggedIn = hasSession();
  document.getElementById('ButtonLogin').style.display = loggedIn ? 'none' : '';
  document.getElementById('ButtonSubmit').style.display = loggedIn ? '' : 'none';
  if (loggedIn) document.getElementById('ButtonRelogin').style.display = 'none';
}

function openLogin() {
  window.open(LOGIN_URL, 'cepLogin', 'width=420,height=520');
}

function relogin() {
  localStorage.removeItem('discourse_user_api_key');
  localStorage.removeItem('discourse_client_id');
  document.getElementById('ButtonRelogin').style.display = 'none';
  document.getElementById('SubmitStatus').textContent = '';
  updateAuthUI();
  openLogin();
}

window.addEventListener('storage', e => {
  if (e.key === 'discourse_user_api_key') updateAuthUI();
});

function showEditRaw() {
  document.getElementById('EditBlock').style.display = 'none';
  document.getElementById('EditRawBlock').style.display = '';
  document.getElementById('HelpBlock').style.display = 'none';
  if (firstValidFile) showRaw(firstValidFile, FILE_MAP[firstValidFile]);
}

function showHelp() {
  document.getElementById('EditBlock').style.display = 'none';
  document.getElementById('EditRawBlock').style.display = 'none';
  document.getElementById('HelpBlock').style.display = '';
}

function blankMetaData() {
  const data = {};
  for (const [key, cfg] of Object.entries(META_MAP)) {
    if (cfg.type === 'list' || cfg.type === 'objectList') data[key] = [];
    else if (cfg.type === 'pair') data[key] = ['', ''];
    else if (cfg.type === 'date') data[key] = '0000-00-00';
    else if (cfg.type === 'boolean') data[key] = false;
    else if (cfg.type === 'dropdown') {
      const el = document.getElementById(cfg.el);
      data[key] = el?.options[0]?.value || '';
    } else data[key] = '';
  }
  return data;
}

export async function loadFolder(articleId) {
  const isNew = !(await pageExists(articleId));
  const folder = isNew ? randomId() : articleId;

  const params = new URLSearchParams(location.search);
  const tagParam = params.get('tag');
  const typeParam = params.get('type');

  if (isNew) {
    params.delete('=');
    params.delete('tag');
    params.delete('type');
    params.set('', folder);
    history.replaceState(null, '', `${location.pathname}?${params.toString()}`);
  }

  currentFolder = folder;
  scratch = {};
  firstValidFile = null;
  galleryFiles = [];
  thumbUpload = null;

  await loadSuggestions();
  await loadTitles();

  if (isNew) {
    scratch['content.md'] = '';
    const blank = blankMetaData();

    if (typeParam) {
      const typeEl = document.getElementById(META_MAP.type.el);
      const matchedType = matchTypeOption(typeEl, typeParam);
      if (matchedType) blank.type = matchedType;
    }

    if (tagParam) {
      const tagTitle = await lookupTitle(tagParam);
      if (tagTitle) blank.tags = [tagTitle];
    }

    scratch['meta.json'] = JSON.stringify(blank, null, 2);
    firstValidFile = 'content.md';
  }

  for (const [file, cfg] of Object.entries(FILE_MAP)) {
    const btn = document.getElementById(`Button${cfg.name}`);
    const rawDiv = document.getElementById(`Raw${cfg.name}`);
    if (rawDiv) rawDiv.style.display = 'none';
    if (btn) btn.onclick = () => showRaw(file, cfg);

    if (isNew) {
      const isKept = file === 'content.md' || file === 'meta.json';
      if (btn) btn.style.display = isKept ? '' : 'none';
      if (isKept) {
        const fileEl = document.getElementById(`File${cfg.name}`);
        if (fileEl) fileEl.addEventListener('input', e => { scratch[file] = e.target.value; });
      }
      continue;
    }

    const url = `/content/${folder}/${file}`;
    const head = await fetch(url, { method: 'HEAD' });

    if (!head.ok) {
      if (btn) btn.style.display = 'none';
      continue;
    }

    if (btn) btn.style.display = '';
    if (!firstValidFile) firstValidFile = file;

    if (cfg.type === 'text') {
      scratch[file] = await (await fetch(url)).text();
      const fileEl = document.getElementById(`File${cfg.name}`);
      if (fileEl) fileEl.addEventListener('input', e => { scratch[file] = e.target.value; });
    } else {
      scratch[file] = await (await fetch(url)).blob();
    }
  }
  document.getElementById('ButtonLogin').onclick = openLogin;
  document.getElementById('ButtonRelogin').onclick = relogin;
  updateAuthUI();
  document.getElementById('ButtonSubmit').onclick = submitZip;
  document.getElementById('ButtonEdit').onclick = showEdit;
  document.getElementById('ButtonEditRaw').onclick = showEditRaw;
  document.getElementById('ButtonHelp').onclick = showHelp;
  document.getElementById('ZipDownload').onclick = downloadAllAsZip;
  document.getElementById('ButtonAddPhoto').onclick = replacePhoto;
  document.getElementById('ButtonReplacePhoto').onclick = replacePhoto;
  document.getElementById('ZipReupload').onclick = reuploadZip;
  const addGalleryBtn = document.getElementById('ButtonAddGalleryImages');
  if (addGalleryBtn) addGalleryBtn.onclick = addGalleryImages;

  refreshPhotoButtons();
  renderGallery();
  showEdit();
}

function showRaw(file, cfg) {
  const el = document.getElementById(`File${cfg.name}`);
  if (cfg.type === 'text') el.value = scratch[file];
  else el.src = URL.createObjectURL(scratch[file]);

  for (const c of Object.values(FILE_MAP)) {
    document.getElementById(`Raw${c.name}`).style.display = c.name === cfg.name ? '' : 'none';
  }
}

function loadMetaData() {
  try {
    metaData = JSON.parse(scratch['meta.json'] || '{}');
  } catch {
    metaData = {};
  }
}

function saveMetaData() {
  scratch['meta.json'] = JSON.stringify(metaData, null, 2);
}

function applyBreak(el) {
  if (!el || el.nextElementSibling?.classList.contains('MetaLineBreak')) return;
  const brk = document.createElement('div');
  brk.className = 'MetaLineBreak';
  el.insertAdjacentElement('afterend', brk);
}

function applyTypeVisibility() {
  const type = (document.getElementById('MetaType').value || '').toLowerCase();
  document.querySelectorAll('#EditBlock [data-types]').forEach(el => {
    const list = el.dataset.types.split(',').map(t => t.trim().toLowerCase());
    el.style.display = list.includes(type) ? '' : 'none';
  });
  const titleEl = document.getElementById('MetaTitle');
  if (titleEl) titleEl.style.display = type === 'videos' ? 'none' : '';
}

async function updateThumbnailPreview() {
  const img = document.getElementById('MetaThumbnailPreview');
  const input = document.getElementById('MetaThumbnail');
  if (!img || !input) return;

  if (thumbUpload) {
    img.src = URL.createObjectURL(thumbUpload.file);
    img.style.display = '';
    return;
  }

  const name = input.value.trim();
  if (!name) { img.style.display = 'none'; img.src = ''; return; }

  await loadRelated();
  const match = RELATED.find(r => r.t === name);
  if (!match) { img.style.display = 'none'; img.src = ''; return; }

  const url = `/content/${match.p}/photo.avif`;
  try {
    const head = await fetch(url, { method: 'HEAD' });
    if (head.ok) { img.src = url; img.style.display = ''; }
    else { img.style.display = 'none'; img.src = ''; }
  } catch {
    img.style.display = 'none';
    img.src = '';
  }
}

function initMetaFields() {
  loadMetaData();

  if ((metaData.type || '').toLowerCase() === 'videos' && !metaData.pageThumbnailVideo
    && /^https?:\/\//i.test((metaData.title || '').trim())) {
    metaData.pageThumbnailVideo = metaData.title.trim();
  metaData.title = '';
  saveMetaData();
    }
    for (const [key, cfg] of Object.entries(META_MAP)) {
      RENDERERS[cfg.type](key, cfg);
      if (cfg.break) applyBreak(document.getElementById(cfg.el));
    }

    applyTypeVisibility();
    const typeEl = document.getElementById('MetaType');
    if (typeEl && !typeEl.dataset.visBound) {
      typeEl.dataset.visBound = '1';
      typeEl.addEventListener('change', applyTypeVisibility);
    }

    const thumbEl = document.getElementById('MetaThumbnail');
    if (thumbEl && !thumbEl.dataset.previewBound) {
      thumbEl.dataset.previewBound = '1';
      thumbEl.addEventListener('input', updateThumbnailPreview);
      document.getElementById('ButtonThumbUpload').onclick = pickThumbImage;
      document.getElementById('ButtonThumbRemove').onclick = removeThumbImage;
    }
    refreshThumbUpload();
    updateThumbnailPreview();
}

function refreshThumbUpload() {
  const active = !!thumbUpload;
  document.getElementById('MetaThumbnail').disabled = active;
  document.getElementById('ButtonThumbUpload').style.display = active ? 'none' : '';
  document.getElementById('ButtonThumbRemove').style.display = active ? '' : 'none';
}

function pickThumbImage() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = IMAGE_ACCEPT;

  input.onchange = () => {
    const file = input.files[0];
    if (!file || !IMAGE_EXT.test(file.name)) return;

    thumbUpload = { id: randomId(), file, sent: false };
    metaData.pageThumbnailFile = thumbUpload.id;
    saveMetaData();
    document.getElementById('MetaThumbnail').value = thumbUpload.id;
    refreshThumbUpload();
    updateThumbnailPreview();
  };

  input.click();
}

function removeThumbImage() {
  thumbUpload = null;
  metaData.pageThumbnailFile = '';
  saveMetaData();
  document.getElementById('MetaThumbnail').value = '';
  refreshThumbUpload();
  updateThumbnailPreview();
}

async function submitThumbUpload(key, clientId) {
  const meta = blankMetaData();
  meta.type = 'Photos';
  meta.title = thumbUpload.id;
  meta.tags = metaData.title ? [metaData.title] : [];
  meta.startDate = '0000-00-00';

  const zip = new JSZip();
  zip.file('meta.json', JSON.stringify(meta, null, 2));
  zip.file('content.md', '');
  zip.file(thumbUpload.file.name, thumbUpload.file);
  const blob = await zip.generateAsync({ type: 'blob' });

  const res = await fetch(SUBMIT_URL, {
    method: 'POST',
    headers: {
      'X-Api-Key': key,
      'X-Client-Id': clientId,
      'X-Article-Id': thumbUpload.id,
      'Content-Type': 'application/zip',
    },
    body: blob,
  });
  return res.ok;
}

function attachSuggestions(input, list) {
  if (!list?.length || input.dataset.suggestBound) return;
  input.dataset.suggestBound = '1';

  const wrap = document.createElement('div');
  wrap.className = 'MetaSuggestWrap';
  input.replaceWith(wrap);
  wrap.appendChild(input);

  const box = document.createElement('div');
  box.className = 'MetaSuggestBox';
  wrap.appendChild(box);

  let matches = [];
  let active = -1;

  const close = () => { box.style.display = 'none'; box.innerHTML = ''; matches = []; active = -1; };

  const highlight = idx => {
    active = idx;
    [...box.children].forEach((el, i) => el.classList.toggle('active', i === idx));
  };

  const pick = idx => {
    if (idx < 0 || idx >= matches.length) return;
    input.value = matches[idx];
    input.dispatchEvent(new Event('input'));
    close();
  };

  const render = () => {
    const q = input.value.trim().toLowerCase();
    matches = [];
    if (q) {
      const scored = [];
      for (const s of list) {
        const idx = s.toLowerCase().indexOf(q);
        if (idx >= 0) scored.push([idx === 0 ? 0 : 1, s.length, s]);
      }
      scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      matches = scored.slice(0, 8).map(x => x[2]);
    }
    box.innerHTML = '';
    if (!matches.length) { box.style.display = 'none'; return; }
    matches.forEach((s, i) => {
      const opt = document.createElement('div');
      opt.className = 'MetaSuggestItem';
      opt.textContent = s;
      opt.onmousedown = e => { e.preventDefault(); pick(i); };
      box.appendChild(opt);
    });
    box.style.display = 'block';
    highlight(0);
  };

  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', () => setTimeout(close, 100));
  input.addEventListener('keydown', e => {
    if (!matches.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight((active + 1) % matches.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight((active - 1 + matches.length) % matches.length); }
    else if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape') close();
  });
}

function bindLine(el, value, onChange, suggestions) {
  el.value = value || '';
  el.oninput = () => onChange(el.value);
  attachSuggestions(el, suggestions);
}

function bindDropdown(el, value, onChange, options) {
  el.innerHTML = '';
  for (const opt of options) {
    const o = document.createElement('option');
    o.value = opt;
    o.textContent = opt;
    el.appendChild(o);
  }
  el.value = value || options[0];
  el.onchange = () => onChange(el.value);
}

function bindExistingDropdown(el, value, onChange) {
  if (value) {
    const match = Array.from(el.options).find(o => o.value === value);
    if (match) el.value = match.value;
  }
  el.onchange = () => onChange(el.value);
}

function bindCheckbox(el, value, onChange) {
  el.checked = !!value;
  el.onchange = () => onChange(el.checked);
}

function makeSelect(items, value) {
  const el = document.createElement('select');
  for (const [v, label] of items) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    el.appendChild(o);
  }
  el.value = value;
  return el;
}

function buildDateField(container, value, onChange) {
  container.innerHTML = '';
  const isPresent = value === '';
  const [y, m, d] = (isPresent ? '0000-00-00' : (value || '0000-00-00')).split('-');
  const currentYear = new Date().getFullYear();

  const years = [['PRESENT', 'Present'], ['0000', 'Unknown']];
  for (let yr = 1900; yr <= currentYear + 1; yr++) years.push([String(yr), yr]);

  const months = [['00', 'Unknown']];
  MONTHS.forEach((name, i) => months.push([String(i + 1).padStart(2, '0'), name]));

  const days = [['00', 'Unknown']];
  for (let dd = 1; dd <= 31; dd++) days.push([String(dd).padStart(2, '0'), dd]);

  const yearSel = makeSelect(years, isPresent ? 'PRESENT' : y);
  const monthSel = makeSelect(months, m);
  const daySel = makeSelect(days, d);

  const sync = () => {
    const present = yearSel.value === 'PRESENT';
    if (yearSel.value === '0000') monthSel.value = '00';
    const monthUnknown = monthSel.value === '00';
    if (monthUnknown) daySel.value = '00';
    monthSel.disabled = present;
    daySel.disabled = present || monthUnknown;
  };

  const emit = () => {
    sync();
    onChange(yearSel.value === 'PRESENT' ? '' : `${yearSel.value}-${monthSel.value}-${daySel.value}`);
  };

  yearSel.onchange = monthSel.onchange = daySel.onchange = emit;
  sync();

  container.append(yearSel, monthSel, daySel);
}

function makeSimpleRenderer(bindFn) {
  return (key, cfg) => {
    const el = document.getElementById(cfg.el);
    if (!el) return;
    bindFn(el, metaData[key], v => { metaData[key] = v; saveMetaData(); });
  };
}

function renderListField(key, cfg) {
  const container = document.getElementById(cfg.el);
  if (!container) return;

  const items = metaData[key] || [];
  container.innerHTML = '';

  items.forEach((val, i) => {
    const row = document.createElement('div');
    row.className = 'MetaListRow';

    const label = document.createElement('span');
    label.textContent = `${i + 1}.`;

    const input = document.createElement('input');
    input.type = 'text';
    row.append(label, input);
    bindLine(input, val, v => {
      items[i] = v;
      metaData[key] = items;
      saveMetaData();
    }, sugg(cfg.suggestions));

    const removeBtn = document.createElement('button');
    removeBtn.textContent = '−';
    removeBtn.onclick = () => {
      items.splice(i, 1);
      metaData[key] = items;
      saveMetaData();
      renderListField(key, cfg);
    };

    row.appendChild(removeBtn);
    container.appendChild(row);
  });

  const addBtn = document.createElement('button');
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    items.push('');
    metaData[key] = items;
    saveMetaData();
    renderListField(key, cfg);
  };
  container.appendChild(addBtn);
}

function renderPairField(key, cfg) {
  const container = document.getElementById(cfg.el);
  if (!container) return;
  container.innerHTML = '';

  const existing = Array.isArray(metaData[key]) ? metaData[key] : [];
  const pair = [existing[0] || '', existing[1] || ''];
  metaData[key] = pair;

  const labels = cfg.labels || ['', ''];
  labels.forEach((label, i) => {
    const field = document.createElement('div');
    field.className = 'MetaField MetaPairField';

    if (label) {
      const flabel = document.createElement('label');
      flabel.textContent = label;
      field.appendChild(flabel);
    }

    const input = document.createElement('input');
    input.type = 'text';
    field.appendChild(input);
    bindLine(input, pair[i], v => {
      pair[i] = v;
      metaData[key] = pair;
      saveMetaData();
    });

    container.appendChild(field);
  });
}

function renderObjectListField(key, cfg) {
  const container = document.getElementById(cfg.el);
  if (!container) return;

  const items = metaData[key] || [];
  container.innerHTML = '';

  const lines = [];
  for (const f of cfg.fields) {
    if (f.break || !lines.length) lines.push([]);
    lines[lines.length - 1].push(f);
  }

  items.forEach((item, i) => {
    const row = document.createElement('div');
    row.className = 'MetaObjectRow';

    let lastLine = null;
    for (const line of lines) {
      const lineEl = document.createElement('div');
      lineEl.className = 'MetaFieldLine';

      for (const f of line) {
        const field = document.createElement('div');
        field.className = 'MetaField';

        const flabel = document.createElement('label');
        flabel.textContent = f.label;
        field.appendChild(flabel);

        const onChange = v => {
          item[f.key] = v;
          metaData[key] = items;
          saveMetaData();
        };

        if (f.type === 'line') {
          const input = document.createElement('input');
          input.type = 'text';
          field.appendChild(input);
          bindLine(input, item[f.key], onChange, sugg(f.suggestions));
        } else if (f.type === 'dropdown') {
          const select = document.createElement('select');
          bindDropdown(select, item[f.key], onChange, f.options);
          field.appendChild(select);
        } else if (f.type === 'date') {
          const dateWrap = document.createElement('div');
          dateWrap.className = 'MetaDateGroup';
          buildDateField(dateWrap, item[f.key], onChange);
          field.appendChild(dateWrap);
        }

        lineEl.appendChild(field);
      }

      row.appendChild(lineEl);
      lastLine = lineEl;
    }

    const removeBtn = document.createElement('button');
    removeBtn.textContent = '−';
    removeBtn.onclick = () => {
      items.splice(i, 1);
      metaData[key] = items;
      saveMetaData();
      renderObjectListField(key, cfg);
    };
    (lastLine || row).appendChild(removeBtn);

    container.appendChild(row);
  });

  const addBtn = document.createElement('button');
  addBtn.textContent = 'Add';
  addBtn.onclick = () => {
    const blank = {};
    for (const f of cfg.fields) blank[f.key] = f.type === 'date' ? '0000-00-00' : '';
    items.push(blank);
    metaData[key] = items;
    saveMetaData();
    renderObjectListField(key, cfg);
  };
  container.appendChild(addBtn);
}

const RENDERERS = {
  line: (key, cfg) => {
    const el = document.getElementById(cfg.el);
    if (!el) return;
    bindLine(el, metaData[key], v => { metaData[key] = v; saveMetaData(); }, sugg(cfg.suggestions));
  },
  dropdown: makeSimpleRenderer(bindExistingDropdown),
                                                                                                                                                                                                                                      date: makeSimpleRenderer(buildDateField),
                                                                                                                                                                                                                                      boolean: makeSimpleRenderer(bindCheckbox),
                                                                                                                                                                                                                                      pair: renderPairField,
                                                                                                                                                                                                                                      list: renderListField,
                                                                                                                                                                                                                                      objectList: renderObjectListField,
};

function refreshPhotoButtons() {
  const hasPhoto = 'photo.avif' in scratch;
  document.getElementById('ButtonAddPhoto').style.display = hasPhoto ? 'none' : '';
  document.getElementById('ButtonReplacePhoto').style.display = hasPhoto ? '' : 'none';
}

function replacePhoto() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = IMAGE_ACCEPT;

  input.onchange = () => {
    const file = input.files[0];
    if (!file || !IMAGE_EXT.test(file.name)) return;

    scratch['photo.avif'] = file;
    if (!firstValidFile) firstValidFile = 'photo.avif';
    document.getElementById('ButtonPhoto').style.display = '';

    refreshPhotoButtons();
    if (document.getElementById('RawPhoto').style.display !== 'none') {
      showRaw('photo.avif', FILE_MAP['photo.avif']);
    }
  };

  input.click();
}

function renderGallery() {
  const container = document.getElementById('MetaGalleryImages');
  if (!container) return;
  container.innerHTML = '';

  galleryFiles.forEach(name => {
    const item = document.createElement('div');
    item.className = 'MetaGalleryItem';
    item.style.cssText = 'display:inline-flex;flex-direction:column;align-items:center;gap:4px;margin:4px;position:relative;width:112px;';

    const img = document.createElement('img');
    img.className = 'MetaGalleryThumb';
    img.src = URL.createObjectURL(scratch[name]);
    img.alt = name;
    img.style.cssText = 'width:112px;height:112px;object-fit:cover;border-radius:4px;';

    const caption = document.createElement('span');
    caption.className = 'MetaGalleryName';
    caption.textContent = name;
    caption.style.cssText = 'font-size:0.75em;word-break:break-all;text-align:center;';

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'MetaGalleryRemove';
    removeBtn.textContent = '✕';
    removeBtn.title = `Remove ${name}`;
    removeBtn.style.cssText = 'position:absolute;top:2px;right:2px;line-height:1;';
    removeBtn.onclick = () => {
      delete scratch[name];
      galleryFiles = galleryFiles.filter(n => n !== name);
      renderGallery();
    };

    item.append(img, caption, removeBtn);
    container.appendChild(item);
  });
}

function addGalleryImages() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = IMAGE_ACCEPT;
  input.multiple = true;

  input.onchange = () => {
    for (const file of input.files) {
      if (!IMAGE_EXT.test(file.name)) continue;
      if (file.name in FILE_MAP) continue;

      scratch[file.name] = file;
      if (!galleryFiles.includes(file.name)) galleryFiles.push(file.name);
    }
    renderGallery();
  };

  input.click();
}

async function downloadAllAsZip() {
  await loadJSZip();

  const zip = new JSZip();
  for (const [file, content] of Object.entries(scratch)) zip.file(file, content);

  const blob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${currentFolder}.zip`;
  a.click();
  URL.revokeObjectURL(a.href);
}

async function submitZip() {
  const key = localStorage.getItem('discourse_user_api_key');
  const clientId = localStorage.getItem('discourse_client_id');
  const msg = document.getElementById('SubmitStatus');
  const reloginBtn = document.getElementById('ButtonRelogin');
  const showSubmitError = text => {
    msg.textContent = `${text} Download your edits and then re-login.`;
    reloginBtn.style.display = '';
  };

  if (!key || !clientId) { msg.textContent = 'Log in first.'; return; }

  await loadJSZip();
  const zip = new JSZip();
  for (const [file, content] of Object.entries(scratch)) zip.file(file, content);
  const blob = await zip.generateAsync({ type: 'blob' });

  if (blob.size > 25 * 1024 * 1024) { msg.textContent = 'Zip too large (max 25MB).'; return; }

  if (!currentFolder) {
    currentFolder = randomId();
  }

  reloginBtn.style.display = 'none';
  msg.textContent = 'Submitting...';

  if (thumbUpload && !thumbUpload.sent) {
    if (!(await submitThumbUpload(key, clientId))) {
      showSubmitError('Thumbnail image submit failed.');
      return;
    }
    thumbUpload.sent = true;
  }

  const res = await fetch(SUBMIT_URL, {
    method: 'POST',
    headers: {
      'X-Api-Key': key,
      'X-Client-Id': clientId,
      'X-Article-Id': currentFolder,
      'Content-Type': 'application/zip',
    },
    body: blob,
  });

  if (res.ok) {
    msg.textContent = 'Submitted for review.';
  } else {
    const err = (await res.json().catch(() => ({}))).error || res.status;
    showSubmitError(`Submit failed: ${err}`);
  }
}

function reuploadZip() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.zip';

  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;

    await loadJSZip();
    const zip = await JSZip.loadAsync(file);

    for (const [name, cfg] of Object.entries(FILE_MAP)) {
      const entry = zip.file(name);
      if (!entry) continue;

      scratch[name] = cfg.type === 'text' ? await entry.async('text') : await entry.async('blob');
      if (!firstValidFile) firstValidFile = name;
      document.getElementById(`Button${cfg.name}`).style.display = '';
    }

    galleryFiles = [];
    for (const entry of Object.values(zip.files)) {
      if (entry.dir || entry.name in FILE_MAP || !IMAGE_EXT.test(entry.name)) continue;
      scratch[entry.name] = await entry.async('blob');
      galleryFiles.push(entry.name);
    }

    refreshPhotoButtons();
    renderGallery();
    initMetaFields();
    if (toastEditor) toastEditor.setMarkdown(scratch['content.md'] || '');
  };

    input.click();
}

function randomId(len = 16) {
  return Array.from(crypto.getRandomValues(new Uint8Array(len)))
  .map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

async function pageExists(folder) {
  if (!folder) return false;
  try {
    const res = await fetch(`/content/${folder}/meta.json`, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

async function lookupTitle(folder) {
  if (!folder) return null;
  try {
    const res = await fetch(`/content/${folder}/meta.json`);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.title || null;
  } catch {
    return null;
  }
}

function matchTypeOption(typeEl, typeParam) {
  if (!typeEl || !typeParam) return null;
  const wanted = typeParam.trim().toLowerCase();
  const options = Array.from(typeEl.options).map(o => o.value);
  return options.find(v => v.toLowerCase() === wanted)
  || options.find(v => v.toLowerCase() === `${wanted}s`)
  || options.find(v => v.toLowerCase().startsWith(wanted))
  || null;
}
