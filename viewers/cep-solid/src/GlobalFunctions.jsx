import { loadTitleToFolderIDMap, loadContributors } from './GlobalJsonCache';
import { marked } from 'marked';
import { createMap, loadPins } from './MapRenderer';

const MAP_TYPES = new Set(['locations', 'cancelled locations']);
const MNAMES=['','Jan. ','Feb. ','Mar. ','Apr. ','May ','Jun. ','Jul. ','Aug. ','Sep. ','Oct. ','Nov. ','Dec.'];
const DEFAULT_PINS = ['2zcr9lyoaq2ifmmf', 'bds7nm5tkdgnikq4', 'w4vtcv03ctirl55h','krf2yql5ew4fhjm1'];

export async function fetchMeta(folderID) {
  if (!folderID) return { type: 'home' };

  try {
    const res = await fetch(`/content/${folderID}/meta.json`);
    const type = res.headers.get('content-type') || '';
    if (!res.ok || !type.includes('json')) {
      return { type: 'notfound', folderID };
    }
    return { type: 'article', folderID, ...(await res.json()) };
  } catch {
    return { type: 'notfound', folderID };
  }
}

export async function fetchContent(folderID) {
  const res = await fetch(`/content/${folderID}/content.md`);
  if (!res.ok) throw new Error(`content.md not found for "${folderID}"`);
  return res.text();
}

export async function fetchOld(folderID) {
  const res = await fetch(`/content/${folderID}/old.md`);
  if (!res.ok) return "";
  return res.text();
}

export async function fetchFolderIDFromTitle(title) {
  const cache = await loadTitleToFolderIDMap();
  return cache[title] ?? null;
}

export function getCurrentView() {
  return new URLSearchParams(location.search).get('v') || 'cep-js';
}

export function getFolderPath(folderID) {
  return `/?v=${getCurrentView()}&=${folderID}`;
}

export function getUserPath(name) {
  return `/?v=${getCurrentView()}&user=${encodeURIComponent(name)}`;
}

let contributorLookup = null;

export function loadContributorLookup() {
  contributorLookup ??= loadContributors().then((list) => {
    const map = new Map();
    for (const c of list) {
      for (const key of [c.fu, c.name, c.fn]) {
        const k = (key || '').trim().toLowerCase();
        if (k && !map.has(k)) map.set(k, c);
      }
    }
    return map;
  });
  return contributorLookup;
}

let contributorsByArticle = null;

export function loadContributorsByArticle() {
  contributorsByArticle ??= loadContributors().then((list) => {
    const map = new Map();
    for (const c of list) {
      for (const id of c.articles || []) {
        if (!map.has(id)) map.set(id, []);
        map.get(id).push(c);
      }
    }
    return map;
  });
  return contributorsByArticle;
}

export function formatUtc(iso) {
  return iso ? iso.replace('T', ' ').replace(/:\d\dZ$/, ' UTC') : '???';
}

export function convertStartDate(date) {
  if (!date || date === '0000-00-00' || !date.trim()) return '???';

  const [y, m, d] = date.split('-');
  const year = parseInt(y, 10);
  const month = parseInt(m, 10);
  const day = parseInt(d, 10);

  if (!year) return '???';

  const monthName = month ? MNAMES[month] : '';
  const dayNum = day ? String(day) : '';

  if (monthName && dayNum) return `${monthName} ${dayNum}, ${year}`;
  if (monthName) return `${monthName} ${year}`;
  return String(year);
}


export function convertEndDate(date) {
  if (date === '0000-00-00') return '???';
  if (!date || !date.trim()) return 'Present';

  const [y, m, d] = date.split('-');
  const year = parseInt(y, 10);
  const month = parseInt(m, 10);
  const day = parseInt(d, 10);

  if (!year) return '???';

  const monthName = month ? MNAMES[month] : '';
  const dayNum = day ? String(day) : '';

  if (monthName && dayNum) return `${monthName} ${dayNum}, ${year}`;
  if (monthName) return `${monthName} ${year}`;
  return String(year);
}

export async function fetchImage(folderID) {
  if (!folderID) return null;

  return (
    <a href={getFolderPath(folderID)}>
      <img
        ref={(img) => {
          const low = `/content/${folderID}/lowphoto.avif`;
          const full = `/content/${folderID}/photo.avif`;
          img.onload = () => {
            const hi = new Image();
            hi.onload = () => (img.src = full);
            hi.src = full;
          };
          img.onerror = () => (img.src = full);
          img.src = low;
        }}
        alt=""
        loading="lazy"
        class=""
      />
    </a>
  );
}

function decodeEntities(str) {
  const el = document.createElement("textarea");
  el.innerHTML = str;
  return el.value;
}

export async function fetchCardExcerpt(meta, maxLength = 160) {
  const folderID = await fetchFolderIDFromTitle(meta.title);
  if (!folderID) return(
    <a href={getFolderPath(folderID)} class="CardImageExcerpt">
      Error?
    </a>
  );

  const contentMD = (await fetchContent(folderID)) || (await fetchOld(folderID));
  if (!contentMD) return(
    <a href={getFolderPath(folderID)} class="CardImageExcerpt">
      No Article Content. Come write some!
    </a>
  );

  const plainText = decodeEntities(contentMD)
    .split("[").join("")
    .split("]").join("")
    .split("#").join("")
    .replace(/\s+/g, " ")
    .trim();

  if (!plainText) return(
    <a href={getFolderPath(folderID)} class="CardImageExcerpt">
      No Article Content. Come write some!
    </a>
  );

  const excerpt = plainText.length <= maxLength
    ? plainText
    : `${plainText.slice(0, plainText.slice(0, maxLength).lastIndexOf(" "))}…`;

  return (
    <a href={getFolderPath(folderID)} class="CardImageExcerpt">
      {excerpt}
    </a>
  );
}

