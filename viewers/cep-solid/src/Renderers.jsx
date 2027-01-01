import { createResource, createSignal, createEffect, createMemo, untrack, Show, For, Switch, Match } from 'solid-js';
import { searchPath, ResultList, loadSearchData, TagList, Pager, PAGE_SIZE } from './SearchPage';
import { loadInventoryIndex,loadAnniversaries, loadUserSubmissions,loadFolderIDToTitleMap, loadTypeToIDList, loadViewsMap, loadDiscourseNews, loadDiscourseRecent, loadRecentFanVideos, loadRecentOfficialVideos, loadTaggedByIDs, loadFolderIDToTags, loadExtraStatistics, loadContributors, loadUserProfiles } from './GlobalJsonCache';
import { fetchImage, fetchCardExcerpt, fetchMeta, fetchFolderIDFromTitle, fetchThumbnailWLinkToArticle, getFolderPath, fetchContent, convertStartDate, convertEndDate, fetchOld, resolveBracketLinks, highlightText } from './GlobalFunctions';
import { marked } from 'marked';
import { loadPinned, togglePin, fetchLocationMap,formatDiscourseDate, loadKey, saveKey, fetchMapAll, getUserPath, loadContributorLookup, loadContributorsByArticle, formatUtc } from './GlobalFunctions';

const AVATAR_BASE = '/viewers/cep-solid/compiled-json/avatars';
const BACKGROUND_BASE = '/viewers/cep-solid/compiled-json/backgrounds';
const TIERS = [
  { min: 0,    max: 1,     start: '#464141', end: '#464141', rank: 'Bankruptcy' },
  { min: 2,    max: 4,     start: '#613583', end: '#613583', rank: 'Toddler Zone' },
  { min: 5,    max: 9,     start: '#3b538a', end: '#3b538a', rank: 'Crusty & Greasy' },
  { min: 10,   max: 24,    start: '#26a269', end: '#26a269', rank: 'Jumpscare Fodder' },
  { min: 25,   max: 49,    start: '#d3b31c', end: '#d3b31c', rank: 'Store Tourist' },
  { min: 50,   max: 74,    start: '#ff7800', end: '#ff7800', rank: 'Wiki Wanderer' },
  { min: 75,   max: 99,    start: '#e01b24', end: '#e01b24', rank: 'Article Wizard' },
  { min: 100,  max: 149,   start: '#ff8383', end: '#ff006d', rank: 'Historian' },
  { min: 150,  max: 299,   start: '#aaa8bc', end: '#241f31', rank: 'Guest Star' },
  { min: 300,  max: 399,   start: '#c97e3c', end: '#3c6f50', rank: 'Super Chuck' },
  { min: 400,  max: 749,   start: '#ff7800', end: '#703820', rank: 'Phase IV' },
  { min: 750,  max: 999,   start: '#e3e9e8', end: '#5b5f60', rank: 'CEC Master' },
  { min: 1000, max: 99999, start: '#d9d15a', end: '#ce6923', rank: 'The Giant Rat That Makes All of the Rules' },
];
const getTier = (count) => TIERS.find((t) => count >= t.min && count <= t.max) || TIERS[0];
const tierBackground = (t) => (t.start === t.end ? t.start : `linear-gradient(0deg, ${t.start}, ${t.end})`);

const FIELDS = [
  { key: 'animatronics', title: 'Animatronics' },
  { key: 'attractions', title: 'Attractions' },
  { key: 'fixtures', title: 'Fixtures' },
  { key: 'walkarounds', title: 'Walkarounds' }
];

const INVENTORY_FIELDS = [
  { key: 'stages', title: 'Stages' },
  { key: 'remodels', title: 'Remodels' },
  { key: 'animatronics', title: 'Animatronics' },
  { key: 'attractions', title: 'Attractions' },
  { key: 'fixtures', title: 'Fixtures' },
  { key: 'walkarounds', title: 'Walkarounds' }
];

const DETAIL_COLUMNS = [
  { key: 'st', label: 'Serial' },
  { key: 'l', label: 'Serial' },
  { key: 'desc', label: 'Notes' },
];

function UserTag(props) {
  const [user] = createResource(
    () => props.user ?? props.username,
    async (key) =>
      typeof key === 'object'
        ? key
        : (await loadContributorLookup()).get(String(key).trim().toLowerCase()) || null
  );

  return (
    <Show when={user()} fallback={<span>{props.username ?? props.user?.name}</span>}>
      {(u) => {
        const [bubble, setBubble] = createSignal(false);
        const tier = () => getTier(u().count || 0);
        const name = () => u().fn || u().name || u().fu || '?';
        const quote = () => u().bio || null;
        return (
          <div
            class="UserCard"
            style={{ background: tierBackground(tier()) }}
            title={`Rank: ${tier().rank}`}
            onMouseEnter={() => setBubble(true)}
            onMouseLeave={() => setBubble(false)}
          >
            <Show when={u().av}>
              <img
                class="UserAvatar"
                src={`${AVATAR_BASE}/${u().av}`}
                alt={name()}
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </Show>
            <a class="UserLink" href={getUserPath(u().fu || u().name)}>
              <span class="UserLabel">
                <span class="UserName">{name()}</span>
                <span class="UserCount">(+{u().count || 0})</span>
              </span>
            </a>
            <Show when={quote()}>
              <div class="UserBubble" classList={{ UserBubbleVisible: bubble() }}>{quote()}</div>
            </Show>
          </div>
        );
      }}
    </Show>
  );
}

export function renderUserTag(username) {
  return <UserTag username={username} />;
}

function UserPage(props) {
  const [tab, setTab] = createSignal('Articles');
  const [page, setPage] = createSignal(0);

  const [loaded] = createResource(async () => {
    const [lookup, profiles, data] = await Promise.all([loadContributorLookup(), loadUserProfiles(), loadSearchData()]);
    const user = lookup.get(String(props.username || '').trim().toLowerCase()) || null;
    if (!user) return { user: null };
    const key = (id) => data.sortKeys?.[id] || [0, 0];
    const articles = [...(user.articles || [])].sort((a, b) => key(b)[0] - key(a)[0] || key(b)[1] - key(a)[1]);
    return {
      user,
      data,
      profile: profiles[(user.fu || '').toLowerCase()] || null,
      lists: {
        Articles: articles,
        Reviews: articles.filter((id) => (data.idType[id] || '').toLowerCase() === 'reviews'),
      },
    };
  });

  const ids = () => loaded()?.lists?.[tab()] || [];
  const pages = () => Math.max(1, Math.ceil(ids().length / PAGE_SIZE));
  const pageIds = () => ids().slice(page() * PAGE_SIZE, (page() + 1) * PAGE_SIZE);

  const selectTab = (name) => {
    setTab(name);
    setPage(0);
  };
  const goToPage = (i) => {
    setPage(i);
    window.scrollTo({ top: 0 });
  };

  return (
    <Show when={!loaded.loading} fallback={<div>Loading…</div>}>
      <Show when={loaded()?.user} fallback={<div class="NoContent">No user found with that name.</div>}>
        {(() => {
          const { user, profile, data } = loaded();
          const tier = getTier(user.count || 0);
          const username = user.fu || user.name;
          return (
            <div class="UserProfile fade-in">
              <div
                class="UserBanner"
                style={profile?.bg ? { 'background-image': `url('${BACKGROUND_BASE}/${profile.bg}')` } : {}}
              />
              <div class="UserProfileHead">
                <Show when={user.av}>
                  <img class="UserProfileAvatar" src={`${AVATAR_BASE}/${user.av}`} alt={username} />
                </Show>
                <div>
                  <h1 class="article-title">
                    <Show when={user.url} fallback={username}>
                      <a href={user.url} target="_blank" rel="noopener noreferrer">{username}</a>
                    </Show>
                  </h1>
                  <div>
                    <span class="UserRank" style={{ background: tierBackground(tier) }}>{tier.rank}
                    {' '}(+{user.count || 0})
                    </span>
                  </div>
                  <Show when={profile?.bio}>
                    <div class="UserProfileBio">{profile.bio}</div>
                  </Show>
                  <Show when={profile?.joined}>
                    <div class="UserProfileJoined">Joined {convertStartDate(profile.joined.slice(0, 10))}</div>
                  </Show>
                </div>
              </div>
              <div class="ArticleTabs">
                <For each={Object.keys(loaded().lists)}>
                  {(name) => (
                    <button
                      type="button"
                      class="PinButton"
                      classList={{ active: tab() === name }}
                      aria-pressed={tab() === name}
                      onClick={() => selectTab(name)}
                    >
                      {name} ({loaded().lists[name].length})
                    </button>
                  )}
                </For>
              </div>
              <div class="TaggedList fade-in">
                <Show when={page() > 0}>
                  <Pager page={page()} pages={pages()} onPage={goToPage} />
                </Show>
                {renderTaggedList(tab() === 'Reviews' ? 'reviews' : 'compact', pageIds(), data)}
                <Pager page={page()} pages={pages()} onPage={goToPage} />
              </div>
            </div>
          );
        })()}
      </Show>
    </Show>
  );
}

export function renderUserPage(username) {
  return <UserPage username={username} />;
}


const EXCLUDE = new Set(['photos','videos','reviews','user','steam comment','linkedin post','twitter post','theories','meta','transcriptions']);
const TABS = {
  Articles: (t) => !EXCLUDE.has(t),
  Photos:   (t) => t === 'photos',
  Videos:   (t) => t === 'videos',
};
const NAV_GROUPS = [
  { name: "Chuck E. Cheese FEC's", tags: ["Chuck E. Cheese's","Chuck's Arcade","Chuck E. Cheese Adventure World","Chuck E. Cheese Pizza",'Discovery Zone', 'Peter Piper Pizza', "TJ Hartford's Sports Grille","Monterey's"] },
  { name: "Pizza Time Theatre FEC's", tags: ['Pizza Time Theatre',"Charlie Cheese's Pizza Playhouse", "Zapp's Bar & Grill", "Atari Family Game Center", "Chuck E. Mouse's Pizza Paradise (出奇老鼠薄餅樂園)","Pizza Show Biz"] },
  { name: "ShowBiz Pizza Place / Creative Engineering FEC's", tags: ['ShowBiz Pizza Place',"Billy Bob's Wonderland", "Volo Auto Museum","Looney Bird's","X-Site","Hannah Banana","Circus Pizza","Pistol Pete's Pizza","Chimpy's Pizza Safari","Billy Bob's Pizza Circus & Skating Center","Billy Bob's Pizza Theatre","Gulliver's","Adventure Landing","Animal House Pizza","Odyssey Fun World","Magic City","Kansas City, MO (334 E 31st St)","Billy Bob's Pizzatron","Tweetsie Railroad","Strike & Spare","Coolwalla Carnival","Rock-afire Pizza","Okefenokee Swamp Park","Circus","Fun Time Pizza","Fun Station USA","FunTime Pizza Circus","Party on! Pizza","Flamingo Land","Pleasure Island","Tuns-A-Fun Pizza","Billie Joe's Ice Cream Parlor & Restaurant","Mega Maze","KizBiz Pizza & Showplace","Stageshow Pizza","Zones","Sports Plus","Playrobics","Playkids Korea","Tokyo Summerland","Club Hotel Eliat","Funderland","Showtime Pizza","Scandia Golf & Games","Benson's Wild Animal Farm"] },
  { name: 'Other Family Entertainment Centers', tags: ["Celebration Station","Sgt. Singer's Pizza Circus","Captain Andy's Rivertowne","Captain Carnival","Paul E. Parrott","Major Magic's All Star Pizza Revue","Jungle Jim's International Market","Gigglebee's","Gadgets","Marc's Funtime Pizza Palace","Bugaboo Creek Steakhouse","Rainforest Cafe","Great Wolf Lodge","Bullwinkle's Family Food N' Fun","Oaks, PA (One American Treasure Way, 422 Business Center)"] },
  { name: 'Animatronic Manufacturers', tags: ['Fantasy Forest','Cyan Engineering','AVG Technologies','Creative Presentations', 'Animation World','Life Formations', 'Creative Engineering', 'Sally Corporation', "Jim Henson's Creature Shop", 'Walt Disney Imagineering', 'Setmakers',"AnimatedFX","Kinetix Group",'Advanced Animations', 'VP Animations', 'Hofmann Figuren', "KX International"] },
];
const MAX_RANDOM_CARDS = 15;
const LOGOS = {
    standard: 'CEPLogo.avif', dark: 'LogoDark.avif', light: 'LogoLight.avif',
    classic: 'LogoClassic.avif', funnet: 'LogoFunNet.avif', showbiz: 'LogoShowBiz.avif',
    fnaf: 'LogoFNaF.avif', italy: 'LogoPasqually.avif', winter: 'LogoWinter.avif',
    halloween: 'LogoHalloween.avif', pride: 'LogoPride.avif', anniversary: 'LogoAnniversary.avif',
  };
const EDITOR_URL = 'https://cheeseepedia.org/?v=cep-editor';
const SCOTT_AVATAR = '/viewers/cep-js/assets/Social Posts/Scott.jpg';

function ArticleItem(props) {
  const [meta] = createResource(() => fetchMeta(props.id));
  return <Show when={meta()}>{renderStandardArticle(meta())}</Show>;
}

function renderTaggedList(type, ids, data) {
  switch (type.toLowerCase()) {
    case 'photos':
      return (
        <div class="ResultCards">
          <For each={ids}>
            {(id) => <RenderedId id={id} render={renderCard} />}
          </For>
        </div>
      );
    case 'compact':
      return (
        <div class="ResultCompact">
          <For each={ids}>
            {(id) => <RenderedId id={id} render={renderCompact} />}
          </For>
        </div>
      );
    case 'transcriptions':
    case 'reviews':
    case 'steam comment':
    case 'linkedin post':
    case 'twitter post':
      return (
        <div>
          <For each={ids}>
            {(id) => <RenderedId id={id} render={renderCard} />}
          </For>
        </div>
      );
    default:
      return (
        <For each={ids}>
          {(id) => <ResultList entry={{ id, found: null }} data={data} words={[]} tags={[]} />}
        </For>
      );
  }
}
const FAVICON_BASE = '/viewers/cep-solid/compiled-json/favicons';
const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
const submissionStatus = (s) => (s.accepted === true ? 'Accepted' : s.accepted === false ? 'Rejected' : 'Pending');
const stripProto = (s) => s.replace(/^https?:\/\/(www\.)?/, '');
const faviconName = (d) => stripProto(d).replace(/[^\w\-.]/g, '_') + '.png';
const isUrl = (s) => /^https?:\/\//i.test(s);
const getDomain = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
};
const getOrigin = (url) => {
  try { return stripProto(new URL(url).origin); } catch { return null; }
};

function Citation(props) {
  const n = () => props.index + 1;
  const url = () => isUrl(props.cite);
  const domain = () => (url() ? getDomain(props.cite) : null);

  return (
    <div class="CitationItem" id={`cite-${n()}`}>
      <div class="CitationIcon">
        <Show when={domain()}>
          <img
            alt={domain()}
            src={`${FAVICON_BASE}/${faviconName(domain())}`}
            onError={(e) => (e.currentTarget.style.display = 'none')}
          />
        </Show>
      </div>
      <div class="CitationText">
        <Show
          when={url()}
          fallback={<span class="CitationTitle">{n()}. {props.cite}</span>}
        >
          <a class="CitationTitle" href={props.cite} target="_blank" rel="noopener">
            {n()}. {getOrigin(props.cite) || domain() || props.cite}
          </a>
          <a class="CitationUrl" href={props.cite} target="_blank" rel="noopener">
            {stripProto(props.cite)}
          </a>
        </Show>
      </div>
    </div>
  );
}

function FileChangeTags(props) {
  return (
    <Show when={props.files?.length}>
      <div class="ResultTags">
        <For each={props.files}>
          {(f) => (
            <span class={`ResultTag ChangeTag ${f.status}`}>
              {f.name}
              <Show when={f.add || f.del}>
                {' ('}
                <Show when={f.add}>
                  <span class="ChangeAdd">+{f.add}</span>
                </Show>
                <Show when={f.add && f.del}>{' '}</Show>
                <Show when={f.del}>
                  <span class="ChangeDel">-{f.del}</span>
                </Show>
                {')'}
              </Show>
            </span>
          )}
        </For>
      </div>
    </Show>
  );
}

function Citations(props) {
  return (
    <Show when={props.citations?.length}>
      <div class="Citations">
        <h2>Citations</h2>
        <For each={props.citations}>
          {(cite, i) => <Citation cite={cite} index={i()} />}
        </For>
      </div>
    </Show>
  );
}
function ArticleTags(props) {
  const [idTags] = createResource(loadFolderIDToTags);

  return (
    <Show when={idTags()?.[props.folderID]?.length}>
      <h2>Tags</h2>
      <TagList tags={idTags()[props.folderID]} />
    </Show>
  );
}

async function lastModified(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok || res.headers.get('content-length') === '0') return null;
    const lm = res.headers.get('last-modified');
    return lm ? formatUtc(new Date(lm).toISOString()) : null;
  } catch {
    return null;
  }
}
async function fetchLastUpdated(id) {
  return (await lastModified(`/content/${id}/content.md`)) ?? (await lastModified(`/content/${id}/meta.json`));
}

function ArticleMetaLine(props) {
  const [data] = createResource(async () => {
    const id = props.meta.folderID ?? await fetchFolderIDFromTitle((props.meta.title || '').trim());
    const [viewsMap, updated] = await Promise.all([loadViewsMap(), fetchLastUpdated(id)]);
    return { views: viewsMap[id] || 0, updated };
  });

  const type = () => props.meta.type || 'Other';

  return (
    <div class="ArticleMetaLine">
      <a href={`/?v=cep-solid&page=search&tags=${encodeURIComponent(type())}`}>{type()}</a>
      <Show when={data()?.updated}>
        <span>·</span>
        <span>Last updated {timeAgo(data().updated)}</span>
      </Show>
      <span>·</span>
      <span>👁{(data()?.views ?? 0).toLocaleString()}</span>
    </div>
  );
}



function ArticleContributors(props) {
  const [list] = createResource(async () => (await loadContributorsByArticle()).get(props.folderID) || []);

  return (
    <Show when={list()?.length}>
      <h2>Contributors</h2>
      <div class="UserCards">
        <For each={list()}>{(c) => <UserTag user={c} />}</For>
      </div>
    </Show>
  );
}

function PinToggle(props) {
  const [pinned, setPinned] = createSignal(loadPinned().includes(props.folderID));

  return (
    <button
      type="button"
      class="PinButton"
      title={pinned() ? 'Unpin page' : 'Pin page'}
      aria-pressed={pinned()}
      style={{ background: pinned() ? 'var(--primary)' : 'var(--background)' }}
      onClick={() => setPinned(togglePin(props.folderID))}
    >
      📌
    </button>
  );
}

function EditPageButton(props) {
  return (
    <div class="ArticleTabs">
      <a class="PinButton" href={`${EDITOR_URL}&=${props.folderID}`}>Edit Page</a>
      <PinToggle folderID={props.folderID} />
    </div>
  );
}

export function getOwnInventory(meta) {
  if ((meta?.type || '').toLowerCase() !== 'locations') return [];
  return FIELDS
    .map((f) => ({
      ...f,
      rows: (Array.isArray(meta[f.key]) ? meta[f.key] : []).filter((r) => r && typeof r === 'object'),
    }))
    .filter((g) => g.rows.length);
}

export function groupInventoryEntries(entries) {
  return INVENTORY_FIELDS
    .map((f) => ({ ...f, rows: (entries || []).filter((e) => e.field === f.key) }))
    .filter((g) => g.rows.length);
}

function TitleLink(props) {
  const [id] = createResource(() => (props.title || '').trim() || null, fetchFolderIDFromTitle);
  return (
    <Show when={id()} fallback={props.title || ''}>
      <a href={getFolderPath(id())}>{props.title}</a>
    </Show>
  );
}