export function loadKey(key, fallback = null, validate) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = typeof fallback === 'string' ? raw : JSON.parse(raw);
    return validate && !validate(value) ? fallback : value;
  } catch {
    return fallback; 
  }
}

export function saveKey(key, value) {
  try {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadPinned = () => loadKey('Pins', DEFAULT_PINS, Array.isArray);

export function togglePin(folderID) {
  const pins = loadPinned();
  const next = pins.includes(folderID) ? pins.filter((id) => id !== folderID) : [...pins, folderID];
  saveKey('Pins', next);
  return next.includes(folderID);
}

export async function fetchThumbnailWLinkToArticle(meta) {
  const link = await fetchFolderIDFromTitle(meta.title);
  if (!link) return null;

  let thumbnailFolderID = null;

  if (meta?.pageThumbnailFile) {
    thumbnailFolderID = await fetchFolderIDFromTitle(meta.pageThumbnailFile);
  } else {
    const hasOwnPhoto = await new Promise((resolve) => {
      const probe = new Image();
      probe.onload = () => resolve(true);
      probe.onerror = () => {
        const full = new Image();
        full.onload = () => resolve(true);
        full.onerror = () => resolve(false);
        full.src = `/content/${link}/photo.avif`;
      };
      probe.src = `/content/${link}/lowphoto.avif`;
    });
    if (hasOwnPhoto) thumbnailFolderID = link;
  }
  if (!thumbnailFolderID) return null;

  const loadAlt = async (img) => {
    const [md, old] = await Promise.all([
      fetchContent(link).catch(() => ''),
      fetchOld(link).catch(() => ''),
    ]);
    const source = await resolveBracketLinks(md || old || '');
    img.alt = (
      new DOMParser().parseFromString(marked.parse(source), 'text/html').body.textContent || ''
    ).trim();
  };

  return (
    <a href={getFolderPath(link)}>
      <img
        ref={(img) => {
          const low = `/content/${thumbnailFolderID}/lowphoto.avif`;
          const full = `/content/${thumbnailFolderID}/photo.avif`;
          img.onload = () => {
            img.onload = null;
            const hi = new Image();
            hi.onload = () => (img.src = full);
            hi.src = full;
          };
          img.onerror = () => {
            img.onerror = null;
            img.src = full;
          };
          img.src = low;
          loadAlt(img);
        }}
        alt=""
        loading="lazy"
        class=""
      />
    </a>
  );
}
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function splitHighlight(text, words) {
  const source = (text || '').replace(/[‘’]/g, "'");
  const usable = [...new Set((words || []).filter((w) => w.length > 1))].sort((a, b) => b.length - a.length);
  if (!usable.length || !source) return [{ text: source, hit: false }];
  const re = new RegExp(`(${usable.map(escapeRegex).join('|')})`, 'gi');
  return source
    .split(re)
    .map((part, i) => ({ text: part, hit: i % 2 === 1 }))
    .filter((p) => p.text);
}

export function highlightText(text, words) {
  if (!words || !words.length) return text;
  return splitHighlight(text, words).map((part) => (part.hit ? <mark>{part.text}</mark> : part.text));
}

export function formatDiscourseDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function mapContainer(setup) {
  return (
    <div
      class="MapContainer fade-in"
      ref={(el) => {
        const start = () => (el.isConnected ? setup(el) : requestAnimationFrame(start));
        requestAnimationFrame(start);
      }}
    />
  );
}

export async function resolveBracketLinks(md) {
  const parts = md.split(/(```[\s\S]*?```|`[^`\n]*`)/);

  const processed = await Promise.all(
    parts.map(async (part, i) => {
      if (i % 2) return part;

      const re = /(?<!\\)\[([^\[\]\n]+)\](?![(:])/g;
      const matches = [...part.matchAll(re)];

      const replacements = await Promise.all(
        matches.map(async (m) => {
          const text = m[1].trim();
          if (!text || /^[xX]$/.test(text)) return m[0]; 

          if (/^\d+$/.test(text)) return `<sup><a href="#cite-${text}">(${text})</a></sup>`;

          const id = await fetchFolderIDFromTitle(text);
          if (!id) return `<span class="BadLink">${text}</span>`;        
          return `[${text}](${getFolderPath(id)})`;
        })
      );

      let out = '';
      let last = 0;
      matches.forEach((m, j) => {
        out += part.slice(last, m.index) + replacements[j];
        last = m.index + m[0].length;
      });
      return out + part.slice(last);
    })
  );

  return processed.join('');
}

export async function fetchLocationMap(meta) {
  if (!MAP_TYPES.has((meta?.type || '').toLowerCase())) return null;

  const folderID = await fetchFolderIDFromTitle(meta?.title);
  if (!folderID) return null;

  const loc = (await loadPins()).find((l) => l.p === folderID);
  if (!loc) return null;

  return mapContainer((el) => createMap(el, [loc], { single: true }));
}
 
export async function fetchMapForIDs(ids) {
  const wanted = new Set(ids);
  const locs = (await loadPins()).filter((l) => wanted.has(l.p));
  if (!locs.length) return null;
 
  return mapContainer((el) => createMap(el, locs, { fit: true }));
}
 
export async function fetchMapAll() {
  const locs = await loadPins();
  if (!locs.length) return null;
 
  return mapContainer((el) => createMap(el, locs));
}
 