function InventoryTable(props) {
  const columns = () => DETAIL_COLUMNS.filter((c) => props.rows.some((r) => r[c.key]));
  const showEnd = () => props.showEnd !== false;

  return (
    <div class="InventoryTableWrap">
      <table class="InventoryTable">
        <thead>
          <tr>
            <th>{props.nameLabel}</th>
            <th>Start</th>
            <Show when={showEnd()}>
              <th>End</th>
            </Show>
            <For each={columns()}>{(c) => <th>{c.label}</th>}</For>
          </tr>
        </thead>
        <tbody>
          <For each={props.rows}>
            {(row) => (
              <tr>
                <td>{props.renderName(row)}</td>
                <td class="InventoryDate">{convertStartDate(row.s)}</td>
                <Show when={showEnd()}>
                  <td class="InventoryDate">{convertEndDate(row.e)}</td>
                </Show>
                <For each={columns()}>{(c) => <td>{row[c.key] ?? ''}</td>}</For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}

export function InventoryTab(props) {
  return (
    <div class="InventoryTab fade-in">
      <For each={props.own}>
        {(g) => (
          <>
            <h2>{g.title}</h2>
            <InventoryTable
              rows={g.rows}
              nameLabel="Name"
              showEnd={g.end}
              renderName={(r) => <TitleLink title={r.n} />}
            />
          </>
        )}
      </For>
      <Show when={props.usedIn.length}>
        <h2>Locations</h2>
        <For each={props.usedIn}>
          {(g) => (
            <>
              <Show when={props.usedIn.length > 1}>
                <h3>{g.title}</h3>
              </Show>
              <InventoryTable
                rows={g.rows}
                nameLabel="Location"
                showEnd={g.end}
                renderName={(r) => <a href={getFolderPath(r.p)}>{r.title}</a>}
              />
            </>
          )}
        </For>
      </Show>
    </div>
  );
}

function ArticleTabs(props) {
  const folderID = () => props.meta.folderID;
  const [active, setActive] = createSignal('Article');
  const [page, setPage] = createSignal(0);

  const selectTab = (name) => {
    setActive(name);
    setPage(0);
  };

  const pages = () => Math.max(1, Math.ceil((groups().get(active())?.length || 0) / PAGE_SIZE));
  const pageIds = () => (groups().get(active()) || []).slice(page() * PAGE_SIZE, (page() + 1) * PAGE_SIZE);

  const goToPage = (i) => {
    setPage(i);
    window.scrollTo({ top: 0 });
  };
  const [loaded] = createResource(() => Promise.all([loadTaggedByIDs(), loadSearchData()]));
const [inventory] = createResource(() => loadInventoryIndex().catch(() => ({})));
const usedIn = createMemo(() => groupInventoryEntries((inventory() || {})[(props.meta.title || '').trim()]));  const ownInventory = getOwnInventory(props.meta);
  const hasInventory = () => ownInventory.length > 0 || usedIn().length > 0;

  const groups = createMemo(() => {
  const result = new Map();
  if (!loaded()) return result;
  const [tagged, data] = loaded();
  for (const id of tagged[folderID()] || []) {
    const type = data.idType[id] || 'other';
    if (!result.has(type)) result.set(type, []);
    result.get(type).push(id);
  }
  const start = (id) => data.sortKeys?.[id]?.[0] || 0;
  for (const list of result.values()) {
    list.sort((a, b) => {
      const x = start(a);
      const y = start(b);
      if (x === y) return 0;
      if (!x) return 1;
      if (!y) return -1;
      return x - y;
    });
  }
  return result;
});

  const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

  const editLinks = () => [
    { name: 'Edit Page', href: `${EDITOR_URL}&=${folderID()}` },
    { name: 'Add Review', href: `${EDITOR_URL}&type=Review&tag=${folderID()}` },
    { name: 'Add Images', href: `${EDITOR_URL}&type=Photos&tag=${folderID()}` },
    { name: 'Add Video', href: `${EDITOR_URL}&type=Videos&tag=${folderID()}` },
  ];

  return (
  <>
    <div class="ArticleTabs">
      <select
        class="PinButton"
        value=""
        onChange={(e) => {
          const href = e.target.value;
          e.target.value = '';
          if (href) location.href = href;
        }}
      >
        <option value="" disabled hidden selected>Edit</option>
        <For each={editLinks()}>
          {(link) => <option value={link.href}>{link.name}</option>}
        </For>
      </select>
      <PinToggle folderID={folderID()} />
      <Show when={groups().size || hasInventory()}>
        <button
          type="button"
          class="PinButton"
          classList={{ active: active() === 'Article' }}
          aria-pressed={active() === 'Article'}
          onClick={() => selectTab('Article')}
        >
          Article
        </button>
        <Show when={hasInventory()}>
          <button
            type="button"
            class="PinButton"
            classList={{ active: active() === 'Inventory' }}
            aria-pressed={active() === 'Inventory'}
            onClick={() => selectTab('Inventory')}
          >
            Inventory
          </button>
        </Show>
        <For each={[...groups()]}>
          {([type, ids]) => (
            <button
              type="button"
              class="PinButton"
              classList={{ active: active() === type }}
              aria-pressed={active() === type}
              onClick={() => selectTab(type)}
            >
              {titleCase(type)} ({ids.length})
            </button>
          )}
        </For>
      </Show>
    </div>
    <div style={{ display: active() === 'Article' ? '' : 'none' }}>
      {props.children}
    </div>
    <Show when={active() === 'Inventory'}>
      <InventoryTab own={ownInventory} usedIn={usedIn()} />
    </Show>
    <Show when={active() !== 'Article' && loaded() && groups().get(active())}>
      <div class="TaggedList fade-in">
        <Show when={page() > 0}>
          <Pager page={page()} pages={pages()} onPage={goToPage} />
        </Show>
        {renderTaggedList(active(), pageIds(), loaded()[1])}
        <Pager page={page()} pages={pages()} onPage={goToPage} />
      </div>
    </Show>
  </>
);
}

export function renderArticle(meta){

  if (meta.type === 'home') 
    return renderHome();
  if (meta.type === 'notfound') 
    return renderNotFound(meta.folderID);

  switch (meta.type) {
    case "Animatronics":
    case "Animatronic Shows":
    case "Animatronic Parts":
    case "Animatronic Preservation":
    case "Stage Variations":
    case "Walkarounds":
    case "Characters":
    case "Locations":
    case "Cancelled Locations":
    case "Showtapes":
    case "Showtape Formats":
    case "ShowBiz Pizza Programs":
    case "Family Vision":
    case "Live Shows":
    case "Puppets":
    case "Commercials":
    case "News Footage":
    case "Company Media":
    case "Movies":
    case "Transcriptions":
    case "Video Games":
    case "Menu Items":
    case "Tickets":
    case "Tokens":
    case "Documents":
    case "Events":
    case "Remodels and Initiatives":
    case "Retrofits":
    case "History":
    case "Arcades and Attractions":
    case "Companies/Brands":
    case "Animatronic Control Systems":
    case "Other Systems":
    case "Programming Systems":
    case "Simulators":
    case "Social Media and Websites":
    case "Ad Vehicles":
    case "In-Store Merchandise":
    case "Products":
    case "Employee Wear":
    case "Meta":
    case "Store Fixtures":
    case "Reviews":
    case "Steam Comment":
      return renderStandardArticle(meta);
    case "LinkedIn Post":
      return renderLinkedInPostArticle(meta);
    case "Twitter Post":
      return renderTwitterPostArticle(meta);
    case "Videos":
      return renderVideoArticle(meta);
    case "Photos":
      return renderPhotoArticle(meta);
    default:
      return renderStandardArticle(meta);
    }
}


const THEME_KEY = 'cep-theme';
const CUSTOM_KEY = 'cep-theme-custom';
const WIDE_KEY = 'cep-wide';
const HOLIDAY_KEY = 'cep-holiday';
const LOGO_BASE = '/viewers/cep-js/assets/Logos/';
const THEMES = [
  'standard', 'dark', 'light', 'classic', 'funnet', 'showbiz',
  'fnaf', 'italy', 'winter', 'halloween', 'pride', 'anniversary',
];
const CSS_VARS = [
  { key: '--background', label: 'Background' },
  { key: '--text', label: 'Text' },
  { key: '--primary', label: 'Primary' },
  { key: '--secondary', label: 'Secondary' },
  { key: '--good-link', label: 'Good Link' },
  { key: '--bad-link', label: 'Bad Link' },
  { key: '--distant', label: 'Distant' },
  { key: '--edit-background', label: 'Editor Background' },
  { key: '--dark', label: 'Dark' },
];
const FONT_VARS = [
  { key: '--font-body', label: 'Body Font' },
  { key: '--font-display', label: 'Display Font' },
];
const FONTS = [
  'Aleo', 'RockoFLF', 'Stalker', 'Sylvar', 'Octobre', 'Unutterable',
  'sans-serif', 'serif', 'monospace', 'RBYGSC',
];
const LOGO_FILES = [
  'CEPLogo.avif', 'LogoDark.avif', 'LogoLight.avif', 'LogoClassic.avif',
  'LogoFunNet.avif', 'LogoFunNetLow.avif', 'LogoShowBiz.avif', 'LogoFNaF.avif',
  'LogoPasqually.avif', 'LogoWinter.avif', 'LogoHalloween.avif', 'LogoPride.avif',
  'LogoAnniversary.avif',
];
const CUSTOM_DEFAULTS = {
  '--background': '#233355',
  '--edit-background': '#234555',
  '--text': '#dbd1b1',
  '--primary': '#e0961f',
  '--secondary': '#D44A02',
  '--good-link': '#39A481',
  '--bad-link': '#D44A02',
  '--distant': '#993b08',
  '--dark': '#2c2422',
  '--font-body': 'Aleo',
  '--font-display': 'RockoFLF',
  '--logo': 'CEPLogo.avif',
};

const toHex = (color) => {
  const c = (color || '').replace(/['"]/g, '').trim();
  if (/^#[0-9a-f]{6}$/i.test(c)) return c;
  if (/^#[0-9a-f]{8}$/i.test(c)) return c.slice(0, 7);
  return '#000000';
};

const setLogo = (file) => {
  const img = document.querySelector('.Logo img');
  if (img) img.src = LOGO_BASE + file;
};

export function applyTheme(theme, custom = null) {
  const root = document.documentElement;
  [...CSS_VARS, ...FONT_VARS].forEach(({ key }) => root.style.removeProperty(key));
  if (theme === 'custom' && custom) {
    root.removeAttribute('data-theme');
    Object.entries(custom).forEach(([k, v]) => root.style.setProperty(k, v));
  } else if (theme === 'standard') {
    root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

export function applyWide(wide) {
  document.documentElement.toggleAttribute('data-wide', !!wide);
}

export function getHolidayTheme(now = new Date()) {
  const m = now.getMonth() + 1;
  const d = now.getDate();
  if (m === 12 || m === 1) return 'winter';
  if (m === 10 && d >= 25) return 'halloween';
  if (m === 6) return 'pride';
  if (m === 5 && d === 17) return 'anniversary';
  if (m === 8 && d === 8) return 'fnaf';
  if (m === 3 && d === 2) return 'showbiz';
  if (m === 7 && d === 14) return 'classic';
  return null;
}

export function getActiveTheme() {
  const holiday = loadKey(HOLIDAY_KEY, '1') === '1' ? getHolidayTheme() : null;
  return holiday || loadKey(THEME_KEY, 'standard');
}

export function loadSavedTheme() {
  applyTheme(getActiveTheme(), loadKey(CUSTOM_KEY, null));
  applyWide(loadKey(WIDE_KEY, '0') === '1');
}

export function renderSettingsPage() {
  const [theme, setTheme] = createSignal(loadKey(THEME_KEY, 'standard'));
  const [wide, setWide] = createSignal(loadKey(WIDE_KEY, '0') === '1');
  const [holiday, setHoliday] = createSignal(loadKey(HOLIDAY_KEY, '1') === '1');

  const saved = loadKey(CUSTOM_KEY, null) || {};
  const [custom, setCustom] = createSignal(
    Object.fromEntries(
      Object.entries(CUSTOM_DEFAULTS).map(([k, v]) => {
        const val = saved[k] || v;
        return [k, k.startsWith('--font') || k === '--logo' ? val : toHex(val)];
      })
    )
  );

  const refresh = () => {
    const active = getActiveTheme();
    applyTheme(active, custom());
    setLogo(active === 'custom' ? custom()['--logo'] : LOGOS[active] || LOGOS.standard);
  };

  const changeTheme = (val) => {
    setTheme(val);
    saveKey(THEME_KEY, val);
    refresh();
  };

  const changeHoliday = (val) => {
    setHoliday(val);
    saveKey(HOLIDAY_KEY, val ? '1' : '0');
    refresh();
  };

  const changeCustom = (key, value) => {
    setCustom((prev) => ({ ...prev, [key]: value }));
    saveKey(CUSTOM_KEY, custom());
    if (getActiveTheme() === 'custom') refresh();
  };

  const changeWide = (val) => {
    setWide(val);
    saveKey(WIDE_KEY, val ? '1' : '0');
    applyWide(val);
  };

  const titleCase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  return (
    <>
      <h1 class="article-title">Settings</h1>
      <div class="SettingsPage fade-in">
        <div class="SettingsSection">
          <h2 class="SettingsSectionTitle">Theme</h2>
          <div class="SettingsRow">
            <label class="SettingsLabel">Holiday Theming</label>
            <input
              type="checkbox"
              class="SettingsToggle"
              checked={holiday()}
              onChange={(e) => changeHoliday(e.target.checked)}
            />
          </div>
          <Show when={holiday() && getHolidayTheme()}>
            <div class="SettingsNote">
              Holiday theme active: {titleCase(getHolidayTheme())}. Your selected theme returns when the holiday period ends.
            </div>
          </Show>
          <div class="SettingsRow">
            <label class="SettingsLabel">Theme</label>
            <select class="SettingsSelect" onChange={(e) => changeTheme(e.target.value)}>
              <For each={[...THEMES, 'custom']}>
                {(t) => <option value={t} selected={t === theme()}>{titleCase(t)}</option>}
              </For>
            </select>
          </div>
          <Show when={theme() === 'custom'}>
            <div class="SettingsCustomPanel">
              <div class="SettingsColorGrid">
                <For each={CSS_VARS}>
                  {({ key, label }) => (
                    <div class="SettingsColorCell">
                      <label class="SettingsColorLabel">{label}</label>
                      <input
                        type="color"
                        class="SettingsColorPicker"
                        value={custom()[key]}
                        onInput={(e) => changeCustom(key, e.target.value)}
                      />
                    </div>
                  )}
                </For>
              </div>
              <div class="SettingsFontRow">
                <For each={FONT_VARS}>
                  {({ key, label }) => (
                    <div class="SettingsFontCell">
                      <label class="SettingsLabel">{label}</label>
                      <select class="SettingsSelect" onChange={(e) => changeCustom(key, e.target.value)}>
                        <For each={FONTS}>
                          {(f) => <option value={f} selected={f === custom()[key]}>{f}</option>}
                        </For>
                      </select>
                    </div>
                  )}
                </For>
              </div>
              <div class="SettingsRow">
                <label class="SettingsLabel">Logo</label>
                <select class="SettingsSelect" onChange={(e) => changeCustom('--logo', e.target.value)}>
                  <For each={LOGO_FILES}>
                    {(f) => (
                      <option value={f} selected={f === custom()['--logo']}>
                        {f.replace('.avif', '').replace('Logo', '')}
                      </option>
                    )}
                  </For>
                </select>
              </div>
            </div>
          </Show>
        </div>
        <div class="SettingsSection">
          <h2 class="SettingsSectionTitle">Layout</h2>
          <div class="SettingsRow">
            <label class="SettingsLabel">Wide Pages</label>
            <input
              type="checkbox"
              class="SettingsToggle"
              checked={wide()}
              onChange={(e) => changeWide(e.target.checked)}
            />
          </div>
        </div>
      </div>
    </>
  );
}

export function renderStatsPage() {
  const load = async (name) => {
    const res = await fetch(`/viewers/cep-js/compiled-json/${name}.json`);
    return res.ok ? res.json() : [];
  };

  const [data] = createResource(async () => {
    const [links, downloads, contributors, views] = await Promise.all([
      load('citation_links'),
      load('download_links'),
      loadContributors(),
      loadViewsMap(),
    ]);

    const homeMonths = Object.entries(views)
      .map(([key, count]) => {
        const m = key.match(/^_home_(\d{2})_(\d{2})$/);
        return m && { year: 2000 + Number(m[2]), month: Number(m[1]), count };
      })
      .filter(Boolean)
      .sort((a, b) => b.year - a.year || b.month - a.month);

    return {
      links,
      downloads: await Promise.all(
        downloads.map(async (dl) => ({
          ...dl,
          pageID: dl.pageTitle ? await fetchFolderIDFromTitle(dl.pageTitle) : null,
        }))
      ),
      contributors: contributors.filter((c) => c.articles?.length).sort((a, b) => (b.count || 0) - (a.count || 0)),
      homeMonths,
      homeTotal: homeMonths.reduce((sum, h) => sum + h.count, 0),
      searchTotal: views._search || 0,
    };
  });

  const monthLabel = (h) =>
    new Date(h.year, h.month - 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const [stats] = createResource(loadExtraStatistics);

  return (
    <>
      <h1 class="article-title">Nerd Stuff</h1>
      <div class="StatsPage">
        <Show when={data()} fallback={<div>Loading stats…</div>}>
          <Tabs
            tabs={[
              {
                name: 'Site Details',
                content: () => (
                  <>
                    <br/>
                    Additional info of the site idk where else to put.
                    <div class="SiteDetails">
                      <div><strong>Total Homepage Views:</strong> {data().homeTotal.toLocaleString()}</div>
                      <div><strong>Total Searches:</strong> {data().searchTotal.toLocaleString()}</div>
                      <h3>Homepage Views by Month</h3>
                      <ul>
                        <For each={data().homeMonths}>
                          {(h) => <li>{monthLabel(h)}: {h.count.toLocaleString()}</li>}
                        </For>
                      </ul>
                    </div>
                  </>
                ),
              },
              {
                name: `Citations (${data().links.length.toLocaleString()})`,
                content: () => (
                  <>
                    Every single citation on the site! We reccomend scraping this information and crawling all the sites for archival, you'll never know when this stuff will become lost!
                    <div class="Citations">
                      <For each={data().links}>
                        {(link, i) => <Citation cite={typeof link === 'string' ? link : link.url} index={i()} />}
                      </For>
                    </div>
                  </>
                ),
              },
              {
                name: `Downloads (${data().downloads.length.toLocaleString()})`,
                content: () => (
                  <>
                    All downloads found across the site's articles.
                    <table class="DownloadsTable">
                      <thead>
                        <tr>
                          <th>Article</th>
                          <th>Download</th>
                        </tr>
                      </thead>
                      <tbody>
                        <For each={data().downloads}>
                          {(dl) => (
                            <tr>
                              <Show when={dl.pageID} fallback={dl.pageTitle}>
                                <a href={getFolderPath(dl.pageID)}>{dl.pageTitle}</a>
                              </Show>
                              <td>
                                <a href={dl.url} target="_blank" rel="noopener noreferrer">{dl.label || dl.url}</a>
                              </td>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </>
                ),
              },
              {
                name: `Contributors (${data().contributors.length.toLocaleString()})`,
                content: () => (
                  <>
                    Every single contributor on the site!
                    <div class="UserCards">
                      <For each={data().contributors}>
                        {(c) => renderUserTag(c.name)}
                      </For>
                    </div>
                    </>
                ),
              },
            ]}
          />
        </Show>
      </div>
    </>
  );
}

export function renderManualCard({ link, thumbnailSrc, title, dateText, views, excerpt = title }) {
  return (
    <div class={`Card fade-in`}>
      <div class={`CardImage`}>
        {thumbnailSrc ? (
          <a href={link}>
            <img src={thumbnailSrc} alt={title} loading="lazy" />
          </a>
        ) : (
          <a class="CardImageExcerpt" href={link}>{excerpt}</a>
        )}
      </div>
      <div class={`CardTextArea`}>
        <div class={`CardLink`}>
          <span>
            <a href={link}>{title}</a>
          </span>
        </div>
        <div class={`CardText`}>
          <strong>{dateText}</strong> 👁{views}
        </div>
      </div>
    </div>
  );
}

export function RenderedId(props) {
  const [out] = createResource(async () => props.render(await fetchMeta(props.id), props.words || []));
  return <Show when={out()}>{out()}</Show>;
}

export async function renderReviewCard(meta) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);
  const [md, old, viewsMap] = await Promise.all([
    fetchContent(link).catch(() => ''),
    fetchOld(link).catch(() => ''),
    loadViewsMap(),
  ]);
  const body = await resolveBracketLinks(md || old);
  const emoji = meta.recommend === true ? '👍' : meta.recommend === false ? '👎' : '';
  const info = [
    convertStartDate(meta.startDate),
    meta.contributors?.join(', '),
    `👁 ${viewsMap[link] || 0}`,
  ].filter(Boolean).join(' · ');

  return (
    <div class="ReviewCard fade-in">
      <div class="ReviewTitle">
        <Show when={emoji}>
          <span class="ReviewEmoji">{emoji}</span>
        </Show>
        <a href={getFolderPath(link)}>{meta.title}</a>
      </div>
      <div class="ReviewMeta">{info}</div>
      <div class="ReviewBody" innerHTML={marked.parse(body)} />
    </div>
  );
}

function SteamCommentContent(props) {
  const m = () => props.meta;
  const hasPost = () => m().postTitle || m().postAuthor || m().postSubject || m().postTime || m().deleted === true;
  const hasComment = () => m().commentQuote || m().commentSubject || m().commentTime || m().commentQuoteAuthor;

  return (
    <>
      <Show when={hasPost()}>
        <div class="SteamPostBox">
          <div class="SteamAvatar"></div>
          <div class="SteamPostContent">
            <div class="PostHeaderMeta">
              <span class="PostAuthor">{m().postAuthor || 'Unknown User'}</span>
              <Show when={m().postTime}>
                <span class="PostTime">{m().postTime}</span>
              </Show>
              <Show when={m().deleted === true}>
                <span class="PostDeleted">[Deleted]</span>
              </Show>
            </div>
            <Show when={m().postTitle}>
              <h3 class="PostTitle">{m().postTitle}</h3>
            </Show>
            <Show when={m().postSubject}>
              <div class="PostSubject">{m().postSubject}</div>
            </Show>
          </div>
        </div>
      </Show>
      <Show when={hasComment()}>
        <div class="SteamPostBox">
          <div class="SteamAvatar" style={{ 'background-image': `url('${SCOTT_AVATAR}')` }}></div>
          <div class="SteamPostContent">
            <div class="CommentHeaderMeta">
              <span class="PostAuthor">
                <span style={{ color: '#aedd08' }}>Scott</span> <span style={{ color: '#e9d528' }}>[developer]</span>
              </span>
              <Show when={m().commentTime}>
                <span class="CommentTime">{m().commentTime}</span>
              </Show>
            </div>
            <Show when={m().commentQuote}>
              <blockquote class="CommentQuote">{m().commentQuote}</blockquote>
            </Show>
            <Show when={m().commentSubject}>
              <div class="CommentSubject">{m().commentSubject}</div>
            </Show>
          </div>
        </div>
      </Show>
    </>
  );
}

export async function renderSteamCommentCard(meta, words = []) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);

  return (
    <div class="SteamCommentBody fade-in">
      <div class="SteamCommentHeader">
        <a href={getFolderPath(link)}>{highlightText(meta.title || link, words)}</a>
      </div>
      <div class="SteamCommentPreview">
        <SteamCommentContent meta={meta} />
      </div>
    </div>
  );
}

const LINKEDIN_AVATAR_BASE = '/viewers/cep-js/assets/Social Posts';
const LINKEDIN_ACCOUNTS = {
  'Chuck E. Cheese LinkedIn Account': { name: 'Chuck E. Cheese', avatar: `${LINKEDIN_AVATAR_BASE}/LinkedInChuckECheese.jpg` },
  'Chuck E. Cheese Chile LinkedIn Account': { name: 'Chuck E. Cheese Chile', avatar: `${LINKEDIN_AVATAR_BASE}/LinkedInChuckECheeseChile.jpg` },
};
const LINKEDIN_TOKEN_RE = /(https?:\/\/[^\s]+|#[\p{L}\p{N}_]+)/gu;
const LINKEDIN_TRAIL_RE = /^(.*?)([.,;:!?)\]]*)$/s;

const linkedInAccount = (meta) => {
  const tags = (meta.tags || []).map((t) => String(t).split('|')[0].trim());
  const tag = tags.find((t) => LINKEDIN_ACCOUNTS[t]) || tags[0] || '';
  return LINKEDIN_ACCOUNTS[tag] || { name: tag.replace(/\s*LinkedIn Account$/i, '') || 'LinkedIn', avatar: null };
};

const linkedInQuoteStart = (md) => {
  const m = /(^|\n\n)>/.exec(md);
  return m ? md.slice(0, m.index).trim() : md.trim();
};

async function linkedInPhotos(titles) {
  const found = await Promise.all((titles || []).map(async (title) => {
    try {
      const id = await fetchFolderIDFromTitle(title);
      return id ? { id, title } : null;
    } catch {
      return null;
    }
  }));
  return found.filter(Boolean);
}

function LinkedInText(props) {
  const parts = () => String(props.text || '').split(LINKEDIN_TOKEN_RE);
  return (
    <div class="LIText">
      <For each={parts()}>
        {(part) => {
          if (/^https?:\/\//.test(part)) {
            const [, url, trail] = LINKEDIN_TRAIL_RE.exec(part);
            return (
              <>
                <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{trail}
              </>
            );
          }
          if (/^#/.test(part)) return <span class="LIHashtag">{part}</span>;
          return <>{highlightText(part, props.words || [])}</>;
        }}
      </For>
    </div>
  );
}

function LinkedInPhotos(props) {
  const photos = () => props.photos || [];
  return (
    <Show when={photos().length}>
      <div class={`LIPhotos LIPhotos${Math.min(photos().length, 4)}`}>
        <For each={photos().slice(0, 4)}>
          {(p, i) => (
            <a class="LIPhoto" href={getFolderPath(p.id)}>
              <img alt={p.title} loading="lazy" src={`/content/${p.id}/photo.avif`} />
              <Show when={photos().length > 4 && i() === 3}>
                <span class="LIPhotoMore">+{photos().length - 4}</span>
              </Show>
            </a>
          )}
        </For>
      </div>
    </Show>
  );
}

function LinkedInExtras(props) {
  const links = () => (props.links || []).filter(isUrl);
  return (
    <>
      <Show when={links().length}>
        <div class="LILinks">
          <For each={links()}>
            {(u) => (
              <a class="LILink" href={u} target="_blank" rel="noopener noreferrer">
                <span class="LILinkDomain">{getDomain(u) || u}</span>
                <span class="LILinkUrl">{u}</span>
              </a>
            )}
          </For>
        </div>
      </Show>
      <Show when={props.hasVideo}>
        <div class="LINotice">
          <span>▶ This post includes a video.</span>
          <Show when={isUrl(props.videoUrl || '')}>
            {' '}<a href={props.videoUrl} target="_blank" rel="noopener noreferrer">Watch on LinkedIn</a>
          </Show>
        </div>
      </Show>
      <Show when={props.hasDocument}>
        <div class="LINotice">📄 This post includes a document.</div>
      </Show>
      <Show when={props.hasPoll}>
        <div class="LINotice">📊 This post includes a poll.</div>
      </Show>
    </>
  );
}

function LinkedInPostContent(props) {
  const m = () => props.meta;
  const account = () => linkedInAccount(m());
  const hasQuote = () => m().postReshareAuthor !== undefined || !!m().postReshareText;
  const source = () => (m().citations || []).find((c) => /^https?:\/\/(www\.)?linkedin\.com\//i.test(c));

  const [data] = createResource(async () => {
    const id = props.link ?? m().folderID ?? await fetchFolderIDFromTitle(m().title);
    const md = await fetchContent(id).catch(() => '');
    const [photos, quotedPhotos] = await Promise.all([
      linkedInPhotos(m().postImages),
      linkedInPhotos(m().postReshareImages),
    ]);
    return {
      text: hasQuote() ? linkedInQuoteStart(md || '') : (md || '').trim(),
      photos,
      quotedPhotos,
    };
  });

  return (
    <>
      <div class="LIHeader">
        <div
          class="LIAvatar"
          style={account().avatar ? { 'background-image': `url('${account().avatar}')` } : {}}
        >
          <Show when={!account().avatar}>{account().name.charAt(0)}</Show>
        </div>
        <div class="LIHeaderText">
          <div class="LIName">{account().name}</div>
          <div class="LIMeta">
            <Show when={props.link} fallback={<span>{convertStartDate(m().startDate)}</span>}>
              <a href={getFolderPath(props.link)}>{convertStartDate(m().startDate)}</a>
            </Show>
            <svg class="LIGlobe" viewBox="0 0 16 16" width="14" height="14" aria-label="Public" fill="none" stroke="currentColor" stroke-width="1.2">
              <circle cx="8" cy="8" r="6.5" />
              <ellipse cx="8" cy="8" rx="2.8" ry="6.5" />
              <line x1="1.5" y1="8" x2="14.5" y2="8" />
            </svg>
          </div>
        </div>
      </div>

      <Show when={!data.loading} fallback={<div class="LILoading">Loading…</div>}>
        <Show when={data()?.text}>
          <LinkedInText text={data().text} words={props.words} />
        </Show>
        <LinkedInPhotos photos={data()?.photos} />
        <LinkedInExtras
          links={m().postLinks}
          hasVideo={m().postHasVideo}
          videoUrl={m().postVideoUrl}
          hasDocument={m().postHasDocument}
          hasPoll={m().postHasPoll}
        />

        <Show when={hasQuote()}>
          <div class="LIQuote">
            <div class="LIQuoteHead">
              <Show
                when={m().postReshareAuthor}
                fallback={<span class="LIQuoteAuthor">Quoted post</span>}
              >
                <Show
                  when={isUrl(m().postReshareAuthorUrl || '')}
                  fallback={<span class="LIQuoteAuthor">{m().postReshareAuthor}</span>}
                >
                  <a class="LIQuoteAuthor" href={m().postReshareAuthorUrl} target="_blank" rel="noopener noreferrer">
                    {m().postReshareAuthor}
                  </a>
                </Show>
              </Show>
            </div>
            <Show when={m().postReshareText}>
              <LinkedInText text={m().postReshareText} words={props.words} />
            </Show>
            <LinkedInPhotos photos={data()?.quotedPhotos} />
            <LinkedInExtras
              links={m().postReshareLinks}
              hasVideo={m().postReshareHasVideo}
              hasDocument={m().postReshareHasDocument}
              hasPoll={m().postReshareHasPoll}
            />
            <Show when={isUrl(m().postReshareUrl || '')}>
              <div class="LIQuoteFoot">
                <a href={m().postReshareUrl} target="_blank" rel="noopener noreferrer">View original post</a>
              </div>
            </Show>
          </div>
        </Show>

        <Show when={source()}>
          <div class="LIFooter">
            <a href={source()} target="_blank" rel="noopener noreferrer">View on LinkedIn</a>
          </div>
        </Show>
      </Show>
    </>
  );
}

export async function renderLinkedInPostCard(meta, words = []) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);
  const account = linkedInAccount(meta);
  return (
    <div class="LinkedInCardWrap fade-in">
      <div class="SteamCommentHeader LICardHeader">
        <a href={getFolderPath(link)}>{highlightText(`${account.name} – ${convertStartDate(meta.startDate)}`, words)}</a>
      </div>
      <div class="LinkedInCard">
        <LinkedInPostContent meta={meta} link={link} words={words} />
      </div>
    </div>
  );
}

export function renderLinkedInPostArticle(meta) {
  const account = linkedInAccount(meta);
  return (
    <>
      <h1 class="article-title">{`${account.name} – ${convertStartDate(meta.startDate)}`}</h1>
      <ArticleMetaLine meta={meta} />
      <EditPageButton folderID={meta.folderID} />
      <div class="ArticleBody type-linkedin-post">
        <div class="LinkedInCard LinkedInArticle fade-in">
          <LinkedInPostContent meta={meta} />
        </div>
        <Citations citations={meta.citations} />
        <ArticleTags folderID={meta.folderID} />
        <ArticleContributors folderID={meta.folderID} />
      </div>
    </>
  );
}

const TWITTER_ACCOUNTS = {
  'Chuck E. Cheese Twitter Account': { name: 'Chuck E. Cheese', handle: 'ChuckECheese', avatar: `${LINKEDIN_AVATAR_BASE}/TwitterChuckECheese.jpg` },
};
const TWITTER_TOKEN_RE = /(https?:\/\/[^\s]+|#[\p{L}\p{N}_]+|@[A-Za-z0-9_]+)/gu;
const TWITTER_SOURCE_RE = /^https?:\/\/(www\.)?(x|twitter)\.com\/([^/]+)\/status\//i;

const twitterSource = (meta) => (meta.citations || []).find((c) => TWITTER_SOURCE_RE.test(c));

const twitterAccount = (meta) => {
  const tags = (meta.tags || []).map((t) => String(t).split('|')[0].trim());
  const tag = tags.find((t) => TWITTER_ACCOUNTS[t]) || tags[0] || '';
  const known = TWITTER_ACCOUNTS[tag];
  if (known) return known;
  const src = twitterSource(meta);
  const handle = src ? TWITTER_SOURCE_RE.exec(src)[3] : '';
  return { name: tag.replace(/\s*Twitter Account$/i, '') || handle || 'Twitter', handle, avatar: null };
};

const twitterTime = (meta) => {
  const d = new Date(String(meta.postTime || '').replace(' UTC', 'Z').replace(' ', 'T'));
  if (isNaN(d)) return convertStartDate(meta.startDate);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return `${time} · ${date} · UTC`;
};

function TwitterText(props) {
  const parts = () => String(props.text || '').split(TWITTER_TOKEN_RE);
  return (
    <div class="TWText">
      <For each={parts()}>
        {(part) => {
          if (/^https?:\/\//.test(part)) {
            const [, url, trail] = LINKEDIN_TRAIL_RE.exec(part);
            return (
              <>
                <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{trail}
              </>
            );
          }
          if (/^[#@]/.test(part)) return <span class="TWEntity">{part}</span>;
          return <>{highlightText(part, props.words || [])}</>;
        }}
      </For>
    </div>
  );
}

function TwitterPhotos(props) {
  const photos = () => props.photos || [];
  return (
    <Show when={photos().length}>
      <div class={`TWPhotos TWPhotos${Math.min(photos().length, 4)}`}>
        <For each={photos().slice(0, 4)}>
          {(p) => (
            <a class="TWPhoto" href={getFolderPath(p.id)}>
              <img alt={p.title} loading="lazy" src={`/content/${p.id}/photo.avif`} />
            </a>
          )}
        </For>
      </div>
    </Show>
  );
}

function TwitterExtras(props) {
  const links = () => (props.links || []).filter(isUrl);
  return (
    <>
      <Show when={links().length}>
        <div class="TWLinks">
          <For each={links()}>
            {(u) => (
              <a class="TWLink" href={u} target="_blank" rel="noopener noreferrer">
                <span class="TWLinkDomain">{getDomain(u) || u}</span>
                <span class="TWLinkUrl">{u}</span>
              </a>
            )}
          </For>
        </div>
      </Show>
      <Show when={props.hasVideo}>
        <div class="TWNotice">
          <span>▶ This post includes a video.</span>
          <Show when={isUrl(props.videoUrl || '')}>
            {' '}<a href={props.videoUrl} target="_blank" rel="noopener noreferrer">Watch video</a>
          </Show>
        </div>
      </Show>
    </>
  );
}

function TwitterPostContent(props) {
  const m = () => props.meta;
  const account = () => twitterAccount(m());
  const source = () => twitterSource(m());

  const [data] = createResource(async () => {
    const id = props.link ?? m().folderID ?? await fetchFolderIDFromTitle(m().title);
    const md = await fetchContent(id).catch(() => '');
    const photos = await linkedInPhotos(m().postImages);
    return { text: (md || '').trim(), photos };
  });

  return (
    <>
      <div class="TWHeader">
        <div
          class="TWAvatar"
          style={account().avatar ? { 'background-image': `url('${account().avatar}')` } : {}}
        >
          <Show when={!account().avatar}>{account().name.charAt(0)}</Show>
        </div>
        <div class="TWHeaderText">
          <div class="TWName">{account().name}</div>
          <Show when={account().handle}>
            <div class="TWHandle">@{account().handle}</div>
          </Show>
        </div>
        <svg class="TWLogo" viewBox="0 0 24 24" width="20" height="20" aria-label="X" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </div>

      <Show when={m().postReplyTo}>
        <div class="TWReplyTo">
          Replying to{' '}
          <Show when={isUrl(m().postReplyTo)} fallback={<span class="TWEntity">{m().postReplyTo}</span>}>
            <a href={m().postReplyTo} target="_blank" rel="noopener noreferrer">{m().postReplyTo}</a>
          </Show>
        </div>
      </Show>

      <Show when={!data.loading} fallback={<div class="TWLoading">Loading…</div>}>
        <Show when={data()?.text}>
          <TwitterText text={data().text} words={props.words} />
        </Show>
        <TwitterPhotos photos={data()?.photos} />
        <TwitterExtras links={m().postLinks} hasVideo={m().postHasVideo} videoUrl={m().postVideoUrl} />

        <Show when={m().postReshareText}>
          <div class="TWQuote">
            <TwitterText text={m().postReshareText} words={props.words} />
          </div>
        </Show>

        <div class="TWFooter">
          <Show when={source()} fallback={<span>{twitterTime(m())}</span>}>
            <a href={source()} target="_blank" rel="noopener noreferrer">{twitterTime(m())}</a>
          </Show>
        </div>
      </Show>
    </>
  );
}

export async function renderTwitterPostCard(meta, words = []) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);
  const account = twitterAccount(meta);
  return (
    <div class="TwitterCardWrap fade-in">
      <div class="SteamCommentHeader TWCardHeader">
        <a href={getFolderPath(link)}>{highlightText(`${account.name} – ${convertStartDate(meta.startDate)}`, words)}</a>
      </div>
      <div class="TwitterCard">
        <TwitterPostContent meta={meta} link={link} words={words} />
      </div>
    </div>
  );
}

export async function renderTranscriptionCard(meta, words = []) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);
  const md = await fetchContent(link).catch(() => '');
  return (
    <div class="TranscriptionCard fade-in">
      <h2><a href={getFolderPath(link)}>{highlightText(meta.title, words)}</a></h2>
      <div class="TranscriptionBody" innerHTML={marked.parse(md || '')} />
    </div>
  );
}



export function renderTwitterPostArticle(meta) {
  const account = twitterAccount(meta);
  return (
    <>
      <h1 class="article-title">{`${account.name} – ${convertStartDate(meta.startDate)}`}</h1>
      <ArticleMetaLine meta={meta} />
      <EditPageButton folderID={meta.folderID} />
      <div class="ArticleBody type-twitter-post">
        <div class="TwitterCard TwitterArticle fade-in">
          <TwitterPostContent meta={meta} />
        </div>
        <Citations citations={meta.citations} />
        <ArticleTags folderID={meta.folderID} />
        <ArticleContributors folderID={meta.folderID} />
      </div>
    </>
  );
}

export function renderCard(meta, words = []) {
  switch ((meta.type || '').toLowerCase()) {
    case 'reviews':
      return renderReviewCard(meta, words);
    case 'steam comment':
      return renderSteamCommentCard(meta, words);
    case 'linkedin post':
      return renderLinkedInPostCard(meta, words);
    case 'twitter post':
      return renderTwitterPostCard(meta, words);
        case 'transcriptions':
      return renderTranscriptionCard(meta, words);
    default:
      return renderStandardCard(meta, words);
  }
}

export async function renderStandardCard(meta, words = []) {
  const link = await fetchFolderIDFromTitle(meta.title);
  const type = (meta.type || '').toLowerCase();
  const typeClass = type.replace(/s$/, '').replace(/[^a-z0-9]+/g, '-'); 

  let pageThumbnail = await fetchThumbnailWLinkToArticle(meta);
  if (!pageThumbnail) {
    pageThumbnail = await fetchCardExcerpt(meta);
  }

  const viewsMap = await loadViewsMap();

  let label = meta.title;
  if (type === 'photos') {
    try {
      const res = await fetch(`/content/${link}/content.md`);
      const isHtml = (res.headers.get('content-type') || '').includes('text/html');
      if (res.ok && !isHtml) {
        const text = (await res.text()).trim();
        if (text) label = text;
      }
    } catch {}
  }

  const t = typeClass ? ` type-${typeClass}` : '';

  return (
    <div class={`Card fade-in${t}`}>
      <div class={`CardImage${t}`}>{pageThumbnail}</div>
      <div class={`CardTextArea${t}`}>
        <div class={`CardLink${t}`}>
          <span>
            <a href={getFolderPath(link)}>{highlightText(label, words)}</a>
          </span>
        </div>
        <div class={`CardText${t}`}>
          <strong>
            {EXCLUDE.has(type)
              ? convertStartDate(meta.startDate)
              : <>{convertStartDate(meta.startDate)} – {convertEndDate(meta.endDate)}</>}
          </strong>
          {" "}👁{viewsMap[link]}
        </div>
      </div>
    </div>
  );
}

async function loadCardData(meta) {
  const link = await fetchFolderIDFromTitle(meta.title);
  const type = (meta.type || '').toLowerCase();
  const typeClass = type.replace(/s$/, '').replace(/[^a-z0-9]+/g, '-');
  const viewsMap = await loadViewsMap();

  let label = meta.title;
  if (type === 'photos') {
    try {
      const res = await fetch(`/content/${link}/content.md`);
      const isHtml = (res.headers.get('content-type') || '').includes('text/html');
      if (res.ok && !isHtml) {
        const text = (await res.text()).trim();
        if (text) label = text;
      }
    } catch {}
  }

  const dates = EXCLUDE.has(type)
    ? convertStartDate(meta.startDate)
    : `${convertStartDate(meta.startDate)} \u2013 ${convertEndDate(meta.endDate)}`;

  return { link, label, dates, views: viewsMap[link], t: typeClass ? ` type-${typeClass}` : '' };
}

export async function renderStandardCompact(meta, words = []) {
  const { link, label, dates, views, t } = await loadCardData(meta);
  const pageThumbnail = await fetchThumbnailWLinkToArticle(meta);

  return (
    <div class={`Compact fade-in${t}`}>
      <div class={`CompactImage${t}`}>{pageThumbnail}</div>
      <div class={`CompactText${t}`}>
        <div class={`CompactTitle${t}`}>
          <a href={getFolderPath(link)}>{highlightText(label, words)}</a>
        </div>
        <div class={`CompactMeta${t}`}>
          <strong>{dates}</strong> 👁{views}
        </div>
      </div>
    </div>
  );
}

export async function renderStandardList(meta, words = []) {
  const { link, label, dates, views, t } = await loadCardData(meta);

  return (
    <div class={`ListRow fade-in${t}`}>
      <a href={getFolderPath(link)}>{highlightText(label, words)}</a>
      <span class="ListMeta">
        <strong>{dates}</strong> 👁{views}
      </span>
    </div>
  );
}

export function renderNotFound(){
  return(
    <>
    <div class="404">
      You've found an article that doesn't exist yet! Click the logo to head back home.
    </div>
    </>
  )
}

async function loadVideoCards(loader) {
  const ids = await loader();
  const metas = await Promise.all(ids.map((id) => fetchMeta(id).catch(() => null)));
  return Promise.all(metas.filter(Boolean).map((m) => renderStandardCard(m)));
}


function timeAgo(iso) {
  const clean = iso.replace(/(\.\d{3})\d+/, '$1');
  const stamp = /(Z|[+-]\d\d:\d\d)$/.test(clean) ? clean : `${clean}Z`;
  const mins = Math.max(0, Math.floor((Date.now() - new Date(stamp).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return plural(mins, 'min');
  const hours = Math.floor(mins / 60);
  if (hours < 24) return plural(hours, 'hour');
  const days = Math.floor(hours / 24);
  return days < 7 ? plural(days, 'day') : plural(Math.floor(days / 7), 'week');
}

function groupSubmissions(list) {
  const groups = [];
  const index = new Map();
  for (const s of list) {
    const label = timeAgo(s.submittedAt);
    const key = `${s.username}|${label}`;
    let group = index.get(key);
    if (!group) {
      group = { username: s.username, label, items: [] };
      index.set(key, group);
      groups.push(group);
    }
    group.items.push(s);
  }
  return groups;
}

function RecentChange(props) {
  const [thumb] = createResource(
    () => props.s.pageID,
    async (id) => fetchThumbnailWLinkToArticle(await fetchMeta(id))
  );

  return (
    <div class="RecentChangeRow">
      <Show when={thumb()}>
        <div class="RecentChangeThumb">{thumb()}</div>
      </Show>
      <div class="RecentChangeBody">
        <Show when={props.s.pageID} fallback={props.s.title?.trim() || 'New Article'}>
          <a href={getFolderPath(props.s.pageID)}>{props.s.title.trim()}</a>
        </Show>
        <div class="RecentChangeMetaLine">
          <span class={`RecentChangesStatus ${submissionStatus(props.s).toLowerCase()}`}>
            {submissionStatus(props.s)}
          </span>
          <FileChangeTags files={props.s.files} />
        </div>
      </div>
    </div>
  );
}


function todayKey() {
  const now = new Date();
  return `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function renderHome() {
  const [anniversaries] = createResource(async () => {
    const today = (await loadAnniversaries())[todayKey()] || {};
    const [started, ended] = await Promise.all([
      loadVideoCards(() => today.s || []),
      loadVideoCards(() => today.e || []),
    ]);
    return { started, ended };
  });
  const [pinned] = createResource(() => loadVideoCards(loadPinned));
  const [news] = createResource(loadDiscourseNews);
  const [recent] = createResource(loadDiscourseRecent);
  const [map] = createResource(fetchMapAll);
  const [officialVideos] = createResource(() => loadVideoCards(loadRecentOfficialVideos));
  const [fanVideos] = createResource(() => loadVideoCards(loadRecentFanVideos));
  const [submissions] = createResource(async () => {
  const list = [...(await loadUserSubmissions())].sort(
    (a, b) => new Date(b.submittedAt) - new Date(a.submittedAt)
  );
  return Promise.all(
    list.map(async (s) => ({
      ...s,
      pageID: s.title?.trim() ? await fetchFolderIDFromTitle(s.title.trim()) : null,
    }))
  );
});

  return (
    <>
      <br/>
      <div class="Homepage">
        <center>
          Welcome to Cheese-E-Pedia, the unofficial archive and wiki for all things animatronics!
          <br/>
          Something not listed here? Help contribute or <a href="/?v=cep-editor">create a new page!</a> Animatronic discussions available on <a href="https://forum.cheeseepedia.org">the forums!</a>
          <br/>
          New to animatronics? Check the 'Pinned' tab below for some starter information!
        </center>
        <h2>News</h2>
        <Tabs
          tabs={[
            {
              name: 'The News',
              content: () => (
                <div class="Carousel">
                  <For each={news() || []}>
                    {(item) =>
                      renderManualCard({
                        link: item.url,
                        thumbnailSrc: item.image_url,
                        title: item.title,
                        dateText: formatDiscourseDate(item.created_at),
                        views: item.views,
                      })
                    }
                  </For>
                </div>
              ),
            },
            {
              name: 'Social Media',
              content: () => (
                <div class="Carousel">
                  <For each={officialVideos() || []}>{(card) => card}</For>
                </div>
              ),
            },
          ]}
        />

        <h2>Wiki</h2>
        <Tabs
          tabs={[
            {
              name: 'Navigation',
              content: () => (
                <nav class="Nav">
                  <For each={NAV_GROUPS}>
                    {(group) => (
                      <details>
                        <summary>{group.name}</summary>
                        <div>
                          <For each={group.tags}>
                            {(tag) => <a href={searchPath([tag])}>{tag}</a>}
                          </For>
                        </div>
                      </details>
                    )}
                  </For>
                </nav>
              ),
            },
            {
              name: 'Pinned',
              content: () => (
                <Show when={pinned()} fallback={<div>Loading…</div>}>
                  <Show
                    when={pinned().length}
                    fallback={<div class="NoContent">No pinned pages yet. Use the 📌 button on any page to pin it.</div>}
                  >
                    <br/>
                    <div class="ResultCards">
                      <For each={pinned()}>{(card) => card}</For>
                    </div>
                  </Show>
                </Show>
              ),
            },
            {
              name: 'Map',
              content: () => <Show when={!map.loading && map()}>{map()}</Show>,
            },
            {
              name: 'Anniversaries',
              content: () => (
                <Show when={anniversaries()} fallback={<div>Loading…</div>}>
                  <Show
                    when={anniversaries().started.length || anniversaries().ended.length}
                    fallback={<div class="NoContent">No pages started or ended on this day.</div>}
                  >
                    <Show when={anniversaries().started.length}>
                      <h3>Started on This Day</h3>
                      <div class="Carousel">
                        <For each={anniversaries().started}>{(card) => card}</For>
                      </div>
                    </Show>
                    <Show when={anniversaries().ended.length}>
                      <h3>Ended on This Day</h3>
                      <div class="Carousel">
                        <For each={anniversaries().ended}>{(card) => card}</For>
                      </div>
                    </Show>
                  </Show>
                </Show>
              ),
            },
            {
              name: 'Recent Changes',
              content: () => (
                <div class="RecentChanges">
                  <For each={groupSubmissions(submissions() || [])}>
                    {(g) => (
                      <div class="RecentChangesItem">
                        {renderUserTag(g.username)}
                        <div class="ListMeta">{g.label}</div>
                        <Show when={g.items.length > 1} fallback={<RecentChange s={g.items[0]} />}>
                          <ul>
                            <For each={g.items}>
                              {(s) => (
                                <li>
                                  <RecentChange s={s} />
                                </li>
                              )}
                            </For>
                          </ul>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>
              ),
            },
          ]}
        />

        <h2>Community</h2>
        <Tabs
          tabs={[
            {
              name: 'Fan Videos',
              content: () => (
                <div class="Carousel">
                  <For each={fanVideos() || []}>{(card) => card}</For>
                </div>
              ),
            },
            {
              name: 'New Posts',
              content: () => (
                <div class="Carousel">
                  <For each={recent() || []}>
                    {(item) =>
                      renderManualCard({
                        link: item.url,
                        thumbnailSrc: item.image_url,
                        title: item.title,
                        dateText: formatDiscourseDate(item.created_at),
                        views: item.views,
                      })
                    }
                  </For>
                </div>
              ),
            }
          ]}
        />
      </div>
    </>
  );
}
export function renderFooter(){
  const [stats] = createResource(loadExtraStatistics);
  return(
    <>
    <div class="Footer">
          Last Updated: {formatUtc(stats()?.generated)}. Content is available under CC BY-SA 4.0. and rehostable. Cheese-E-Pedia is not associated with any person, company, or entity in its articles. <a href="https://youtu.be/Vce1hFNVI1o">All</a> rights <a href="https://vyletpony.bandcamp.com/track/falling-in-love-with-a-corporate-illustration">reserved</a> for <a href="https://youtu.be/y8LVM3rVSM4">our</a> lovely <a href="https://vyletpony.bandcamp.com/track/webpunk-ft-nekosnicker">trans</a> queers <a href="https://youtu.be/hdus_rz7O3o">forever</a>! <a href="https://www.tumblr.com/ytpforyouandme/728755424298401793">Corporations</a> should rot in <a href="https://stomachbook.bandcamp.com/track/my-diorama">hell</a>, keep things <a href="https://youtu.be/tkUgOT22F5s">independent</a> and <a href ="https://crimethinc.com/">community</a> focused, and no <a href="https://consumerrights.wiki/w/Main_Page">gatekeepers!</a>
          <br /><br />
          <a href ="/?v=cep-solid&=75z6oyfn7xf7t4ol">About</a> • <a href ="/?v=cep-solid&=434ngf34ngjktegrgt">Privacy Policy</a> • <a href ="/?v=cep-solid&=o2eldeduwff18fw2">Rules</a> • <a href ="/?v=cep-solid&page=stats">Nerd Stuff</a> • <a href ="/?v=cep-solid&=434ngf34ngjktegrfh">Manual</a> • <a href ="/?v=cep-solid&page=settings">Settings</a>
      </div>
    </>
  )
}

const RANDOM_PHRASES = [
  "CEC Master is watching",
  "Set for a remodel soon!",
  "Set to be demolished soon!",
  "Unacceptable Crust!",
  "Hasta la pasta!",
  "Born on May 17th, 445 B.P. (Before Pasqually)",
  "Sponsored by Winchester Grandma",
  "Formerly Pizza Time Techs",
  "Formerly Chuck-E-Pedia",
  "DRUM SOLO",
  "Poggers...",
  "I was afraid to speak when I was just a lad",
  "Turn off the fruitcake dog!",
  "Bring back Crusty!",
  "Bring back Rick Rat!",
  "Sanctioned by the city of Irving!",
  "Not to be confused with that other site",
  "Fully open sourced!",
  "We canonize trans Beach Bear",
  "Conceptually Unified!",
  "Orange-carpet free!",
  "Sorry about your local",
  "Forever indebted to Miraheze",
  "The articles get a bit quirky at night",
  "Hello? Hello hello?",
  "Thaaaat's me!",
  "Better than any university!",
  "For animatronic lovers",
  "For Uncle Klunk lovers",
  "DONT. SMOKE. CRAYOLAS.",
  "Found out by the dumpster!",
  "Full of non-merch!",
  "Not an encyclopedia of cheese",
  "Formerly an encyclopedia of cheese",
  "Read by Mark Kupferman!",
  "Written by employees!",
  "Save Your Family.",
  "Scan or Ban",
  "Come for the cheese, stay for the pedia!",
  "Nolan did nothing to shape PTT! It was Gene Landrum and Bob Black!",
  "The only (semi complete) showtape archive!",
  "We'll finish the articles some day!",
  "Ar ar ar ar ar",
  "The #10th source for animatronic information",
  "Archive everything!!!",
  "Not to be confused for the FNaF Wiki",
  "Formerly a MediaWiki site!",
  "Wow thats uh, a lot of articles.",
  "Home of your favorite rockabilly relative",
  "Publishers of 'What is This Thing on My Head' by Dook Larue",
  "Able to make every sound in the whole world at the same time but backwards.",
  "The secret FNaF lore!",
  "Just a theory!",
  "The pizza may be recycled but not the articles!",
  "Lovingly crafted by the community",
  "Fixing names like 'Phase 4' and 'The Shelf' since 2022.",
  "The cult of Pasqually",
  "Powered by Gas-O-Hol!",
  "Featured in the news!",
  "The Mult-Eye-Media En-Cy-Clopedia Chuck E. Chees-Ia",
  "Your name is 'Exit'?",
  "Powered by the Awesome Adventure Machine",
  "Paper or Plastic?",
  "Our Community Garden",
  "Santa Lucia! I'ma goin'a crazy! I quit! I go back to Italia!",
  "Pizza, Pizza, Pizza in the Air!",
  "Answers how many electrons can fit in a teaspoon.",
  "Dumpster Diving Experts",
  "Strike It Up FOUND MEDIA!! youtube.com/watch?v=dQw4w9WgXcQ",
  "Down the Rabbit Hole, Into the Pit",
  "I'm- the star of the show, you are -not.",
  "Mr. Munch is ticklin' the cheese.",
  "There's Drum, pasquallin away!",
  "As heard on K-PIZZA and K-CEC",
  "You gave Larry a laserbeam?!?",
  "Pasqually has been banned from Amatuer Hour",
  "Pasqually has canonically committed tax fraud",
  "PROTECT TRANS KIDS!",
  "TRANS RIGHTS!",
  "Even we can't explain the Fun Pass",
  "You're gonna buy the Fun Pass OR ELSE",
  "The false prophet will come bearing the Fun Pass",
  "YOU get a Fun Pass and YOU get a Fun Pass",
  "Mere days from bankrupcy",
  "oh hi mark",
  "Secretly a dough mixer",
  "Home of the Bankrupcy Believers",
  "For the People of the Pizza",
  "Home of the secret last Road Stage!",
  "There's settings on the bottom right!",
  "Featuring your favorite taxidermies!",
  "Not AI slop!",
  "Where lost media becomes found",
  "Home of The Big Cheese",
  "Falling in Love With a Corporate Illustration",
  "Companies are not your friend, steal everything.",
  "Love yourself",
  "Chuck A.I. Cheese",
  "CEC AI World",
  "Let's replace Mark and David with AI",
  "Alright, alright! Who's got my master remote?",
  "Please DON'T call 1-800-NO-MO-ADS today!",
  "Funner than ever!",
  "Who writes this stuff?!",
  "Will be finished by the summer of 2011!",
  "Stay out of chimneys, they could be dangerous.",
  "In Pizza We Trust",
  "Fun Fact: Pasqually's mustache is fake!",
  "What'yall doin'? Playin' games? Eatin' pizza?",
  "1 Minute 'Til Next Show",
  "That's a Deal!",
  "BLLUUUUUUUUUEEEEEEEEEE!!!!",
  "Yeah, we've just been takin' care of business",
  "It's Bluescreen time! Yeah!",
  "Sit back, relax, and soak up the best of CEC TV",
  "Have fun! Be cool!",
  "Don't hurry to worry!",
  "Thank you, thank you Mr. Munch",
  "Chuck E. chose the cheddar and he chewed the cheese he chose",
  "There should be seatbelts in this thing!",
  "WARNING What you are about to see may shock you.",
  "If my lips ain't movin' it ain't working!",
  "Welcome to Showbiz it's all happening here!",
  "Destroy these props as they will not be used again",
  "Peekaboo, we caught you!",
  "If you are here for a birthday party please return to your table in the showroom",
  "Lightly sauce the pizza dough and sprinkle the cheese. Then, choose the toppings of your choice and place evenly over the top of the pizza.",
  "Unbolt Billy Bob and remove from the stage",
  "randy: no fun allowed",
  "Bankruptcy Imminent",
  "cereal... pajamas... movie...",
  "I stopped worrying about what my legacy with the Rock-A-Fire Explosion would be before I found out there were fans.",
  "Majorly Magic",
  "Where A Historian Can Be A Historian",
  "Hater of Discord",
  "It's called a residency.",
  "All Pages, Zero Tokens",
  "Let the enter-train-ment begin!",
  "Every Guest Leaves Happy",
  "Just another Pizza Place...",
  "The Secrets of the Mimic",
  "You always come back.",
  "6AM",
  "Unaffiliated with freddysfanzone.com",
  "What a deceptive calling, I knew Phase 4 was a lie the moment I heard it, obviously.",
  "Help Wanted",
  "My name is David, Dad, I want some bankruptcy, David, that is my name.",
  "They call me The Bomb Thief, uh",
  "Honey you mean Helpules",
  "Rule 6: Don't touch Freddy.",
  "Please shout out the contributors if you're doing research for a video!",
  "Toy Chica is William Afton",
  "FNaF: Making more money than CEC since 2014.",
  "We were here before Adventure World became the new 2.0",
  "RIP /cep-js/",
  "Its more like 40 years of fun + 10 years of hell."
];

const DATE_PHRASES = {
  "01-01": "Enjoy A New Year!",
  "01-04": "Happy Rock-afire Replay deletion Day!",
  "01-06": "RIP Kansas City State Line, you died 3 times.",
  "02-14": "Happy Valentines Day from Cheese-E-Pedia!",
  "03-01": "Happy Birthday Mr. Munch!",
  "03-02": "Today's the anniversary of the first ShowBiz location, Kansas City!",
  "03-25": "Today's the anniversary of the CEC Future Planning Survey!",
  "04-20": "Haha look at the date",
  "05-17": "Today's the anniversary of the first CEC location, Winchester!",
  "05-27": "Happy Birthday Helen Henny!",
  "06-01": "Happy Pride Month! Trans Rights!",
  "06-23": "Happy Birthday Billy Bob!",
  "07-01": "Happy Wrath Month! Trans Rights!",
  "07-14": "Today's the anniversary of Cheese-E-Pedia!",
  "07-24": "Today's the anniversary of Reel to Real!",
  "08-08": "Happy Anniversary FNaF!",
  "08-25": "Happy Rock-afire Replay Anniversary!",
  "08-26": "Happy Birthday Jasper T. Jowls!",
  "09-26": "Happy Anniversary to CEC's 2030 Credit Extension, RIP Bankruptcy Believers.",
  "09-27": "Happy Anniversary RAE Documentary!",
  "10-05": "Happy Anniversary CEC In The Galaxy 5000!",
  "10-27": "Happy Anniversary FNaF Movie!",
  "10-31": "Happy Halloween and Chuck E. Cheese Pizza (Mall Chain) Anniversary!",
  "11-06": "Happy Infinite Fun Pass Glitch Day!",
  "11-07": "Happy CEC Adventure World Anniversary!",
  "11-10": "Happy Anniversary of the first Legacy Location re-opening, Northridge!",
  "11-13": "Look for the Gummy Bear album in stores on November 13th, with lots of music, videos and extras.",
  "11-27": "Happy Chuck E. Cheese Christmas Anniversary!",
  "12-02": "Today's the anniversary of the second CEC location, Kooser!",
  "12-05": "Happy Anniversary FNaF Movie 2!",
  "12-09": "Happy Reel to Real Cease & Desist Day!",
  "12-12": "Happy Birthday Pasqually!",
  "12-25": "Merry Christmas from Cheese-E-Pedia!",
  "12-31": "Happy New Year from Cheese-E-Pedia!",
};

function pickSplash() {
  const now = new Date();
  const key = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const phrase = DATE_PHRASES[key] ?? RANDOM_PHRASES[Math.floor(Math.random() * RANDOM_PHRASES.length)];
  return `"${phrase}"`;
}

function fitText(el) {
  el.style.fontSize = '';
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth && size > 8) {
    size -= 1;
    el.style.fontSize = `${size}px`;
  }
}

export function renderSplashText() {
  const text = pickSplash();
  return (
    <div
      class="SplashText"
      ref={(el) => {
        const start = () => {
          if (!el.isConnected) return requestAnimationFrame(start);
          fitText(el);
          new ResizeObserver(() => fitText(el)).observe(el);
        };
        requestAnimationFrame(start);
      }}
    >
      {text}
    </div>
  );
}
export function renderHeader() {
  const [stats] = createResource(loadExtraStatistics);
  const count = (key) => stats()?.[key]?.toLocaleString() ?? '????';
  let file = LOGOS.standard;
  try {
    const t = getActiveTheme();
    const c = JSON.parse(localStorage.getItem('cep-theme-custom') || 'null');
    file = (t === 'custom' && c?.['--logo']) ? c['--logo'] : (LOGOS[t] || LOGOS.standard);
  } catch {}

  const onSearchPage = new URLSearchParams(window.location.search).get('page') === 'search';

  return (
    <>
      <div class="Header">
        {renderSplashText()}
        <a href="/?v=cep-solid" class="Logo">
          <img src={'/viewers/cep-js/assets/Logos/' + file} alt="Cheesepedia" />
        </a>
        <div class="FlavorText">
            Now at
            <div class="roller-container">
              <div class="roller-track">
                <span><strong>{count('articles')}</strong> articles</span>
                <span><strong>{count('photos')}</strong> photos</span>
                <span><strong>{count('videos')}</strong> videos</span>
                <span><strong>{count('social')}</strong> posts</span>
                <span><strong>{count('tags')}</strong> tags</span>
                <span><strong>{count('articles')}</strong> articles</span>
              </div>
            </div>
            contributed by <strong>{count('contributors')} users!</strong>
          <br />
          {!onSearchPage && (
            <button class="FakeSearchBar" onClick={() => (window.location.href = "/?v=cep-solid&page=search")}>Search...</button>
          )}
        </div>
      </div>
    </>
  );
}

function Tabs(props) {
  const [active, setActive] = createSignal(props.tabs[0].name);

  return (
    <>
      <div>
        <For each={props.tabs}>
          {(t) => (
            <button
              type="button"
              class="PinButton"
              classList={{ active: active() === t.name }}
              aria-pressed={active() === t.name}
              onClick={() => setActive(t.name)}
            >
              {t.name}
            </button>
          )}
        </For>
      </div>
      <For each={props.tabs}>
        {(t) => (
          <div class="TabPanel" style={{ display: active() === t.name ? '' : 'none' }}>
            {t.content()}
          </div>
        )}
      </For>
    </>
  );
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function renderRandomCards() {
  const [tab, setTab] = createSignal(
  loadKey('sRandomTab', 'Articles', (v) => Object.hasOwn(TABS, v))
  );

  const state = {};
  for (const name of Object.keys(TABS)) {
    const [entries, setEntries] = createSignal([]);
    const [loaded, setLoaded] = createSignal(false);
    state[name] = { entries, setEntries, loaded, setLoaded, started: false };
  }
  const current = () => state[tab()];

    let dataPromise;
  const getData = () =>
    (dataPromise ??= Promise.all([loadTypeToIDList(), loadViewsMap()]));

  async function load(name) {
    const s = state[name];
    if (s.started) return;
    s.started = true;

    const matches = TABS[name];
    const [typeMap, viewsMap] = await getData();

    const ids = shuffle(
    Object.entries(typeMap)
    .filter(([type]) => matches(type))
    .flatMap(([, list]) => list)
    );
    let count = 0;

    for (let i = 0; i < ids.length && count < MAX_RANDOM_CARDS; i += 20) {
      const metas = await Promise.all(
        ids.slice(i, i + 20).map((id) => fetchMeta(id).catch(() => null))
      );

      const picked = [];
      for (let k = 0; k < metas.length && count < MAX_RANDOM_CARDS; k++) {
        if (!metas[k]) continue;
        picked.push({ id: ids[i + k], meta: metas[k] });
        count++;
      }

      await Promise.all(
        picked.map(async ({ id, meta }) => {
          const card = await renderStandardCard(meta);
          const views = viewsMap[id];
          s.setEntries((prev) => {
            const next = [...prev, { views, card }];
            next.sort((a, b) => b.views - a.views);
            return next;
          });
        })
      );
    }
    s.setLoaded(true);
  }

  

  createEffect(() => {
    const t = tab();
    saveKey('sRandomTab', t);
    untrack(() => load(t));
  });

  return (
    <>
      <h2>Cheese-E-Shuffle</h2>
      <div>
        <For each={Object.keys(TABS)}>
          {(name) => (
            <button
              type="button"
              class="PinButton"
              classList={{ active: tab() === name }}
              aria-pressed={tab() === name}
              onClick={() => setTab(name)}
            >
              {name}
            </button>
          )}
        </For>
      </div>
      <div id="RandomCards" class="Carousel">
        <For each={current().entries()}>{(e) => e.card}</For>
        <Show when={!current().loaded() && current().entries().length === 0}>
          <div>Loading…</div>
        </Show>
        <Show when={current().loaded() && current().entries().length === 0}>
          <div>Nothing found.</div>
        </Show>
      </div>
    </>
  );
}

const dateKey = (item) => (item?.s && !String(item.s).startsWith('0000') ? String(item.s) : '9999');

function InfoboxList(props) {
  const items = () => [...(props.items || [])].sort((a, b) => dateKey(a).localeCompare(dateKey(b)));

  return (
    <Show when={props.items?.length}>
      <div class="infobox-list">
        <strong>{props.title}:</strong>
        <ul>
          <For each={items()}>{props.children}</For>
        </ul>
      </div>
    </Show>
  );
}



function getEmbed(rawUrl) {
  if (!rawUrl) return null;

  let url;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;

  const host = url.hostname.replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  if (host === 'youtu.be' && parts[0]) {
    return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${parts[0]}` };
  }
  if (host.endsWith('youtube.com')) {
    let id = url.searchParams.get('v');
    if (!id && ['embed', 'shorts', 'live'].includes(parts[0])) id = parts[1];
    if (id) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = parts.find((p) => /^\d+$/.test(p));
    if (id) return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}` };
  }
  if (host === 'archive.org' && ['details', 'embed'].includes(parts[0]) && parts[1]) {
    return { kind: 'iframe', src: `https://archive.org/embed/${parts[1]}` };
  }
  if (host === 'dailymotion.com' && parts[0] === 'video' && parts[1]) {
    return { kind: 'iframe', src: `https://www.dailymotion.com/embed/video/${parts[1]}` };
  }
  if (host === 'dai.ly' && parts[0]) {
    return { kind: 'iframe', src: `https://www.dailymotion.com/embed/video/${parts[0]}` };
  }
  if (host === 'streamable.com' && parts[0]) {
    const id = parts[0] === 'e' ? parts[1] : parts[0];
    if (id) return { kind: 'iframe', src: `https://streamable.com/e/${id}` };
  }
  return { kind: 'link', src: url.href };
}

function VideoEmbed(props) {
  const embed = () => getEmbed(props.url);

  return (
    <Show when={embed()}>
      <div class="VideoEmbed fade-in">
        <Switch>
          <Match when={embed().kind === 'iframe'}>
            <iframe
              src={embed().src}
              title="Video"
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"
            />
          </Match>
          <Match when={embed().kind === 'video'}>
            <video src={embed().src} controls preload="metadata" />
          </Match>
          <Match when={embed().kind === 'link'}>
            <a class="VideoLink" href={embed().src} target="_blank" rel="noopener noreferrer">
              {embed().src}
            </a>
          </Match>
        </Switch>
      </div>
    </Show>
  );
}

export function renderVideoArticle(meta) {
  const [thumb] = createResource(async () =>
    fetchImage(await fetchFolderIDFromTitle(meta.pageThumbnailFile))
  );

  const [map] = createResource(() => fetchLocationMap(meta));

  const [content] = createResource(async () => {
    const id = meta.folderID ?? await fetchFolderIDFromTitle(meta.title?.trim());
    const [md, old] = await Promise.all([
      fetchContent(id).catch(() => ''),
      fetchOld(id).catch(() => ''),
    ]);
    return {
      md: await resolveBracketLinks(md),
      old: await resolveBracketLinks(old),
    };
  });

  return (
    <>
      <h1 class="article-title">{meta.title}</h1>
      <ArticleMetaLine meta={meta} />
      <EditPageButton folderID={meta.folderID} />
      <div class="ArticleBody type-video">
        <VideoEmbed url={meta.pageThumbnailVideo} />
        <div class="content fade-in type-video">
          <h2>Video Transcription</h2>
          <Show when={!content.loading} fallback={<div>Loading…</div>}>
            <Show
              when={content()?.md || content()?.old}
              fallback={<div class="NoContent fade-in">No transcription provided by source.</div>}
            >
              <Show when={!content().md && content().old}>
                <div class="OldWarning">
                  The following article content is unsourced, in an old formatting, and needs to be rewritten. Any new text added to the page will hide this previous content.
                </div>
              </Show>
              <div class="fade-in" innerHTML={marked.parse(content().md || content().old)} />
            </Show>
          </Show>
        </div>
        <Citations citations={meta.citations} />
        <ArticleTags folderID={meta.folderID}/>
      <ArticleContributors folderID={meta.folderID}/>
      </div>
    </>
  );
}

export async function renderPhotoCompact(meta) {
  const { link, dates, views } = await loadCardData(meta);
  return (
    <div class="PhotoCompact fade-in">
      <a href={getFolderPath(link)} class="PhotoCompactImage">
        <img alt={meta.title} loading="lazy" src={`/content/${link}/photo.avif`} />
      </a>
      <div class="PhotoCompactDate"><strong>{dates}</strong> 👁 {views || 0}</div>
    </div>
  );
}

export async function renderPhotoList(meta) {
  const link = meta.folderID ?? await fetchFolderIDFromTitle(meta.title);
  return (
    <div class="PhotoListItem fade-in">
      <a href={getFolderPath(link)}>
        <img alt={meta.title} loading="lazy" class="PhotoListImg" src={`/content/${link}/photo.avif`} />
      </a>
    </div>
  );
}

export function renderCompact(meta, words = []) {
  switch ((meta.type || '').toLowerCase()) {
    case 'photos':
      return renderPhotoCompact(meta);
    default:
      return renderStandardCompact(meta, words);
  }
}

export function renderList(meta, words = []) {
  switch ((meta.type || '').toLowerCase()) {
    case 'photos':
      return renderPhotoList(meta);
    default:
      return renderStandardList(meta, words);
  }
}

export function renderPhotoArticle(meta) {
  const [photo] = createResource(() => fetchThumbnailWLinkToArticle(meta));

  const [content] = createResource(async () => {
    const id = meta.folderID ?? await fetchFolderIDFromTitle(meta.title?.trim());
    const [md, old] = await Promise.all([
      fetchContent(id).catch(() => ''),
      fetchOld(id).catch(() => ''),
    ]);
    return {
      md: await resolveBracketLinks(md),
      old: await resolveBracketLinks(old),
    };
  });

  return (
    <>
      <h1 class="article-title">{meta.title}</h1>
      <ArticleMetaLine meta={meta} />
      <EditPageButton folderID={meta.folderID} />
      <div class="ArticleBody type-photo">
        <div class="ArticlePhoto fade-in type-photo">
          <Show when={!photo.loading && photo()}>{photo()}</Show>
        </div>
        <div class="content fade-in type-photo">
          <h2>Image Description</h2>
          <Show when={!content.loading} fallback={<div>Loading…</div>}>
            <Show
              when={content()?.md || content()?.old}
              fallback={<div class="NoContent fade-in">No description provided. Help write one for accessibility.</div>}
            >
              <Show when={!content().md && content().old}>
                <div class="OldWarning">
                  The following article content is unsourced, in an old formatting, and needs to be rewritten. Any new text added to the page will hide this previous content.
                </div>
              </Show>
              <div class="fade-in" innerHTML={marked.parse(content().md || content().old)} />
            </Show>
          </Show>
        </div>
        <Citations citations={meta.citations} />
        <ArticleTags folderID={meta.folderID}/>
      <ArticleContributors folderID={meta.folderID}/>
      </div>
    </>
  );
}

export function renderStandardArticle(meta) {
  const [thumb] = createResource(async () =>
    fetchImage(await fetchFolderIDFromTitle(meta.pageThumbnailFile))
  );

  const [map] = createResource(() => fetchLocationMap(meta));

  const [content] = createResource(async () => {
    const id = meta.folderID ?? await fetchFolderIDFromTitle(meta.title?.trim());
    const [md, old] = await Promise.all([
      fetchContent(id).catch(() => ''),
      fetchOld(id).catch(() => ''),
    ]);
    return {
      md: await resolveBracketLinks(md),
      old: await resolveBracketLinks(old),
    };
  });

  return (
    <>
      <h1 class="article-title">{meta.title}</h1>
      <ArticleMetaLine meta={meta} />
      <ArticleTabs meta={meta}>
      <div class="ArticleBody">
        <Show when={(meta.type || '').toLowerCase() !== 'meta'}>
          <div class="infobox fade-in">
            <div class="infobox-thumbnail">
              <Show when={!thumb.loading && thumb()}>{thumb()}</Show>
            </div>
            <table>
              <tbody>
                <tr>
                  <td><strong>Operated</strong></td>
                  <td>
                    {convertStartDate(meta.startDate)}<div class="emoji">🚧</div><br />
                    {convertEndDate(meta.endDate)}<div class="emoji">☠️</div>
                  </td>
                </tr>
                <Show when={meta.sqft}>
                  <tr>
                    <td><strong>Floorspace</strong></td>
                    <td>{meta.sqft}ft<sup>2</sup><div class="emoji">📐</div></td>
                  </tr>
                </Show>
              </tbody>
            </table>
            <InfoboxList title="Remodels" items={meta.remodels}>
              {(r) => (
                <li>
                  <strong>{r.n}</strong> ({convertStartDate(r.s)})
                </li>
              )}
            </InfoboxList>

            <InfoboxList title="Stages" items={meta.stages}>
              {(s) => (
                <li>
                  <strong>{s.n}</strong> ({convertStartDate(s.s)} – {convertEndDate(s.e)})
                  <Show when={s.desc}>
                    <div class="infobox-desc">{s.desc}</div>
                  </Show>
                </li>
              )}
            </InfoboxList>

            <InfoboxList title="Franchisees" items={meta.franchisees}>
              {(f) => (
                <li>
                  <strong>{f.n}</strong> ({convertStartDate(f.s)} – {convertEndDate(f.e)})
                </li>
              )}
            </InfoboxList>

            <InfoboxList title="Downloads" items={meta.downloadLinks}>
              {(d) => (
                <li>
                  <a href={d.url} target="_blank" rel="noopener noreferrer">{d.label}</a>
                </li>
              )}
            </InfoboxList>
            <InfoboxList title="Showtape Formats" items={meta.showtapeFormats}>
              {(f) => <li>{f}</li>}
            </InfoboxList>
            <Show when={meta.credits?.length}>
              <div class="infobox-list">
                <strong>Credits:</strong>
                <ul>
                  <For each={meta.credits}>
                    {(c) => <li><strong>{c.role}:</strong> {c.n}</li>}
                  </For>
                </ul>
              </div>
            </Show>
            <Show when={!map.loading && map()}>
              {map()}
            </Show>
          </div>
        </Show>
        <div class="content fade-in">
          <Show when={!content.loading} fallback={<div>Loading…</div>}>
            <Show
              when={content()?.md || content()?.old}
              fallback={<div class="NoContent fade-in">No article content. Come write some!</div>}
            >
              <Show when={!content().md && content().old}>
                <div class="OldWarning">
                  The following article content is unsourced, in an old formatting, and needs to be rewritten. Any new text added to the page will hide this previous content.
                </div>
              </Show>
              <div class="fade-in" innerHTML={marked.parse(content().md || content().old)} />
            </Show>
          </Show>
        </div>
        <Citations citations={meta.citations} />
      </div>
      </ArticleTabs>
      <ArticleTags folderID={meta.folderID}/>
      <ArticleContributors folderID={meta.folderID}/>
    </>
  );
}
