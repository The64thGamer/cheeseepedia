#!/usr/bin/env python3
import builtins, json, os, subprocess, sys, calendar, datetime
from pathlib import Path
import re, shutil, tempfile, html, io, heapq, secrets, string, sqlite3, time, threading
import urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from itertools import zip_longest
from prompt_toolkit import PromptSession
from prompt_toolkit.completion import Completer, Completion
from prompt_toolkit.formatted_text import ANSI
from yt_dlp import YoutubeDL

OFFICIAL_CHANNELS = [
    "@chuckecheese",
    "@fanprograms",
    "@therockafire",
    "@ChuckECheeseArabic",
    "@ChuckECheeseEspañol",
    "@Rockafiremovie",
    "@animdude",
    "@SteelWoolStudios"
]

#This list of channels is not an endorsement of any listed.
#They are simply semi-popular channels that post mostly
#CEC/RAE/animatronic centric videos that are worth tagging
#for pages to use as citations or further exploration by
#the reader. Channels may be added or removed over time.
FAN_CHANNELS = [
    "@ChuckEEntertainment",
    "@dooklarue",
    "@CECMaster",
    "@cecnewjersey7275",
    "@DecayingRobots",
    "@DirtbagSkelly",
    "@NostalgiaCow",
    "@chucke.cheeseworld9357",
    "@chuckecheeseshows",
    "@showbizcec4985",
    "@Big_Chuck_Official",
    "@christhrash9124",
    "@linkgabo1",
    "@chuckaround",
    "@TUXEDOMOUSE_91O",
    "@odysseyofanimatronics",
    "@CECPineville",
    "@TheEnderMineMC",
    "@6FlagsAstroworld",
    "@MattTheFranchize",
    "@PhillipJasper1",
    "@ChuckE.CheesesIllinois",
    "@ChuckECircle",
    "@timmy530",
    "@ceccalifornia",
    "@WF5000",
    "@CECFanOffical",
    "@Rockafirecheese",
    "@bvnbun",
    "@ShowbizStriker",
    "@Cheezyfacts",
    "@PizzaTimeTheatre1977",
    "@gizmo.archive",
    "@fastpassfacts",
    "@ShowSelectorAudio",
    "@CECNewYork",
    "@RetroPizzaFan",
    "@brianhagan",
    "@FreddyTrap",
    "@Park_Relics",
    "@spcom",
    "@RyderReviewsEverything",
    "@SmittysSuperService",
    "@CircusShowplace",
    "@NativeNew_Yorker",
    "@chattychucke5535",
    "@sptweb",
    "@GSully",
    "@rockafireexplosionforever5792",
    "@pizzacam",
    "@Pizzacam3",
    "@showbizaudio",
    "@coastline_craze",
    "@NintendoCraft28",
    "@TheTNTMuffin",
    "@setsstreetseats",
    "@LiamsExplorations",
    "@conceptcheeseentertainment",
    "@CEtalkshow",
    "@ManAndDogFan",
    "@TayJayProductions",
    "@CECFlorida",
    "@michael-armenta",
    "@ShowbizPizzaPlaceAnimatronics",
    "@circuspizzafan",
    "@CECWorld",
    "@showbizpizza",
    "@showbizpizzacom",
    "@ThatColumbusGuyy",
    "@connorleschinsky",
    "@JalenCEC",
    "@chimeramanticore",
    "@RetrofittedReality",
    "@RockafireAudio",
    "@kidmagineer",
    "@cycl0ne",
    "@PasqAnimatronics",
    "@BullFrogsBanjo",
    "@funtownfollies6313",
    "@ItzaRob",
    "@WatootsiJenkins",
    "@LoganCarreiro",
    "@GallaRM",
    "@animatronicswarehouse",
    "@anthonysadventures1977",
    "@CECPizzaMunch",
    "@arcade_wizard",
    "@Outerlimitsgameplay",
    "@cecbros.2335",
    "@mmbbca3268",
    "@CECWestCoast",
    "@ShowbizSouth",
    "@TheRadicalZoneSPT",
    "@cecroadshows6449",
    "@cheesecrawl",
    "@cecadventures",
    "@CASAnimatronics",
    "@tylershannon4945",
    "@Dmanswish",
    "@premationstation",
    "@hallsofvallhalla",
    "@Cec.ptt45",
    "@JonnyBlox"
]

IMPLIED_TAGS = {
    "Billy Bob (Animatronic)": ["Billy Bob","Creative Engineering","Rock-afire Explosion"],
    "Mini Billy Bob (Animatronic)": ["Mini Billy Bob","Billy Bob","Creative Engineering","Rock-afire Explosion"],
    "Uncle Klunk (Animatronic)": ["Uncle Klunk","Creative Engineering","Rock-afire Explosion"],
    "Looney Bird / Pizzacam (Animatronic)": ["Looney Bird","Creative Engineering","Rock-afire Explosion"],
    "Choo-Choo / Munch Jr. (Animatronic)": ["Choo Choo","Creative Engineering","Rock-afire Explosion"],
    "Antioch (Animatronic)": ["Antioch","Creative Engineering","Rock-afire Explosion"],
    "Billy Bob (Mijjin)": ["Billy Bob","Creative Engineering","New Rock-afire Explosion"],
    "Sun / Building (Animatronic)": ["Sun","Creative Engineering","Rock-afire Explosion"],
    "Dook Larue (Mijjin)": ["Dook Larue","Creative Engineering","New Rock-afire Explosion"],
    "Fatz Geronimo (Mijjin)": ["Fatz Geronimo","Creative Engineering","New Rock-afire Explosion"],
    "Mijjinator (Mijjin)": ["Mijjinator","Creative Engineering","New Rock-afire Explosion"],
    "Moon (Animatronic)": ["Moon","Creative Engineering","Rock-afire Explosion"],
    "Looney Bird Labratory (Mijjin)": ["Looney Bird","Creative Engineering","New Rock-afire Explosion"],
    "Beach Bear (Mijjin)": ["Beach Bear","Creative Engineering","New Rock-afire Explosion"],
    "Looney Bird Interactive (Mijjin)": ["Looney Bird","Creative Engineering","New Rock-afire Explosion"],
    "Looney Bird Window (Mijjin)": ["Looney Bird","Creative Engineering","New Rock-afire Explosion"],
    "Mitzi Mozzarella (Mijjin)": ["Mitzi Mozzarella","Creative Engineering","New Rock-afire Explosion"],
    "Billy Bob (Early Mijjin)": ["Billy Bob","Creative Engineering","New Rock-afire Explosion"],
    "Beach Bear / Jasper T. Jowls (Animatronic)": ["Beach Bear","Creative Engineering","Rock-afire Explosion"],
    "Rolfe Dewolfe & Earl Schmerle / Chuck E. Cheese (Animatronic)": ["Rolfe Dewolfe","Earl Schmerle","Creative Engineering","Rock-afire Explosion"],
    "Dook Larue / Pasqually (Animatronic)": ["Dook Larue","Creative Engineering","Rock-afire Explosion"],
    "Fatz Geronimo / Mr. Munch (Animatronic)": ["Fatz Geronimo","Creative Engineering","Rock-afire Explosion"],
    "Yogi Bear (Animatronic)": ["ShowBiz Pizza Place","Creative Engineering","Rock-afire Explosion"],
    "2nd Generation Beach Bear Prototype (Animatronic)": ["Beach Bear","Creative Engineering","Rock-afire Explosion"],
    "Click / Murray D. Bird (Animatronic)": ["Click / Murray D. Bird","Creative Engineering","Rock-afire Explosion"],
    "Statue of Liberty (Animatronic)": ["ShowBiz Pizza Place","Classic Stage","Creative Engineering","Rock-afire Explosion"],
    "Mitzi Mozzarella / Helen Henny (Animatronic)": ["Mitzi Mozzarella","Creative Engineering","Rock-afire Explosion"],
    "AAM Chuck E. Cheese (Animatronic)": ["Chuck E. Cheese's","Chuck E. Cheese","Animation World","Awesome Adventure Machine"],
    "Winchester Crusty the Cat V2 (Animatronic)": ["Crusty the Cat","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Crusty the Cat V1 (Animatronic)": ["Crusty the Cat","Pizza Time Theatre","Fantasy Forest"],
    "Chuck E. Cheese Proof of Concept Prototype (Animatronic)":["Chuck E. Cheese","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Chuck E. Cheese V1 (Animatronic)":["Chuck E. Cheese","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Chuck E. Cheese V2 (Animatronic)":["Chuck E. Cheese","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Jasper T. Jowls (Animatronic)":["Jasper T. Jowls","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Jasper T. Jowls (Animatronic)":["Jasper T. Jowls","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Pasqually (Animatronic)":["Pasqually","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Pasqually (Animatronic)":["Pasqually","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Helen Henny (Animatronic)":["Helen Henny","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Helen Henny (Animatronic)":["Helen Henny","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Foxy Colleen (Animatronic)":["Foxy Colleen","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Madam Oink (Animatronic)":["Madame Oink","Pizza Time Theatre","Fantasy Forest"],
    "Winchester Warblettes (Animatronic)":["Warblettes","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Mopsey Sisters (Animatronic)":["Mopsey Sisters","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Dolli Dimples (Animatronic)":["Dolli Dimples","Pizza Time Theatre","Fantasy Forest"],
    "Kooser Chuck E. Cheese (Animatronic)":["Chuck E. Cheese","Pizza Time Theatre","Fantasy Forest"],
    "Chuck E. Cheese 16m (Animatronic)": ["Chuck E. Cheese","Chuck E. Cheese's","Studio C"],
    "Chuck E. Cheese 32m (Animatronic)": ["Chuck E. Cheese","Chuck E. Cheese's","Studio C"],
    "Chuck E. Cheese 32/16m Hybrid (Animatronic)": ["Chuck E. Cheese","Chuck E. Cheese's","Studio C"],
    "Chuck E. Cheese (Cyberamic)": ["Chuck E. Cheese","Pizza Time Theatre","Cyberamics"],
    "Guest Star / Helen Henny (Cyberamic)": ["Pizza Time Theatre","Cyberamics"],
    "Mr. Munch (Cyberamic)": ["Mr. Munch","Pizza Time Theatre","Cyberamics"],
    "Pasqually (Cyberamic)": ["Pasqually","Pizza Time Theatre","Cyberamics"],
    "Jasper T. Jowls (Cyberamic)": ["Jasper T. Jowls","Pizza Time Theatre","Cyberamics"],
    "Warblettes (Cyberamic)": ["Warblettes","Pizza Time Theatre","Cyberamics"],
    "Drum Board (Cyberamic)": ["Pizza Time Theatre","Cyberamics"],
    "Clapper Board (Cyberamic)": ["Pizza Time Theatre","Cyberamics"],
    "Flag Wavers (Cyberamic)": ["Pizza Time Theatre","Cyberamics"],
    "Singing Flowers (Cyberamic)": ["Pizza Time Theatre","Cyberamics"],
    "Dolli Dimples (Cabaret)": ["Dolli Dimples","Pizza Time Theatre","Cyberamics"],
    "Artie Antlers (Cabaret)": ["Artie Antlers","Pizza Time Theatre","Cyberamics"],
    "B.B. Bubbles (Cabaret)": ["B.B. Bubbles","Pizza Time Theatre","Cyberamics"],
    "The King / King Kat (Lounge)": ["Pizza Time Theatre","Cyberamics"],
    "Helen Henny (Lounge)": ["Helen Henny", "Pizza Time Theatre","Cyberamics"],
    "Wink (Animatronic)": ["Pizza Time Theatre","Cyberamics"],
    "Cyberamics": ["Pizza Time Theatre"],
    "Concept Unification Stage (3-Stage)": ["Chuck E. Cheese's","Rock-afire Explosion"],
    "Concept Unification Prototype Stage": ["Chuck E. Cheese's","Rock-afire Explosion"],
    "Concept Unification 1-Stage": ["Chuck E. Cheese's","Rock-afire Explosion"],
    "2-Stage": ["Chuck E. Cheese's","Cyberamics"],
    "1-Stage": ["Chuck E. Cheese's","Cyberamics"],
    "Studio C Alpha": ["Chuck E. Cheese's","Studio C"],
    "Studio C Beta": ["Chuck E. Cheese's","Studio C"],
    "Studio C Beta Prototype": ["Chuck E. Cheese's","Studio C"],
    "Studio C Cappa": ["Chuck E. Cheese's","Studio C"],
    "CU Beta 16M": ["Chuck E. Cheese's","Studio C"],
    "Studio C Cappa Prototype": ["Chuck E. Cheese's","Studio C"],
    "Circles of Light": ["Chuck E. Cheese's","Studio C"],
    "Galaxy Stage": ["Chuck E. Cheese's","Studio C"],
    "Star Stage": ["Chuck E. Cheese's","Studio C"],
    "Chuck E. Live Stage (Dance Floor)": ["Chuck E. Cheese's","CEC 2.0 Remodel Program"],
    "Video Wall": ["Chuck E. Cheese's","CEC 2.0 Remodel Program"],
    "Road Stage": ["Chuck E. Cheese's","Cyberamics"],
    "Balcony Stage": ["Pizza Time Theatre","Cyberamics"],
    "Portrait / Shelf Stage": ["Pizza Time Theatre"],
    "Chuck E.'s House (Rocker Stage)": ["Pizza Time Theatre","Cyberamics"],
    "Classic Stage": ["Rock-afire Explosion","Creative Engineering"],
    "ShowBiz Pizza Campground": ["Rock-afire Explosion","Creative Engineering","ShowBiz Pizza Place"],
    "Mini Stage": ["Rock-afire Explosion","Creative Engineering","ShowBiz Pizza Place"],
    "Yogi Bear Stage": ["Rock-afire Explosion","Creative Engineering","ShowBiz Pizza Place"],
    "Magic Stage Prototype": ["Rock-afire Explosion","Creative Engineering","ShowBiz Pizza Place"],
    "Country Stage": ["Rock-afire Explosion","Creative Engineering","ShowBiz Pizza Place"],
    "Bear-A-Dice Stage": ["Rock-afire Explosion","Creative Engineering"],
    "Rock-afire Explosion": ["Creative Engineering"],
    "Peter Piper Pizza 2.0 Remodel Program": ["Peter Piper Pizza"],
    "CEC Adventure World 2.0 Remodel": ["Chuck E. Cheese Adventure World"],
    "Gemini Remodel": ["Chuck E. Cheese's"],
    "CEC 2.0 Remodel Program": ["Chuck E. Cheese's"],
}

CHANNELS = OFFICIAL_CHANNELS + FAN_CHANNELS
OFFICIAL_HANDLES = {h.lower() for h in OFFICIAL_CHANNELS}
CHANNEL_TABS = ["videos"]
OLDEST_FIRST = False
CONTRIBUTOR = "sudo-trans-pony"

CONTENT_DIR = "content"
OUT_TITLE_TO_ID = os.path.join(os.path.dirname(__file__), "..", "compiled-json/titleToFolderIDMap.json")
OUT_ID_TO_TITLE = os.path.join(os.path.dirname(__file__), "..", "compiled-json/folderIDToTitleMap.json")
OUT_MAP_PINS    = os.path.join(os.path.dirname(__file__), "..", "compiled-json/map_pins.json")
OUT_TYPE_TO_IDS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/typeToIDList.json")
OUT_SORT_KEYS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/sortKeys.json")
SORT_EPOCH = 1577836800
DATE_RE = re.compile(r"\d{4}-\d\d-\d\d")
OUT_TAGS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/tags.json")
OUT_ID_TO_TAGS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/folderIDToTags.json")
BODY_FILES = ("content.md", "old.md")
OUT_SEARCH_DB = os.path.join(os.path.dirname(__file__), "..", "compiled-json/search.sqlite")
CHUNK_WORDS = 150
SNIPPET_WORDS = 24
IO_WORKERS = 16
SCAN_BATCH = 2000
HANDLE_WORKERS = 8
TS_TOKEN_RE = re.compile(r"\{(\d+:\d\d(?::\d\d)?)\}$")
MD_LINK_RE = re.compile(r"\[([^\]]*)\]\([^)]*\)")
WIKI_SHORTCODE_RE = re.compile(r"""\{\{<?\s*wiki-link\s+(?:"([^"]+)"|'([^']+)'|([^\s}>]+))[^}]*\}\}""", re.I)
CITE_SHORTCODE_RE = re.compile(r"\{\{<?\s*cite\s[^}]*\}\}", re.I)
URL_RE = re.compile(r"https?://\S+")
MD_CHARS_RE = re.compile(r"[*_`#>\[\]!|]")
DICT_TAG_FIELDS = ("remodels", "stages", "animatronics", "franchisees", "attractions", "credits")
STRING_TAG_FIELDS = ("tags", "pages", "page")
MEDIA = {"photos", "videos"}
META = {"reviews", "meta", "transcriptions"}
SOCIAL_MEDIA = {"linkedin post", "twitter post", "steam comment"}
NO_TITLE_TAG_TYPES = MEDIA | SOCIAL_MEDIA | {"reviews", "theories"}
BRACKET_TAG_RE = re.compile(r"\[([^\[\]]+)\](?!\()")
STATE_CODE_RE = re.compile(r", ([A-Z]{2})(?= \(|$)")
US_STATES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas", "CA": "California",
    "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware", "DC": "District of Columbia",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho", "IL": "Illinois",
    "IN": "Indiana", "IA": "Iowa", "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana",
    "ME": "Maine", "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma", "OR": "Oregon",
    "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
    "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont", "VA": "Virginia",
    "WA": "Washington", "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
}
COUNTRY_ALIASES = {"U.A.E.": "United Arab Emirates", "UAE": "United Arab Emirates"}
COUNTRIES = [
    "Argentina", "Australia", "Bahamas", "Bahrain", "Bolivia", "Brazil", "Canada", "Chile",
    "China", "Colombia", "Costa Rica", "Dominican Republic", "Ecuador", "Egypt", "El Salvador",
    "Guatemala", "Honduras", "Hong Kong", "India", "Indonesia", "Jamaica", "Japan", "Jordan",
    "Kuwait", "Lebanon", "Malaysia", "Mexico", "Nicaragua", "Oman", "Pakistan", "Panama",
    "Paraguay", "Peru", "Philippines", "Portugal", "Puerto Rico", "Qatar", "Saudi Arabia",
    "Singapore", "South Korea", "Spain", "Taiwan", "Thailand", "Trinidad and Tobago", "Turkey",
    "United Arab Emirates", "United Kingdom", "Uruguay", "Venezuela",
]
COUNTRY_NAMES = {c.lower(): c for c in COUNTRIES}
COUNTRY_NAMES.update({a.lower(): c for a, c in COUNTRY_ALIASES.items()})
COUNTRY_RE = re.compile(
    r"(?<![A-Za-z])(" + "|".join(re.escape(k) for k in sorted(COUNTRY_NAMES, key=len, reverse=True)) + r")(?![A-Za-z])",
    re.I,
)

YT_CITATION_HOSTS = {
    "youtu.be",
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "music.youtube.com",
}
OUT_RECENT_FAN_VIDEOS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/recentfanvideos.json")
OUT_RECENT_OFFICIAL_VIDEOS = os.path.join(os.path.dirname(__file__), "..", "compiled-json/recentofficialvideos.json")
RECENT_VIDEOS_COUNT = 15
OUT_ANNIVERSARIES = os.path.join(os.path.dirname(__file__), "..", "compiled-json/anniversaries.json")
ANNIVERSARY_EXCLUDE_TYPES = MEDIA | META | SOCIAL_MEDIA | {"user", "theories"}
COMPILED_DIR = os.path.join(os.path.dirname(__file__), "..", "compiled-json")
AVATAR_DIR = os.path.join(COMPILED_DIR, "avatars")
NEWS_IMG_DIR = os.path.join(COMPILED_DIR, "images")
NEWS_IMG_URL = "/viewers/cep-solid/compiled-json/images"
BACKGROUND_DIR = os.path.join(COMPILED_DIR, "backgrounds")
OUT_CONTRIBUTORS = os.path.join(COMPILED_DIR, "contributors.json")
OUT_USER_PROFILES = os.path.join(COMPILED_DIR, "userProfiles.json")
PROFILE_TTL_HOURS = 24
PROFILE_REFRESH_MAX = 200
BIO_PREVIEW_CHARS = 200
OUT_STATS = os.path.join(COMPILED_DIR, "ExtraStatistics.json")
OUT_INVENTORY = os.path.join(COMPILED_DIR, "InventoryIndex.json")
INVENTORY_FIELDS = ("stages", "remodels", "animatronics", "attractions", "fixtures", "walkarounds")
INVENTORY_DETAIL_KEYS = ("s", "e", "l", "desc", "st")
OUT_NEWS = os.path.join(COMPILED_DIR, "DiscourseNews.json")
OUT_RECENT_TOPICS = os.path.join(COMPILED_DIR, "DiscourseRecent.json")
DISCOURSE = "https://forum.cheeseepedia.org"
NEWS_CATEGORY_ID = 5
NEWS_URL = f"{DISCOURSE}/c/news/{NEWS_CATEGORY_ID}/l/latest.json?order=created"
LATEST_URL = f"{DISCOURSE}/latest.json?order=created"
DISCOURSE_API_KEY = (os.environ.get("DISCOURSE_API_KEY") or "").strip()
DISCOURSE_API_USER = (os.environ.get("DISCOURSE_API_USERNAME") or "system").strip()
DISCOURSE_HEADERS = {"User-Agent": "Mozilla/5.0"}
PUBLIC_HEADERS = {"User-Agent": "Mozilla/5.0"}
if DISCOURSE_API_KEY:
    DISCOURSE_HEADERS["Api-Key"] = DISCOURSE_API_KEY
    DISCOURSE_HEADERS["Api-Username"] = DISCOURSE_API_USER
DISCOURSE_MIN_INTERVAL = 1.1
PUBLIC_MIN_INTERVAL = 0.35
_throttle_lock = threading.Lock()
_next_slot = {False: 0.0, True: 0.0}
BADGE_TIERS = [
    (1000, 123), (750, 122), (400, 121), (300, 120), (150, 119), (100, 118), (75, 117),
    (50, 116), (25, 115), (10, 114), (5, 113), (2, 112), (1, 111),
]
THUMB_FIELD = "pageThumbnailVideo"
THUMB_FILE_FIELD = "pageThumbnailFile"
TAGGED_BY_TYPES = MEDIA | SOCIAL_MEDIA | {"reviews", "transcriptions"}
OUT_TAGGED_BY = os.path.join(os.path.dirname(__file__), "..", "compiled-json/taggedByIDs.json")
THUMB_CANDIDATES = ["maxresdefault", "sddefault", "hqdefault", "mqdefault", "default"]
PHOTO_SIM_BITS = 9
PHOTO_HASH_CACHE = os.path.join(os.path.dirname(__file__), "..", "compiled-json/photo_hashes.json")
OUT_REJECTED = os.path.join(os.path.dirname(__file__), "..", "permanent-json/rejected_videos.json")
OUT_FAILED_THUMBS = os.path.join(os.path.dirname(__file__), "..", "permanent-json/failed_thumbnails.json")
ID_ALPHABET = string.ascii_lowercase + string.digits
PREFETCH = 3
MAX_SUGGESTIONS = 8
NO_BODY_TAG_TYPES = (SOCIAL_MEDIA - {"steam comment"}) | {"videos", "transcriptions"}
TAG_OPEN = "Open/Operating/In Production"
TAG_CLOSED = "Closed/Shut Down/Production Stopped"

USE_COLOR = sys.stdout.isatty() and "NO_COLOR" not in os.environ
if USE_COLOR and os.name == "nt":
    os.system("")
YT_SHORT_PATH_RE = re.compile(r"^/(shorts|embed|live)/([^/]+)")
OUT_CITATION_LINKS = os.path.join(COMPILED_DIR, "citation_links.json")
OUT_DOWNLOAD_LINKS = os.path.join(COMPILED_DIR, "download_links.json")
OUT_FAVICON_FAILED = os.path.join(COMPILED_DIR, "citation_favicons_failed.json")
FAVICON_DIR = os.path.join(COMPILED_DIR, "favicons")
FAVICON_HEADERS = {"User-Agent": "Mozilla/5.0"}



def color(text, code):
    return f"\033[{code}m{text}\033[0m" if USE_COLOR else text


def green(t): return color(t, "32")
def yellow(t): return color(t, "33")
def red(t): return color(t, "31")
def cyan(t): return color(t, "36")
def dim(t): return color(t, "2")
def bold(t): return color(t, "1")


BAR_WIDTH = 30
LOAD_SHARE = 50
PROGRESS_INTERVAL = 0.5
progress = {"percent": 0, "label": "", "shown": False}
print_lock = threading.RLock()


def clear_bar():
    with print_lock:
        if progress["shown"]:
            sys.stdout.write("\r\033[K")
            sys.stdout.flush()
            progress["shown"] = False


def draw_bar():
    with print_lock:
        if not USE_COLOR or not progress["label"]:
            return
        percent = progress["percent"]
        filled = percent * BAR_WIDTH // 100
        sys.stdout.write(f"\r[{green('#' * filled)}{dim('-' * (BAR_WIDTH - filled))}] {bold(f'{percent:3d}%')} {progress['label']}\033[K")
        sys.stdout.flush()
        progress["shown"] = True


def print(*args, **kwargs):
    with print_lock:
        clear_bar()
        builtins.print(*args, **kwargs)
        if kwargs.get("end", "\n") == "\n":
            draw_bar()


def set_label(label):
    with print_lock:
        clear_bar()
        progress["label"] = label
        draw_bar()


def step(label, percent):
    progress["percent"] = percent
    set_label(label)


def finish_progress():
    step("Done", 100)
    if progress["shown"]:
        builtins.print()
    progress.update(label="", shown=False)


def change(verb, folder, detail="", tint=green):
    print(f"{tint(verb.ljust(10))} {cyan(folder)}  {detail}".rstrip())


def tally(*pairs):
    return "  ".join(f"{bold(f'{n:,}')} {dim(label)}" for n, label in pairs)


REMODEL_PIN_MAP = {
    "PTT Standard Layout": "0",
    "SPP Standard Layout": "1",
    "CEC 2.0 Remodel Program": "2",
    "CEC 2000's Remodel Program": "3",
    "SPT 1990's Remodel Program": "4",
    "Discovery Zone Standard Layout": "5",
    "Peter Piper Pizza 2.0 Remodel Program": "6",
    "Fun Spot Arcade Standard Layout": "7",
    "Charlie Cheese's Standard Layout": "8",
    "CEC Adventure World 2.0 Remodel": "9",
    "Chuck E. Mouse's Pizza Paradise (出奇老鼠薄餅樂園) Standard Layout": "a",
    "2025 Chuck's Arcade Remodel": "b",
}
OTHER_PIN = "c"
SPT80S_PTT_PIN = "d"
SPT80S_SPP_PIN = "e"
PTT_PIN = REMODEL_PIN_MAP["PTT Standard Layout"]
SPP_PIN = REMODEL_PIN_MAP["SPP Standard Layout"]
TRACKED_REMODELS = set(REMODEL_PIN_MAP.keys()) | {
    "SPT 1980's Remodel Program",
    "Concept Unification",
}


def ask(question):
    clear_bar()
    try:
        return input(yellow(f"{question} [y/N] ")).strip().lower() in ("y", "yes")
    except EOFError:
        return False


def main():
    if ask("Add New Fandom Videos"):
        add_fandom_videos()
        process_video_articles()
    if ask("Scan for duplicate articles"):
        dedupe_videos()
        dedupe_photos()
    if ask("Tag video articles by title"):
        tag_videos_by_title()

    step("Loading articles", 0)
    search_db = new_search_db()
    articles, indexed, rows = load_articles(search_db)
    write_search_db(search_db, indexed, rows)
    copy_search_worker()
    step("Channel handles", 50)
    fill_video_channel_handles(articles)

    step("Checking for Forced Tags", 55)
    apply_implied_tags(articles)

    step("Building indexes", 60)
    sync_youtube_citation_pages(articles)
    title_to_id = build_title_to_id_map(articles)
    id_to_title = build_id_to_title_map(title_to_id)
    type_to_ids = build_type_to_ids(articles)

    force_image_thumbnails(articles)
    sort_keys = build_sort_keys(articles)
    write_json(sort_keys, OUT_SORT_KEYS)
    tags, id_tags = build_tags(articles)
    tagged_by = build_tagged_by(tags, articles)
    build_citation_favicons(articles)
    write_json(tagged_by, OUT_TAGGED_BY)
    write_json(tags, OUT_TAGS)
    write_json(id_tags, OUT_ID_TO_TAGS)
    write_json(type_to_ids, OUT_TYPE_TO_IDS)
    write_json(title_to_id, OUT_TITLE_TO_ID)
    write_json(id_to_title, OUT_ID_TO_TITLE)
    recent_fan = build_recent_videos(articles, False)
    recent_official = build_recent_videos(articles, True)
    write_json(recent_fan, OUT_RECENT_FAN_VIDEOS)
    write_json(recent_official, OUT_RECENT_OFFICIAL_VIDEOS)
    anniversaries = build_anniversaries(articles)
    write_json(anniversaries, OUT_ANNIVERSARIES)
    inventory = build_inventory_index(articles)
    write_json(inventory, OUT_INVENTORY)
    stats = build_stats(articles, len(tags))
    write_json(stats, OUT_STATS)

    print(f"{green('Indexed'.ljust(10))} " + tally((stats["photos"], "photos"), (stats["videos"], "videos"), (stats["social"], "social posts"), (stats["articles"], "other")))
    print(" " * 11 + tally((stats["tags"], "tags"), (stats["contributors"], "contributors"), (len(sort_keys), "total pages")))

    step("Discourse", 70)
    pull_discourse(articles)
    step("Map pins", 80)
    build_map_pins(articles)

    step("Site build", 90)
    run_solid_build()
    finish_progress()


def read_file(path, encoding="utf-8"):
    try:
        with open(path, encoding=encoding) as f:
            return f.read(), os.fstat(f.fileno()).st_mtime
    except (OSError, ValueError):
        return None, 0


def file_time(path):
    try:
        return os.stat(path).st_mtime
    except OSError:
        return 0

def ask_video_tags(session, completer, tag_lookup):
    selected = []
    while True:
        clear_bar()
        text = session.prompt(
            ANSI(yellow(f"tag {len(selected) + 1}> ")),
            completer=completer,
            complete_while_typing=True,
        ).strip()
        if not text:
            return selected
        if text == "/undo":
            if selected:
                print(dim(f"  Removed: {selected.pop()}"))
            continue
        if text == "/cancel":
            return []
        tag = text[1:].strip() if text.startswith("!") else tag_lookup.get(text.lower())
        if not tag:
            print(red("  No matching title. Pick a suggestion, or prefix with ! to force it."))
            continue
        if any(t.lower() == tag.lower() for t in selected):
            print(yellow("  Already queued."))
            continue
        selected.append(tag)
        print(green("  Queued: " + " | ".join(selected)))


def tag_videos_by_title():
    if not Path(CONTENT_DIR).is_dir():
        print(red(f"Content dir '{CONTENT_DIR}' not found"), file=sys.stderr)
        return

    videos = []
    for folder in sorted(Path(CONTENT_DIR).iterdir()):
        meta_path = folder / "meta.json"
        if not folder.is_dir() or not meta_path.exists():
            continue
        meta = read_meta(folder)
        if not meta or (meta.get("type") or "").strip().lower() != "videos":
            continue
        raw = meta_path.read_text(encoding="utf-8-sig")
        indent = 2 if "\n" in raw.strip() else None
        title = meta.get("title") if isinstance(meta.get("title"), str) else ""
        videos.append({
            "id": folder.name,
            "folder": folder,
            "meta": meta,
            "indent": indent,
            "mtime": file_time(meta_path),
            "title": title,
        })

    print(f"{green('Loaded'.ljust(10))} {tally((len(videos), 'video articles'))}")

    site_titles, _, media_titles, site_dates = load_site_data()
    tag_titles = sorted(
        t for t in site_titles
        if not re.match(r"https?://", t, re.I)
        and not t.lower().endswith(".avif")
        and t not in media_titles
    )
    tag_lookup = {t.lower(): t for t in tag_titles}
    completer = TagCompleter(tag_titles, site_dates)
    session = PromptSession()
    session_updated = []

    while True:
        clear_bar()
        try:
            query = session.prompt(
                ANSI(yellow("\nTitle search (e.g. September 2012, empty or /quit to exit)> "))
            ).strip()
        except (KeyboardInterrupt, EOFError):
            print(yellow("\nExiting."))
            break

        if not query or query.lower() in ("/quit", "/exit"):
            break

        q = query.lower()
        matches = [v for v in videos if q in v["title"].lower()]
        if not matches:
            print(yellow(f"No video articles matched '{query}'."))
            continue

        print(f"\n{bold('Matches')}  {tally((len(matches), 'articles'))}")
        for v in matches:
            cur_tags = v["meta"].get("tags") or []
            tag_str = dim(f"[{', '.join(str(t) for t in cur_tags)}]") if cur_tags else dim("[no tags]")
            print(f"  {cyan(v['id'])}  {v['title']}  {tag_str}")

        print(dim("\nEnter tags to add (empty line = apply, /undo, /cancel, !TagName = force):"))
        try:
            tags_to_add = ask_video_tags(session, completer, tag_lookup)
        except (KeyboardInterrupt, EOFError):
            print(yellow("\nCancelled current search."))
            continue

        if not tags_to_add:
            print(yellow("No tags selected, nothing updated."))
            continue

        updated = []
        for v in matches:
            meta = v["meta"]
            tags = meta.get("tags")
            if not isinstance(tags, list):
                tags = []
            seen = {str(t).strip().lower() for t in tags}
            added = []
            for t in tags_to_add:
                if t.strip().lower() not in seen:
                    tags.append(t)
                    seen.add(t.strip().lower())
                    added.append(t)
            if not added:
                continue
            meta["tags"] = tags
            write_meta(v)
            updated.append((v["id"], v["title"], added))
            change("Tagged", v["id"], f"{v['title']}  {green('+ ' + ', '.join(added))}")

        session_updated.extend(updated)
        print(f"\n{green('Updated'.ljust(10))} {tally((len(updated), 'articles'))}")
        for folder_id, title, added in updated:
            print(f"  {cyan(folder_id)}  {bold(title)}  {dim('(' + ', '.join(added) + ')')}")

    print(f"\n{green('Session'.ljust(10))} {tally((len(session_updated), 'articles updated'))}")
    for folder_id, title, added in session_updated:
        print(f"  {cyan(folder_id)}  {bold(title)}  {dim('(' + ', '.join(added) + ')')}")


def read_article(name):
    folder = Path(CONTENT_DIR) / name
    raw, meta_stamp = read_file(folder / "meta.json", "utf-8-sig")
    meta = {}
    if raw is not None:
        try:
            meta = json.loads(raw)
        except Exception:
            pass
    if not isinstance(meta, dict):
        meta = {}
    indent = 2 if raw is not None and "\n" in raw.strip() else None

    text, text_stamp = read_file(folder / "content.md")
    if text is not None and "\\" in text:
        text = text.replace("\\", "")
        (folder / "content.md").write_text(text, encoding="utf-8")
        text_stamp = time.time()
        change("Cleaned", name, dim("removed backslashes"), yellow)

    old_path = folder / "old.md"
    if text and text.strip():
        body, old_stamp = text, file_time(old_path)
    else:
        old, old_stamp = read_file(old_path)
        body = old if old and old.strip() else ""

    kind = (meta.get("type") or "").strip().lower()
    article = {
        "id": name,
        "folder": folder,
        "meta": meta,
        "kind": kind,
        "indent": indent,
        "mtime": max(meta_stamp, text_stamp, old_stamp),
        "body_tags": extract_body_tags(body) if body and kind not in NO_BODY_TAG_TYPES else [],
    }
    return article, list(chunk_body(body)) if body else []


def load_articles(con):
    with os.scandir(CONTENT_DIR) as it:
        names = sorted(e.name for e in it if e.is_dir())
    articles, indexed, rows = [], 0, 0
    loaded, last_update = 0, time.monotonic()
    with ThreadPoolExecutor(max_workers=IO_WORKERS) as executor:
        for start in range(0, len(names), SCAN_BATCH):
            for article, chunks in executor.map(read_article, names[start:start + SCAN_BATCH]):
                loaded += 1
                if time.monotonic() - last_update >= PROGRESS_INTERVAL:
                    progress["percent"] = loaded * LOAD_SHARE // len(names)
                    draw_bar()
                    last_update = time.monotonic()
                if article["meta"]:
                    articles.append(article)
                if chunks:
                    con.executemany(
                        "INSERT INTO chunks(text, folder, ts) VALUES (?, ?, ?)",
                        [(text, article["id"], ts) for text, ts in chunks],
                    )
                    indexed += 1
                    rows += len(chunks)
    unread = len(names) - len(articles)
    print(f"{green('Scanned'.ljust(10))} {tally((len(names), 'folders'))}" + (f"  {yellow(f'{unread} without readable meta')}" if unread else ""))
    return articles, indexed, rows


def write_meta(article):
    path = article["folder"] / "meta.json"
    path.write_text(json.dumps(article["meta"], ensure_ascii=False, indent=article["indent"]), encoding="utf-8")
    article["mtime"] = time.time()


def write_bytes(data, path):
    try:
        if os.path.getsize(path) == len(data):
            with open(path, "rb") as f:
                if f.read() == data:
                    return False
    except OSError:
        pass
    with open(path, "wb") as f:
        f.write(data)
    return True


def build_title_to_id_map(articles):
    index = {}
    for a in articles:
        title = a["meta"].get('title')
        t = title.strip() if isinstance(title, str) else ''
        if t:
            index[t] = a["id"]
    return index


def build_type_to_ids(articles):
    by_type = {}
    for a in articles:
        if a["kind"]:
            by_type.setdefault(a["kind"], []).append(a["id"])

    for ids in by_type.values():
        ids.sort()
    return dict(sorted(by_type.items()))

def build_sort_keys(articles):
    keys = {}
    for a in articles:
        date = a["meta"].get('startDate') or ''
        start = int(date.replace('-', '')) if DATE_RE.fullmatch(date) and not date.startswith('0000') else 0
        keys[a["id"]] = [start, max(0, int((a["mtime"] - SORT_EPOCH) // 3600))]
    return keys


def clean_for_search(body):
    s = body.replace("\u2019", "'").replace("\u2018", "'")
    s = CITE_SHORTCODE_RE.sub(" ", s)
    s = WIKI_SHORTCODE_RE.sub(lambda m: m.group(1) or m.group(2) or m.group(3) or "", s)
    s = MD_LINK_RE.sub(r"\1", s)
    s = URL_RE.sub(" ", s)
    return MD_CHARS_RE.sub(" ", s)


def chunk_body(body):
    ts, chunk_ts, words = "", "", []
    for tok in clean_for_search(body).split():
        if tok[-1] == "}":
            m = TS_TOKEN_RE.match(tok)
            if m:
                ts = m.group(1)
                continue
        if not words:
            chunk_ts = ts
        words.append(tok)
        if len(words) >= CHUNK_WORDS:
            yield " ".join(words), chunk_ts
            words = []
    if words:
        yield " ".join(words), chunk_ts


def new_search_db():
    con = sqlite3.connect(":memory:")
    con.execute("PRAGMA page_size=1024")
    con.execute("PRAGMA temp_store=MEMORY")
    con.execute(
        "CREATE VIRTUAL TABLE chunks USING fts5("
        "text, folder UNINDEXED, ts UNINDEXED, "
        "tokenize=\"unicode61 remove_diacritics 2 tokenchars ''''\", columnsize=0)"
    )
    return con


def write_search_db(con, articles, rows):
    con.execute("INSERT INTO chunks(chunks) VALUES ('optimize')")
    con.commit()
    con.execute("VACUUM")
    data = con.serialize()
    con.close()
    os.makedirs(os.path.dirname(OUT_SEARCH_DB), exist_ok=True)
    write_bytes(data, OUT_SEARCH_DB)


def copy_search_worker():
    here = Path(__file__).resolve().parent
    dists = [p / "node_modules" / "sql.js-httpvfs" / "dist" for p in [here, *here.parents]]
    dist = next((d for d in dists if d.is_dir()), None)
    if dist is None:
        print(red("sql.js-httpvfs not found in any node_modules above this script. Run: npm install sql.js-httpvfs"), file=sys.stderr)
        return
    out_dir = Path(os.path.dirname(OUT_SEARCH_DB))
    for name in ("sqlite.worker.js", "sql-wasm.wasm"):
        src = dist / name
        if not src.exists():
            print(red(f"Missing {src}"), file=sys.stderr)
            return
        write_bytes(src.read_bytes(), out_dir / name)


def fts_query(text):
    text = text.replace("\u2019", "'").replace("\u2018", "'")
    parts = [(m.group(1) or m.group(2)).replace('"', '') for m in re.finditer(r'"([^"]*)"|(\S+)', text)]
    return " ".join(f'"{p}"' for p in parts if p.strip())


def search_text(query, limit=50):
    query = fts_query(query)
    if not query:
        return []
    con = sqlite3.connect(OUT_SEARCH_DB)
    try:
        return con.execute(
            "SELECT folder, ts, found, score FROM ("
            "SELECT folder, ts, found, score, ROW_NUMBER() OVER (PARTITION BY folder ORDER BY score) AS rn FROM ("
            "SELECT folder, ts, snippet(chunks, 0, '<mark>', '</mark>', '…', ?) AS found, bm25(chunks) AS score "
            "FROM chunks WHERE chunks MATCH ?)) WHERE rn = 1 ORDER BY score LIMIT ?",
            (SNIPPET_WORDS, query, limit),
        ).fetchall()
    finally:
        con.close()


def tag_name(val):
    if isinstance(val, dict):
        return str(val.get('n', '')).strip()
    return str(val).split('|', 1)[0].strip()


def location_tags(title):
    state = STATE_CODE_RE.search(title)
    if state and state.group(1) in US_STATES:
        return [US_STATES[state.group(1)], "United States"]
    country = COUNTRY_RE.search(title)
    if country:
        return [COUNTRY_NAMES[country.group(1).lower()]]
    return []


def extract_meta_tags(fm):
    tags, seen = [], set()

    def push(v):
        v = str(v).strip()
        if v and v.lower() not in seen:
            seen.add(v.lower())
            tags.append(v)

    for field in DICT_TAG_FIELDS:
        for item in (fm.get(field) or []):
            push(tag_name(item))
    for field in STRING_TAG_FIELDS:
        val = fm.get(field)
        if not val:
            continue
        for item in (val if isinstance(val, list) else [val]):
            push(tag_name(item))
    push(fm.get('videoChannelHandle') or '')
    push(fm.get('type', ''))
    if (fm.get('type', '') or '').strip().lower() not in NO_TITLE_TAG_TYPES:
        push(fm.get('title', ''))
    if (fm.get('type', '') or '').strip().lower() == 'locations':
        for t in location_tags(fm.get('title', '') or ''):
            push(t)
    date = fm.get('startDate', '') or ''
    year = date.split('-')[0] if date != '0000-00-00' else ''
    push(year if year and year != '0000' else 'Unknown Year')
    if (fm.get('type', '') or '').strip().lower() not in NO_TITLE_TAG_TYPES:
        end = (fm.get('endDate') or '').strip()
        if end != '0000-00-00':
            push(TAG_OPEN if not end or end > datetime.date.today().isoformat() else TAG_CLOSED)
    return tags


def extract_body_tags(body):
    out = []
    for m in BRACKET_TAG_RE.finditer(body):
        val = m.group(1).strip()
        if val and not val.isdigit():
            out.append(val)
    return out

def build_tags(articles):
    tag_idx, id_tags, canon = {}, {}, {}
    location_extras = {}
    for a in articles:
        if a["kind"] == 'locations':
            title = (a["meta"].get('title') or '').strip().lower()
            extras = location_tags(a["meta"].get('title') or '')
            if title and extras:
                location_extras[title] = extras
    for a in articles:
        seen = set()
        meta_tags = extract_meta_tags(a["meta"])
        article_tags = meta_tags + a["body_tags"]
        if a["kind"] in MEDIA:
            for tag in meta_tags:
                article_tags += location_extras.get(tag.lower(), [])
        for tag in article_tags:
            key = tag.lower()
            if key in seen:
                continue
            seen.add(key)
            name = canon.setdefault(key, tag)
            tag_idx.setdefault(name, []).append(a["id"])
            id_tags.setdefault(a["id"], []).append(name)
    return tag_idx, id_tags


def force_image_thumbnails(articles):
    first_image = {}
    for a in articles:
        meta = a["meta"]
        if a["kind"] != 'photos':
            continue
        title = (meta.get('title') or '').strip()
        if not title:
            continue
        for field in DICT_TAG_FIELDS + STRING_TAG_FIELDS:
            val = meta.get(field)
            if not val:
                continue
            for item in (val if isinstance(val, list) else [val]):
                name = tag_name(item).lower()
                if name:
                    first_image.setdefault(name, title)

    changed = []
    for a in articles:
        meta = a["meta"]
        title = (meta.get('title') or '').strip()
        if not title or meta.get(THUMB_FILE_FIELD):
            continue
        image = first_image.get(title.lower())
        if not image or image == title:
            continue
        meta[THUMB_FILE_FIELD] = image
        changed.append(a)
        change("Thumbnail", a["id"], dim(image))
    with ThreadPoolExecutor(max_workers=IO_WORKERS) as executor:
        list(executor.map(write_meta, changed))


def build_tagged_by(tags, articles):
    lookup = {name.lower(): ids for name, ids in tags.items()}
    types = {a["id"]: a["kind"] for a in articles}
    titles = {a["id"]: (a["meta"].get('title') or '').strip().lower() for a in articles}
    result = {}
    for folder_id, title in titles.items():
        ids = lookup.get(title, []) if title else []
        matched = [i for i in ids if i != folder_id and types.get(i) in TAGGED_BY_TYPES]
        if matched:
            result[folder_id] = matched
    return result


def is_official(meta):
    handle = urllib.parse.unquote(meta.get('videoChannelHandle') or '').strip().lower()
    return handle in OFFICIAL_HANDLES


def build_recent_videos(articles, official):
    videos = []
    for a in articles:
        if a["kind"] != 'videos':
            continue
        if is_official(a["meta"]) != official:
            continue
        date = a["meta"].get('startDate') or ''
        if not date or date.startswith('0000'):
            continue
        videos.append((date, a["id"]))
    videos.sort(reverse=True)
    return [name for _, name in videos[:RECENT_VIDEOS_COUNT]]


def build_anniversaries(articles):
    days = {}
    for a in articles:
        if a["kind"] in ANNIVERSARY_EXCLUDE_TYPES:
            continue
        for field, slot in (('startDate', 's'), ('endDate', 'e')):
            date = (a["meta"].get(field) or '').strip()
            if not DATE_RE.fullmatch(date) or date.startswith('0000'):
                continue
            _, month, day = date.split('-')
            if month == '00' or day == '00':
                continue
            days.setdefault(f'{month}-{day}', {'s': [], 'e': []})[slot].append((date, a["id"]))
    return {
        key: {slot: [name for _, name in sorted(items)] for slot, items in slots.items()}
        for key, slots in sorted(days.items())
    }


def fetch_channel_handle(vid):
    options = {"quiet": True, "no_warnings": True, "skip_download": True, "ignore_no_formats_error": True}
    try:
        with YoutubeDL(options) as ydl:
            info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
    except Exception as e:
        print(red(f"  Could not read {vid}: {e}"))
        return None
    handle = info.get("uploader_id") or ""
    if not handle.startswith("@"):
        m = re.search(r"/(@[^/?#]+)", info.get("uploader_url") or info.get("channel_url") or "")
        handle = m.group(1) if m else ""
    return urllib.parse.unquote(handle)


def fill_video_channel_handles(articles):
    todo = []
    for a in articles:
        meta = a["meta"]
        if a["kind"] != "videos" or "videoChannelHandle" in meta:
            continue
        vid = youtube_id(find_video_url(meta))
        if vid:
            todo.append((a, vid))
    if not todo:
        return
    with ThreadPoolExecutor(max_workers=HANDLE_WORKERS) as executor:
        for (a, vid), handle in zip(todo, executor.map(fetch_channel_handle, [v for _, v in todo])):
            if handle is None:
                change("Failed", a["id"], dim("no channel handle"), red)
                continue
            a["meta"]["videoChannelHandle"] = handle
            a["indent"] = 2
            write_meta(a)
            change("Handle", a["id"], handle or dim("(none)"))


def build_id_to_title_map(title_to_id):
    return {folder_id: title for title, folder_id in title_to_id.items()}


def write_json(data, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    write_bytes(json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8'), path)

def normalize_date(s, kind="start"):
    if not s or not isinstance(s, str): return None
    s = s.strip()
    parts = s.split("-")
    if len(parts) != 3: return None
    try:
        y, m, d = int(parts[0]), int(parts[1]), int(parts[2])
    except ValueError:
        return None
    if y <= 0: return None

    if kind in ("start", "cu"):
        if m == 0: m = 1
        if d == 0: d = 1
    elif kind == "end":
        if m == 0: m = 12
        if d == 0:
            d = calendar.monthrange(y, m)[1]

    m = max(1, min(12, m))
    d = max(1, min(calendar.monthrange(y, m)[1], d))
    try:
        return datetime.date(y, m, d).isoformat()
    except Exception:
        return None


def build_remodels(remodels):
    raw = []
    if remodels and isinstance(remodels, list):
        for item in remodels:
            if not isinstance(item, dict): continue
            name = (item.get('n') or '').strip()
            if name not in TRACKED_REMODELS: continue
            raw_s = (item.get('s') or '').strip()
            if name == "Concept Unification" and raw_s == '0000-00-00':
                date = '1992-01-01'
            else:
                date = normalize_date(raw_s, kind='cu')
            if not date: continue
            raw.append({'n': name, 's': date})
    raw.sort(key=lambda e: e['s'])

    remodels = []
    last_ptt_spp = None
    for idx, item in enumerate(raw):
        name = item['n']
        if name == "SPT 1980's Remodel Program":
            if last_ptt_spp == PTT_PIN:
                pin = SPT80S_PTT_PIN
            elif last_ptt_spp == SPP_PIN:
                pin = SPT80S_SPP_PIN
            else:
                pin = OTHER_PIN
        elif name == "Concept Unification":
            if last_ptt_spp == SPP_PIN:
                last_ptt_spp = PTT_PIN
                has_future_80s = any(
                    r['n'] == "SPT 1980's Remodel Program" for r in raw[idx + 1:]
                )
                if not has_future_80s:
                    remodels.append([item['s'], SPT80S_PTT_PIN])
            continue
        else:
            pin = REMODEL_PIN_MAP.get(name, OTHER_PIN)
            if pin in (PTT_PIN, SPP_PIN):
                last_ptt_spp = pin
        remodels.append([item['s'], pin])

    return remodels


def build_map_pins(articles):

    locations = []
    locations_with_remodels = 0

    for a in articles:
        meta = a["meta"]
        if a["kind"] != 'locations':
            continue

        ll = meta.get('latitudeLongitude')
        if not ll or not isinstance(ll, list) or len(ll) < 2:
            continue
        try:
            lat, lon = float(ll[0]), float(ll[1])
        except (ValueError, TypeError):
            continue
        if abs(lat) < 1e-9 and abs(lon) < 1e-9:
            continue

        start = normalize_date(meta.get('startDate', ''), 'start') or '1970-01-01'
        end   = normalize_date(meta.get('endDate', ''),   'end')   or '9999-12-31'

        remodels = build_remodels(meta.get('remodels'))
        if remodels:
            locations_with_remodels += 1

        locations.append({
            'p': a["id"],
            'c': [lat, lon],
            's': start,
            'e': end,
            'r': remodels,
        })

    write_json({'locations': locations}, OUT_MAP_PINS)

    print(f"{green('Map pins'.ljust(10))} {tally((len(locations), 'locations'), (locations_with_remodels, 'with remodels'))}")

def build_inventory_index(articles):
    index = {}
    for a in articles:
        if a["kind"] != 'locations':
            continue
        meta = a["meta"]
        title = meta.get('title', a["id"])
        for field in INVENTORY_FIELDS:
            for item in meta.get(field) or []:
                if not isinstance(item, dict):
                    continue
                name = str(item.get('n') or '').strip()
                if not name:
                    continue
                entry = {'title': title, 'p': a["id"], 'field': field}
                for key in INVENTORY_DETAIL_KEYS:
                    val = item.get(key)
                    if val is not None and val != '':
                        entry[key] = val
                index.setdefault(name, []).append(entry)
    for entries in index.values():
        entries.sort(key=lambda e: (
            not e.get('s') or str(e['s']).startswith('0000'),
            str(e.get('s') or ''),
        ))
    return index


def build_stats(articles, tag_count):
    counts = {"photos": 0, "videos": 0, "social": 0, "articles": 0}
    contributors = set()
    for a in articles:
        kind = a["kind"]
        if kind == 'user':
            continue
        counts["social" if kind in SOCIAL_MEDIA else kind if kind in MEDIA else "articles"] += 1
        for name in a["meta"].get('contributors') or []:
            if isinstance(name, str) and name.strip():
                contributors.add(name.strip())
    generated = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    return {**counts, "contributors": len(contributors), "tags": tag_count, "generated": generated}


def fetch_json(url):
    with urllib.request.urlopen(url) as r:
        return json.loads(r.read())


def build_news_topic(t):
    thumbs = t.get("thumbnails") or []
    thumb = next((x for x in thumbs if x.get("max_width") == 400), None)
    src = (thumb or {}).get("url") or t.get("image_url")
    local = None
    if src:
        path = Path(NEWS_IMG_DIR, f"{t['id']}.jpg")
        if not path.exists():
            with urllib.request.urlopen(src) as r:
                path.write_bytes(r.read())
        local = f"{NEWS_IMG_URL}/{t['id']}.jpg"
    return {
        "title": t["title"],
        "image_url": local,
        "views": t.get("views"),
        "created_at": t.get("created_at"),
        "url": f"{DISCOURSE}/t/{t['slug']}/{t['id']}",
    }


def pull_discourse(articles):
    if not DISCOURSE_API_KEY:
        print(red("DISCOURSE_API_KEY is not set, skipping Discourse"), file=sys.stderr)
        return
    if ask("Pull/Modify Discourse"):
        build_contributors(articles)
        build_discourse_news()


def build_discourse_news():
    os.makedirs(NEWS_IMG_DIR, exist_ok=True)

    with ThreadPoolExecutor(max_workers=8) as executor:
        news_data, latest_data = executor.map(fetch_json, (NEWS_URL, LATEST_URL))
        news_topics = news_data.get("topic_list", {}).get("topics", [])
        recent_topics = [t for t in latest_data.get("topic_list", {}).get("topics", []) if t.get("category_id") != NEWS_CATEGORY_ID]
        news = list(executor.map(build_news_topic, news_topics))
        recent = list(executor.map(build_news_topic, recent_topics))
    for entry, t in zip(recent, recent_topics):
        entry["category_id"] = t.get("category_id")

    keep = {Path(e["image_url"]).name for e in news + recent if e["image_url"]}
    for f in Path(NEWS_IMG_DIR).iterdir():
        if f.name not in keep:
            f.unlink()

    write_json(news, OUT_NEWS)
    write_json(recent, OUT_RECENT_TOPICS)
    print(f"{green('News'.ljust(10))} {tally((len(news), 'news topics'), (len(recent), 'recent topics'))}")


def avatar_filename(name):
    return re.sub(r'[^\w\-.]', '_', name) + '.jpg'


def throttle(public=False):
    interval = PUBLIC_MIN_INTERVAL if public else DISCOURSE_MIN_INTERVAL
    with _throttle_lock:
        now = time.monotonic()
        slot = max(now, _next_slot[public])
        _next_slot[public] = slot + interval
    if slot > now:
        time.sleep(slot - now)


def discourse_get(url, timeout=10, public=False):
    throttle(public)
    req = urllib.request.Request(url, headers=PUBLIC_HEADERS if public else DISCOURSE_HEADERS)
    return json.loads(urllib.request.urlopen(req, timeout=timeout).read())


def discourse_get_retry(url, public=False, max_retries=8):
    delay = 5
    for attempt in range(1, max_retries + 1):
        try:
            return discourse_get(url, 15, public)
        except urllib.error.HTTPError as e:
            if public and e.code in (401, 403, 404):
                public = False
                continue
            if e.code == 429 and attempt < max_retries:
                try:
                    retry_after = float(e.headers.get('Retry-After') or 0)
                except ValueError:
                    retry_after = 0
                wait = max(retry_after, delay)
                print(yellow(f"    ! rate limited, waiting {wait:.0f}s (attempt {attempt}/{max_retries})..."))
                time.sleep(wait)
                delay = min(delay * 2, 60)
                continue
            raise


def fetch_discourse_directory():
    users, page = [], 0
    while True:
        data = discourse_get_retry(f"{DISCOURSE}/directory_items.json?period=all&order=post_count&page={page}", True)
        items = data.get('directory_items', [])
        if not items:
            break
        users.extend(i['user'] for i in items if i.get('user'))
        if not data.get('meta', {}).get('load_more_directory_items'):
            break
        page += 1
    return users


def fetch_discourse_admin_users():
    all_users, page = [], 0
    while True:
        try:
            batch = discourse_get_retry(f"{DISCOURSE}/admin/users/list/active.json?page={page}")
        except Exception as e:
            print(red(f"Discourse admin users request failed on page {page}, check DISCOURSE_API_KEY and DISCOURSE_API_USERNAME: {e}"), file=sys.stderr)
            return None
        if not batch:
            break
        all_users.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    return all_users


def collect_contributors(articles):
    found = {}
    for a in articles:
        kind = a["kind"]
        if kind == 'user' or kind in TAGGED_BY_TYPES:
            continue
        for name in a["meta"].get('contributors') or []:
            if not name:
                continue
            entry = found.setdefault(name.strip(), {'count': 0, 'articles': []})
            entry['count'] += 1
            entry['articles'].append(a["id"])
    return found

def load_json_file(path):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {}


def download_background(username, url, replace=False):
    if not url:
        return None
    full = urllib.parse.urljoin(DISCOURSE, url)
    ext = os.path.splitext(urllib.parse.urlparse(full).path)[1] or '.jpg'
    name = re.sub(r'[^\w\-.]', '_', username) + ext
    path = Path(BACKGROUND_DIR, name)
    if replace or not path.exists():
        try:
            req = urllib.request.Request(full, headers=PUBLIC_HEADERS)
            with urllib.request.urlopen(req, timeout=20) as r:
                path.write_bytes(r.read())
        except Exception:
            return name if path.exists() else None
    return name


def fetch_user_profile(user, old):
    username = user['username']
    try:
        data = discourse_get_retry(f"{DISCOURSE}/u/{urllib.parse.quote(username)}.json", True)
    except Exception as e:
        print(red(f"    ! could not fetch profile for {username}: {e}"))
        return None
    u = data.get('user') or {}
    background = u.get('profile_background_upload_url') or u.get('card_background_upload_url')
    return {
        'bio': (u.get('bio_raw') or '').strip(),
        'joined': u.get('created_at') or '',
        'bg': download_background(username, background, not old or old.get('src') != background),
        'src': background,
        'avt': user.get('avatar_template'),
        'fetched': int(time.time()),
    }


def download_avatar(user, force=False):
    template = user.get('avatar_template')
    if not template:
        return
    path = Path(AVATAR_DIR, avatar_filename(user['username']))
    if path.exists() and not force:
        return
    try:
        req = urllib.request.Request(DISCOURSE + template.replace('{size}', '128'), headers=PUBLIC_HEADERS)
        with urllib.request.urlopen(req, timeout=10) as r:
            path.write_bytes(r.read())
    except Exception:
        pass


def owned_user_badges(username):
    try:
        data = discourse_get_retry(f"{DISCOURSE}/user-badges/{urllib.parse.quote(username)}.json", True)
    except Exception as e:
        print(red(f"    ! could not fetch existing badges for {username}: {e}"))
        return None
    owned = {}
    for ub in data.get('user_badges', []):
        if ub.get('badge_id') is not None and ub.get('id') is not None:
            owned.setdefault(ub['badge_id'], []).append(ub['id'])
    return owned


def grant_badge(username, badge_id):
    throttle()
    body = urllib.parse.urlencode({'username': username, 'badge_id': badge_id}).encode()
    req = urllib.request.Request(
        f"{DISCOURSE}/user_badges",
        data=body,
        method='POST',
        headers={**DISCOURSE_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded'},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read())


def award_badges(contributors):
    candidates = [e for e in contributors if e.get('fu') and e.get('count', 0) > 0]

    with ThreadPoolExecutor(max_workers=4) as executor:
        owned_all = list(executor.map(lambda e: owned_user_badges(e['fu']), candidates))

    granted_total = 0
    removed_total = 0
    all_tier_bids = {bid for _, bid in BADGE_TIERS}
    for e, owned in zip(candidates, owned_all):
        username, count = e['fu'], e['count']
        owed = [(t, bid) for t, bid in BADGE_TIERS if count >= t]
        owed_bids = {bid for _, bid in owed}
        if owned is None:
            continue

        for bid, grant_ids in owned.items():
            if bid not in all_tier_bids or bid in owed_bids:
                continue
            for gid in grant_ids:
                try:
                    revoke_badge(username, gid)
                    print(f"{yellow('Revoked'.ljust(10))} {bold(username)}  {dim(f'badge {bid}, count {count} too low')}")
                    removed_total += 1
                except urllib.error.HTTPError as ex:
                    print(red(f"    ! failed to revoke badge {bid} from {username}: HTTP {ex.code} {ex.read()[:200]}"))
                except Exception as ex:
                    print(red(f"    ! failed to revoke badge {bid} from {username}: {ex}"))

        for threshold, bid in [(t, b) for t, b in owed if b not in owned]:
            try:
                grant_badge(username, bid)
                print(f"{green('Granted'.ljust(10))} {bold(username)}  {dim(f'badge {bid} ({threshold}+)')}")
                granted_total += 1
            except urllib.error.HTTPError as ex:
                print(red(f"    ! failed to grant badge {bid} to {username}: HTTP {ex.code} {ex.read()[:200]}"))
            except Exception as ex:
                print(red(f"    ! failed to grant badge {bid} to {username}: {ex}"))

    if granted_total or removed_total:
        print(f"{green('Badges'.ljust(10))} {tally((granted_total, 'granted'), (removed_total, 'removed'))}")

def revoke_badge(username, user_badge_id):
    throttle()
    req = urllib.request.Request(
        f"{DISCOURSE}/user_badges/{user_badge_id}.json",
        method='DELETE',
        headers=DISCOURSE_HEADERS,
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        return json.loads(resp.read())

def build_contributors(articles):
    os.makedirs(AVATAR_DIR, exist_ok=True)

    set_label("Discourse users")
    with ThreadPoolExecutor(max_workers=1) as executor:
        directory = executor.submit(fetch_discourse_directory)
        users = fetch_discourse_admin_users()
    if users is None:
        return
    try:
        post_counts = {u.get('username', '').lower(): u.get('post_count', 0)
                       for u in directory.result() if u.get('username')}
        for u in users:
            name = (u.get('username') or '').lower()
            if name in post_counts:
                u['post_count'] = post_counts[name]
    except Exception as e:
        print(red(f"  ! could not enrich admin user list with post counts from directory: {e}"))

    contribs = collect_contributors(articles)

    old_profiles = load_json_file(OUT_USER_PROFILES)
    ttl = PROFILE_TTL_HOURS * 3600
    now = int(time.time())
    named = [u for u in users if u.get('username')]
    changed_avatar, required, expired = set(), [], []
    for u in named:
        key = u['username'].lower()
        old = old_profiles.get(key)
        if old and old.get('fetched') and old.get('avt') != u.get('avatar_template'):
            changed_avatar.add(key)
        if not old or key in changed_avatar:
            required.append(u)
        elif now - old.get('fetched', 0) > ttl:
            expired.append(u)
    expired.sort(key=lambda u: old_profiles[u['username'].lower()].get('fetched', 0))
    stale = required + expired[:PROFILE_REFRESH_MAX]

    with ThreadPoolExecutor(max_workers=4) as ex:
        list(ex.map(lambda u: download_avatar(u, u.get('username', '').lower() in changed_avatar), users))

    os.makedirs(BACKGROUND_DIR, exist_ok=True)
    set_label(f"Refreshing {len(stale)} profiles")
    with ThreadPoolExecutor(max_workers=4) as ex:
        fetched = list(ex.map(lambda u: fetch_user_profile(u, old_profiles.get(u['username'].lower())), stale))
    current = {u['username'].lower() for u in named}
    profiles = {k: v for k, v in old_profiles.items() if k in current}
    for u, p in zip(stale, fetched):
        if p:
            profiles[u['username'].lower()] = p
    write_json(profiles, OUT_USER_PROFILES)

    lookup = {}
    for u in users:
        if u.get('username'):
            lookup[u['username'].lower()] = u
        if u.get('name'):
            lookup[u['name'].lower()] = u

    def forum_fields(u):
        username = u.get('username', '')
        return {
            'fu': username,
            'fn': u.get('name', ''),
            'url': f"{DISCOURSE}/u/{username}",
            'av': avatar_filename(username) if u.get('avatar_template') else None,
            'pc': u.get('post_count', 0),
        }

    def add_bio(entry):
        profile = profiles.get((entry.get('fu') or '').lower()) or {}
        bio = ' '.join((profile.get('bio') or '').split())
        if bio:
            entry['bio'] = bio if len(bio) <= BIO_PREVIEW_CHARS else bio[:BIO_PREVIEW_CHARS].rstrip() + '…'

    out, matched = [], set()
    for name, d in sorted(contribs.items(), key=lambda x: -x[1]['count']):
        entry = {'name': name, 'count': d['count'], 'articles': d['articles']}
        u = lookup.get(name.lower())
        if u:
            matched.add(u.get('username', '').lower())
            entry.update(forum_fields(u))
        add_bio(entry)
        out.append(entry)

    for u in users:
        if u.get('username', '').lower() in matched:
            continue
        entry = {'name': u.get('name') or u.get('username', ''), 'count': 0, 'articles': [], **forum_fields(u)}
        add_bio(entry)
        out.append(entry)

    out.sort(key=lambda x: -x['count'])
    write_json(out, OUT_CONTRIBUTORS)
    print(f"{green('Discourse'.ljust(10))} {tally((len(out), 'contributors'), (len(stale), 'profiles refreshed'))}")

    award_badges(out)


YT_ID_RE = re.compile(r"(?:youtu\.be/|[?&]v=|/(?:shorts|embed|live|v|e)/)([A-Za-z0-9_-]{11})")


def youtube_id(url):
    if not isinstance(url, str):
        return None
    s = html.unescape(urllib.parse.unquote(url.replace("\\", "")))
    m = YT_ID_RE.search(s)
    return m.group(1) if m else None


def iter_strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for v in value.values():
            yield from iter_strings(v)
    elif isinstance(value, (list, tuple)):
        for v in value:
            yield from iter_strings(v)


def vtt_to_text(vtt):
    out, prev = [], set()
    for block in re.split(r"\n\s*\n", vtt.replace("\r", "")):
        lines = block.strip().split("\n")
        idx = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if idx is None:
            continue
        m = re.match(r"(?:(\d+):)?(\d+):(\d+)", lines[idx].strip())
        if not m:
            continue
        h, mi, s = int(m.group(1) or 0), int(m.group(2)), int(m.group(3))
        ts = f"{h}:{mi:02}:{s:02}" if h else f"{mi}:{s:02}"
        cur = []
        for l in lines[idx + 1:]:
            l = html.unescape(re.sub(r"<[^>]+>", "", l))
            l = re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f\x7f]+", " ", l.replace("\\", ""))).strip()
            if l:
                cur.append(l)
        out.extend(f"{{{ts}}} {l}" for l in cur if l not in prev)
        prev = set(cur)
    return "\n\n".join(out)

def fetch_transcript(url):
    with tempfile.TemporaryDirectory() as tmp:
        try:
            r = subprocess.run(
                ["yt-dlp", "--skip-download", "--no-playlist", "--write-info-json",
                 "--write-subs", "--write-auto-subs", "--sub-langs", "en.*", "--sub-format", "vtt",
                 "-o", os.path.join(tmp, "%(id)s"), url],
                capture_output=True, text=True, timeout=180,
            )
        except Exception as e:
            print(red(f"  yt-dlp error: {e}"), file=sys.stderr)
            return None
        err = r.stderr.strip().splitlines()
        if r.returncode != 0:
            print(red(f"  yt-dlp failed: {err[-1] if err else r.returncode}"), file=sys.stderr)
            return None

        infos = list(Path(tmp).glob("*.info.json"))
        if not infos:
            print(red("  no video info returned, will retry next time"), file=sys.stderr)
            return None
        try:
            info = json.loads(infos[0].read_text(encoding="utf-8"))
        except Exception:
            return None

        tracks = list((info.get("subtitles") or {}).keys()) + list((info.get("automatic_captions") or {}).keys())
        if not any(t.lower().startswith("en") for t in tracks):
            return ""

        files = sorted(Path(tmp).glob("*.vtt"), key=lambda p: len(p.name))
        if not files:
            print(red(f"  subtitles exist but download failed: {err[-1] if err else 'unknown'}"), file=sys.stderr)
            return None
        return vtt_to_text(files[0].read_text(encoding="utf-8", errors="replace"))

def load_failed_thumbnails():
    try:
        with open(OUT_FAILED_THUMBS, encoding="utf-8") as f:
            return set(json.load(f))
    except Exception:
        return set()


def load_rejected():
    rejected = set()
    for path in [OUT_REJECTED, OUT_FAILED_THUMBS]:
        try:
            with open(path, encoding="utf-8") as f:
                rejected.update(json.load(f))
        except Exception:
            pass
    return rejected


def save_rejected(rejected):
    write_json(sorted(rejected), OUT_REJECTED)


def save_failed_thumbnail(vid):
    try:
        data = set()
        if os.path.exists(OUT_FAILED_THUMBS):
            with open(OUT_FAILED_THUMBS, encoding="utf-8") as f:
                data = set(json.load(f))
        data.add(vid)
        write_json(sorted(data), OUT_FAILED_THUMBS)
    except Exception:
        pass


def download_thumbnail(vid, dest):
    try:
        from PIL import Image
    except ImportError:
        print(red("  Pillow is not installed (pip install pillow)"), file=sys.stderr)
        return None
    for name in THUMB_CANDIDATES:
        try:
            req = urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/{name}.jpg", headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            if len(data) < 1000:
                continue
            Image.open(io.BytesIO(data)).convert("RGB").save(dest, "AVIF", quality=60)
            return name
        except (urllib.error.URLError, OSError, ValueError, KeyError):
            pass
    save_failed_thumbnail(vid)
    return None

def show_remote_thumbnail(vid, width=36):
    try:
        from PIL import Image
    except ImportError:
        return
    for name in ("hqdefault", "mqdefault", "default"):
        try:
            req = urllib.request.Request(f"https://i.ytimg.com/vi/{vid}/{name}.jpg", headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = resp.read()
            if len(data) < 1000:
                continue
            im = Image.open(io.BytesIO(data)).convert("RGB")
            im.thumbnail((width, width))
            px = im.load()
            for y in range(0, im.height - 1, 2):
                print("".join("\033[38;2;%d;%d;%dm\033[48;2;%d;%d;%dm▀" % (*px[x, y], *px[x, y + 1]) for x in range(im.width)) + "\033[0m")
            return
        except Exception:
            pass

def find_video_url(meta):
    v = meta.get(THUMB_FIELD)
    if isinstance(v, str) and v.strip():
        return v.strip()
    for val in meta.values():
        if isinstance(val, str) and re.match(r"https?://", val.strip()) and youtube_id(val):
            return val.strip()
    return ""


def process_video_articles():
    if not Path(CONTENT_DIR).exists():
        print(yellow(f"Content dir '{CONTENT_DIR}' not found, skipping videos"), file=sys.stderr)
        return
    have_ytdlp = shutil.which("yt-dlp") is not None
    if not have_ytdlp:
        print(yellow("yt-dlp not found on PATH, skipping video transcripts"), file=sys.stderr)

    failed_thumbs = load_failed_thumbnails()
    for folder in sorted(Path(CONTENT_DIR).iterdir()):
        meta_path = folder / "meta.json"
        if not folder.is_dir() or not meta_path.exists():
            continue
        if folder.name in failed_thumbs:
            continue
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except Exception:
            continue
        if (meta.get("type") or "").strip().lower() != "videos":
            continue
        url = find_video_url(meta)
        if not url:
            continue

        md = folder / "content.md"
        if have_ytdlp and not md.exists():
            set_label(f"Transcript {folder.name}")
            text = fetch_transcript(url)
            if text is None:
                change("Failed", folder.name, dim("transcript, wrote empty content.md"), red)
                text = ""
            elif text:
                change("Transcript", folder.name, dim(f"{len(text):,} chars"))
            else:
                change("Transcript", folder.name, dim("empty"), yellow)
            md.write_text(text, encoding="utf-8")

        photo = folder / "photo.avif"
        if not photo.exists():
            vid = youtube_id(url)
            if not vid:
                change("Skipped", folder.name, dim(f"no video ID in {url}"), yellow)
                continue
            set_label(f"Thumbnail {folder.name}")
            used = download_thumbnail(vid, photo)
            if used:
                change("Thumbnail", folder.name, dim(used))
            else:
                change("Failed", folder.name, dim("all thumbnail sizes"), red)
                save_failed_thumbnail(folder.name)


def read_meta(folder):
    try:
        return json.loads((folder / "meta.json").read_text(encoding="utf-8-sig"))
    except Exception:
        return {}


def has_md(folder):
    md = folder / "content.md"
    return md.is_file() and md.stat().st_size > 0


def merge_lists(metas, key):
    out, seen = [], set()
    for m in metas:
        for x in (m.get(key) if isinstance(m.get(key), list) else []):
            s = json.dumps(x, sort_keys=True)
            if s not in seen:
                seen.add(s)
                out.append(x)
    return out


def merge_articles(keep, others):
    raw = (keep / "meta.json").read_text(encoding="utf-8")
    km = json.loads(raw)
    metas = [km] + [read_meta(o) for o in others]
    for k in ("tags", "contributors", "citations"):
        merged = merge_lists(metas, k)
        if merged:
            km[k] = merged
    start = next((m["startDate"] for m in metas if m.get("startDate")), None)
    if start:
        km["startDate"] = start
    if not has_md(keep):
        src = next((o for o in others if has_md(o)), None)
        if src:
            shutil.copy(src / "content.md", keep / "content.md")
    (keep / "meta.json").write_text(json.dumps(km, ensure_ascii=False, indent=2 if "\n" in raw.strip() else None), encoding="utf-8")
    for o in others:
        shutil.rmtree(o)


def video_key(s):
    s = (s or "").strip()
    return (youtube_id(s) or s) if re.match(r"https?://", s) else None


def dedupe_videos():
    groups, seen = {}, set()
    for f in sorted(Path(CONTENT_DIR).iterdir()):
        m = read_meta(f) if f.is_dir() else {}
        if (m.get("type") or "").strip().lower() != "videos":
            continue
        for k in {video_key(find_video_url(m)), video_key(m.get("title"))} - {None}:
            groups.setdefault(k, set()).add(f)
    for k, g in groups.items():
        g = sorted(f for f in g if f.exists())
        if len(g) < 2 or tuple(g) in seen:
            continue
        seen.add(tuple(g))
        keep = min(g, key=lambda f: (video_key(read_meta(f).get("title")) is not None, not has_md(f), f.name))
        others = [f for f in g if f != keep]
        merge_articles(keep, others)
        change("Merged", keep.name, f"{dim('<-')} {', '.join(f.name for f in others)}  {dim(read_meta(keep).get('title', ''))}")


def photo_hash(path):
    from PIL import Image
    try:
        px = Image.open(path).convert("L").resize((17, 16), Image.BOX).tobytes()
    except Exception:
        return None
    bits = 0
    for i in range(272):
        if i % 17 < 16:
            bits = bits << 1 | (px[i] > px[i + 1])
    return bits


def photo_hashes(folders):
    try:
        with open(PHOTO_HASH_CACHE, encoding="utf-8") as fh:
            cache = json.load(fh)
    except Exception:
        cache = {}
    stamp = lambda f: (f / "photo.avif").stat().st_mtime_ns
    todo = [f for f in folders if cache.get(f.name, [None])[0] != stamp(f)]
    with ThreadPoolExecutor(os.cpu_count() or 4) as ex:
        for i, (f, h) in enumerate(zip(todo, ex.map(lambda f: photo_hash(f / "photo.avif"), todo)), 1):
            if h is not None:
                cache[f.name] = [stamp(f), f"{h:x}"]
            print(cyan(f"\rHashing photos {i}/{len(todo)}"), end="", flush=True)
    if todo:
        print()
        write_json(cache, PHOTO_HASH_CACHE)
    return {f: int(cache[f.name][1], 16) for f in folders if f.name in cache}


def block_rows(path, w):
    from PIL import Image
    im = Image.open(path).convert("RGB")
    im.thumbnail((w, w))
    px = im.load()
    return ["".join("\033[38;2;%d;%d;%dm\033[48;2;%d;%d;%dm▀" % (*px[x, y], *px[x, y + 1]) for x in range(im.width)) + "\033[0m" + " " * (w - im.width) for y in range(0, im.height - 1, 2)]


def show_photos(folders):
    w = min(36, (shutil.get_terminal_size().columns - 2) // len(folders))
    for row in zip_longest(*[block_rows(f / "photo.avif", w) for f in folders], fillvalue=" " * w):
        print("  ".join(row))
    for f in folders:
        m = read_meta(f)
        print(f"  {cyan(f.name)}  {m.get('title', '')}  {dim('start')} {m.get('startDate') or '-'}  {dim('md')} {'y' if has_md(f) else 'n'}  {dim(str((f / 'photo.avif').stat().st_size // 1024) + 'KB')}")


POST_IMAGE_FIELDS = ("postImages", "postReshareImages")


def retarget_post_images(redirects):
    if not redirects:
        return
    def resolve(t):
        seen = set()
        while t in redirects and t not in seen:
            seen.add(t)
            t = redirects[t]
        return t
    for folder in Path(CONTENT_DIR).iterdir():
        if not folder.is_dir():
            continue
        path = folder / "meta.json"
        m = read_meta(folder)
        if (m.get("type") or "").strip().lower() not in SOCIAL_MEDIA:
            continue
        dirty = False
        for field in POST_IMAGE_FIELDS:
            old = m.get(field)
            if not isinstance(old, list):
                continue
            new = []
            for t in old:
                t = resolve(t)
                if t not in new:
                    new.append(t)
            if new != old:
                m[field] = new
                dirty = True
        if dirty:
            raw = path.read_text(encoding="utf-8-sig")
            path.write_text(json.dumps(m, ensure_ascii=False, indent=2 if "\n" in raw.strip() else None), encoding="utf-8")
            change("Relinked", folder.name, dim("post images"))


def merge_photos(keep, others, redirects):
    keep_title = read_meta(keep).get("title")
    for o in others:
        t = read_meta(o).get("title")
        if t and keep_title and t != keep_title:
            redirects[t] = keep_title
    merge_articles(keep, others)


def dedupe_photos():
    try:
        import PIL
    except ImportError:
        print(red("Pillow is not installed (pip install pillow)"), file=sys.stderr)
        return
    folders = [f for f in sorted(Path(CONTENT_DIR).iterdir()) if f.is_dir() and (f / "photo.avif").exists() and (read_meta(f).get("type") or "").strip().lower().startswith("photo")]
    set_label(f"Hashing {len(folders)} photos")
    hashes = photo_hashes(folders)
    fs, hs = list(hashes), list(hashes.values())
    pairs = []
    for i, a in enumerate(hs):
        pairs += [(d, fs[i], fs[j]) for j in range(i + 1, len(hs)) if (d := (a ^ hs[j]).bit_count()) <= PHOTO_SIM_BITS]
    print(f"{green('Photos'.ljust(10))} {tally((len(folders), 'checked'), (len(pairs), 'similar pairs'))}")
    redirects = {}
    try:
        for d, a, b in sorted(pairs):
            if not (a.exists() and b.exists()):
                continue
            keep = max((a, b), key=lambda f: (f / "photo.avif").stat().st_size)
            auto = (a / "photo.avif").stat().st_size == (b / "photo.avif").stat().st_size
            if not auto:
                print(cyan(f"Similar photos ({d} bits apart):"))
                show_photos([a, b])
            if auto or ask(f"Merge into {keep.name} (larger file)?"):
                merge_photos(keep, [f for f in (a, b) if f != keep], redirects)
                change("Merged", keep.name, f"{dim('<-')} {b.name if keep == a else a.name}" + (dim("  identical size") if auto else ""))
    finally:
        retarget_post_images(redirects)


def sanitize_title(title):
    for q in ('"', "\u201c", "\u201d", "\u201e", "\u201f"):
        title = title.replace(q, "''")
    title = re.sub(r"[\x00-\x1f\x7f]", " ", title.replace("\\", ""))
    return re.sub(r"\s+", " ", title).strip()


def repair_json_text(raw):
    raw = raw.lstrip("\ufeff")
    try:
        return json.loads(raw, strict=False)
    except Exception:
        pass

    def next_sig(i):
        while i < len(raw) and raw[i] in " \t\r\n":
            i += 1
        return i

    def closes_string(i):
        j = next_sig(i + 1)
        if j >= len(raw):
            return True
        c = raw[j]
        if c in ":}]":
            return True
        if c == ",":
            k = next_sig(j + 1)
            if k >= len(raw):
                return True
            return raw[k] in '"{[}]-0123456789' or raw.startswith(("true", "false", "null"), k)
        return False

    out, i, in_str, n = [], 0, False, len(raw)
    while i < n:
        c = raw[i]
        if in_str:
            if c == "\\":
                nxt = raw[i + 1] if i + 1 < n else ""
                if nxt in '"\\/bfnrt':
                    out.append(c + nxt)
                    i += 2
                    continue
                if nxt == "u" and re.fullmatch(r"[0-9a-fA-F]{4}", raw[i + 2:i + 6]):
                    out.append(raw[i:i + 6])
                    i += 6
                    continue
                i += 1
                continue
            if c == '"':
                if closes_string(i):
                    in_str = False
                    out.append(c)
                else:
                    out.append("''")
                i += 1
                continue
            if ord(c) < 0x20:
                out.append(" ")
                i += 1
                continue
            out.append(c)
            i += 1
            continue
        if c == '"':
            in_str = True
            out.append(c)
        elif c == ",":
            k = next_sig(i + 1)
            if k < n and raw[k] in "}]":
                pass
            else:
                out.append(c)
        else:
            out.append(c)
        i += 1
    try:
        return json.loads("".join(out))
    except Exception:
        return None


def repair_meta_file(folder):
    path = folder / "meta.json"
    try:
        raw = path.read_text(encoding="utf-8-sig")
    except Exception:
        return None
    meta = repair_json_text(raw)
    if not isinstance(meta, dict):
        return None
    indent = 2 if "\n" in raw.strip() else None
    path.write_text(json.dumps(meta, ensure_ascii=False, indent=indent), encoding="utf-8")
    return meta


def load_site_data():
    titles, video_ids, media_titles, unreadable, dates = set(), set(), set(), [], {}
    for folder in Path(CONTENT_DIR).iterdir():
        if not folder.is_dir():
            continue
        meta = read_meta(folder)
        if not meta:
            if (folder / "meta.json").exists():
                unreadable.append(folder.name)
            continue
        title = meta.get("title")
        if isinstance(title, str) and title:
            titles.add(title)
            dates[title] = (meta.get("startDate") or "", meta.get("endDate") or "")
            if (meta.get("type") or "").strip().lower() in MEDIA:
                media_titles.add(title)
        sources = [meta.get(THUMB_FIELD), title]
        if (meta.get("type") or "").strip().lower() == "videos":
            sources.append(meta)
        for source in sources:
            for text in iter_strings(source):
                vid = youtube_id(text)
                if vid:
                    video_ids.add(vid)
    if unreadable:
        failed = []
        for name in unreadable:
            folder = Path(CONTENT_DIR) / name
            meta = repair_meta_file(folder)
            if meta is None:
                failed.append(name)
                continue
            change("Repaired", name, dim("meta.json"))
            title = meta.get("title")
            if isinstance(title, str) and title:
                titles.add(title)
                dates[title] = (meta.get("startDate") or "", meta.get("endDate") or "")
                if (meta.get("type") or "").strip().lower() in MEDIA:
                    media_titles.add(title)
            sources = [meta.get(THUMB_FIELD), title]
            if (meta.get("type") or "").strip().lower() == "videos":
                sources.append(meta)
            for source in sources:
                for text in iter_strings(source):
                    vid = youtube_id(text)
                    if vid:
                        video_ids.add(vid)
        if failed:
            print(red(f"Warning: {len(failed)} meta.json file(s) could not be repaired, so their videos can't be deduped:"))
            for name in failed[:10]:
                print(red(f"  {name}"))
    return titles, video_ids, media_titles, dates


def matches_pattern(title, patterns):
    lowered = (title or "").lower()
    return any(p.lower() in lowered for p in patterns)


def list_channel_videos(handle):
    videos = {}
    options = {"quiet": True, "no_warnings": True, "extract_flat": True, "skip_download": True}
    with YoutubeDL(options) as ydl:
        for tab in CHANNEL_TABS:
            try:
                info = ydl.extract_info(f"https://www.youtube.com/{handle}/{tab}", download=False)
            except Exception as e:
                print(red(f"Could not read the '{tab}' tab: {e}"))
                continue
            for entry in (info or {}).get("entries") or []:
                vid = entry.get("id")
                if vid and len(vid) == 11:
                    videos.setdefault(vid, entry.get("title") or "")
    return videos


def fetch_details(vid):
    options = {"quiet": True, "no_warnings": True, "skip_download": True, "ignore_no_formats_error": True}
    try:
        with YoutubeDL(options) as ydl:
            info = ydl.extract_info(f"https://www.youtube.com/watch?v={vid}", download=False)
    except Exception as e:
        return {"id": vid, "error": str(e)}
    raw = info.get("upload_date") or info.get("release_date") or ""
    return {
        "id": vid,
        "title": info.get("title") or "",
        "description": info.get("description") or "",
        "date": f"{raw[:4]}-{raw[4:6]}-{raw[6:8]}" if len(raw) == 8 else "0000-00-00",
        "duration": info.get("duration_string") or "",
    }


class TagCompleter(Completer):
    def __init__(self, tags, dates):
        self.pairs = [(t.lower(), t) for t in tags]
        self.dates = dates

    def get_completions(self, document, complete_event):
        text = document.text
        q = text.strip().lower()
        if not q or text.startswith(("/", "!")):
            return
        scored = [(0 if lower.startswith(q) else 1, len(t), t) for lower, t in self.pairs if q in lower]
        for _, _, t in heapq.nsmallest(MAX_SUGGESTIONS, scored):
            start, end = self.dates.get(t, ("", ""))
            yield Completion(t, start_position=-len(text), display=f"{t}  {start or '-'} / {end or '-'}")

def ask_default_tags(session, completer, tag_lookup):
    tags = []
    while True:
        clear_bar()
        text = session.prompt(ANSI(yellow(f"default tag {len(tags) + 1}> ")), completer=completer, complete_while_typing=True).strip()
        if not text:
            return tags
        if text == "/undo":
            if tags:
                print(dim(f"  Removed: {tags.pop()}"))
                continue
            return None
        tag = text[1:].strip() if text.startswith("!") else tag_lookup.get(text.lower())
        if not tag:
            print(red("  No article with that title. Pick a suggestion, or prefix with ! to add it anyway."))
        elif tag in tags:
            print(yellow("  Already added."))
        else:
            tags.append(tag)
            print(green("  Default tags: " + " | ".join(tags)))

def ask_tags(session, completer, tag_lookup):
    tags = []
    while True:
        clear_bar()
        text = session.prompt(ANSI(yellow(f"tag {len(tags) + 1}> ")), completer=completer, complete_while_typing=True).strip()
        if text in ("/reject", "/skip", "/quit"):
            return text[1:], tags
        if text.lower().startswith("/autoreject"):
            pattern = text[len("/autoreject"):].strip()
            if pattern:
                return "autoreject", [pattern]
            print(red("  Usage: /autoreject <text>"))
            continue
        if text.lower().startswith("/autoaccept"):
            pattern = text[len("/autoaccept"):].strip()
            if pattern:
                return "autoaccept", [pattern]
            print(red("  Usage: /autoaccept <text>"))
            continue
        if text == "/undo":
            if tags:
                print(dim(f"  Removed: {tags.pop()}"))
            else:
                return "undo", []
            continue
        if not text:
            clear_bar()
            if tags or session.prompt(ANSI(yellow("  No tags. Save anyway? [y/N] "))).strip().lower().startswith("y"):
                return "save", tags
            continue
        tag = text[1:].strip() if text.startswith("!") else tag_lookup.get(text.lower())
        if not tag:
            print(red("  No article with that title. Pick a suggestion, or prefix with ! to add it anyway."))
        elif tag in tags:
            print(yellow("  Already added."))
        else:
            tags.append(tag)
            print(green("  Tags: " + " | ".join(tags)))


def show_video(index, total, d):
    print(cyan("\n" + "=" * 80))
    print(f"{dim(f'[{index}/{total}]')} {bold(d['title'])}")
    print(cyan(f"https://www.youtube.com/watch?v={d['id']}"))
    print(f"{dim('Uploaded')} {d['date']}    {dim('Length')} {d['duration'] or 'unknown'}")
    show_remote_thumbnail(d["id"])
    print(dim("-" * 80))
    print(d["description"].strip() or dim("(no description)"))
    print(dim("-" * 80))
    print(dim("Empty line = save.  /reject  /skip  /undo  /quit  /autoreject <text>  /autoaccept <text>"))

def save_video(d, tags, site_titles, handle):
    while True:
        folder = Path(CONTENT_DIR) / "".join(secrets.choice(ID_ALPHABET) for _ in range(16))
        if not folder.exists():
            break
    folder.mkdir(parents=True)
    url = f"https://www.youtube.com/watch?v={d['id']}"
    title = sanitize_title(d["title"]) or folder.name
    if title.lower() in {t.lower() for t in site_titles}:
        title = f"{title} ({d['id']})"
    site_titles.add(title)
    meta = {
        "title": title,
        "type": "Videos",
        "pageThumbnailVideo": url,
        "citations": [url],
        "tags": tags,
        "startDate": d["date"],
        "contributors": [CONTRIBUTOR],
        "videoChannelHandle": handle,
    }
    (folder / "meta.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    download_thumbnail(d["id"], folder / "photo.avif")
    return folder.name


def add_fandom_videos():
    if not Path(CONTENT_DIR).is_dir():
        print(red(f"Content dir '{CONTENT_DIR}' not found"), file=sys.stderr)
        return
    site_titles, existing, media_titles, site_dates = load_site_data()
    tag_titles = sorted(t for t in site_titles if not re.match(r"https?://", t, re.I) and not t.lower().endswith(".avif") and t not in media_titles)
    tag_lookup = {t.lower(): t for t in tag_titles}
    completer = TagCompleter(tag_titles, site_dates)
    rejected = load_rejected()
    session = PromptSession()
    executor = ThreadPoolExecutor(max_workers=PREFETCH)
    listing_pool = ThreadPoolExecutor(max_workers=2)
    listings = {}
    saved = auto_rejected = auto_accepted = 0

    try:
        for n, handle in enumerate(CHANNELS):
            for h in CHANNELS[n:n + 2]:
                if h not in listings:
                    listings[h] = listing_pool.submit(list_channel_videos, h)
            set_label(f"Listing {handle}")
            listing = listings.pop(handle).result()

            reject_patterns = []
            accept_rules = []

            in_wiki = sum(v in existing for v in listing)
            pending = [v for v in listing if v not in existing and v not in rejected]
            if not pending:
                continue
            print(f"\n{bold(handle)}  {tally((len(pending), 'to review'), (in_wiki, 'in wiki'))}")
            if OLDEST_FIRST:
                pending.reverse()
            futures = {v: executor.submit(fetch_details, v) for v in pending}
            total = len(pending)
            i = 0

            while pending:
                vid = pending.pop(0)
                i += 1
                details = futures.pop(vid).result()
                if "error" in details:
                    print(red(f"\n[{i}/{total}] Could not load {vid}: {details['error']}"))
                    continue
                if matches_pattern(details["title"], reject_patterns):
                    rejected.add(vid)
                    save_rejected(rejected)
                    auto_rejected += 1
                    print(f"{dim(f'[{i}/{total}]')} {yellow('Rejected')}  {details['title']}")
                    continue
                rule_tags = next((t for p, t in accept_rules if matches_pattern(details["title"], [p])), None)
                if rule_tags is not None:
                    print(f"{dim(f'[{i}/{total}]')} {green('Accepted')}  {details['title']}")
                    change("Saved", save_video(details, list(rule_tags), site_titles, handle))
                    existing.add(vid)
                    saved += 1
                    auto_accepted += 1
                    continue

                cancelled_auto = False
                while True:
                    show_video(i, total, details)
                    action, tags = ask_tags(session, completer, tag_lookup)

                    if action == "undo":
                        print(dim("  Nothing to undo."))
                        continue
                    if action == "autoaccept":
                        pattern = tags[0]
                        print(cyan(f"  Default tags for '{pattern}' (empty line to finish, /undo to cancel):"))
                        default_tags = ask_default_tags(session, completer, tag_lookup)
                        if default_tags is None:
                            print(yellow("  Cancelled /autoaccept."))
                            continue
                        accept_rules.append((pattern, default_tags))
                        matched_vids = [v for v in pending if matches_pattern(listing[v], [pattern])]
                        kept = [v for v in pending if v not in matched_vids]
                        change("Saved", save_video(details, list(default_tags), site_titles, handle), dim(details["title"]))
                        existing.add(vid)
                        saved += 1
                        for mv in matched_vids:
                            md = futures.pop(mv).result()
                            if "error" in md:
                                print(red(f"  Could not load {mv}: {md['error']}"))
                                continue
                            change("Saved", save_video(md, list(default_tags), site_titles, handle), dim(md["title"]))
                            existing.add(mv)
                            saved += 1
                            auto_accepted += 1
                        pending[:] = kept
                        total = len(pending)
                        i = 0
                        print(green(f"  Auto-accepted {1 + len(matched_vids)} video(s) matching '{pattern}' for {handle} only with tags: {' | '.join(default_tags) or '(none)'}"))
                        cancelled_auto = True
                        break
                    break

                if cancelled_auto:
                    continue
                if action == "quit":
                    return
                if action == "skip":
                    continue
                if action == "autoreject":
                    reject_patterns.append(tags[0])
                    rejected.add(vid)
                    kept = []
                    for v in pending:
                        if matches_pattern(listing[v], reject_patterns):
                            futures.pop(v).cancel()
                            rejected.add(v)
                        else:
                            kept.append(v)
                    removed = len(pending) - len(kept) + 1
                    pending[:] = kept
                    total = len(pending)
                    i = 0
                    auto_rejected += removed
                    save_rejected(rejected)
                    print(yellow(f"  Auto-rejected {removed} video(s) matching '{tags[0]}' for {handle} only."))
                    continue
                if action == "reject":
                    rejected.add(vid)
                    save_rejected(rejected)
                    print(yellow("  Rejected."))
                    continue

                change("Saved", save_video(details, tags, site_titles, handle), dim(details["title"]))
                existing.add(vid)
                saved += 1
    except (KeyboardInterrupt, EOFError):
        print(yellow("\nStopped."))
    finally:
        executor.shutdown(wait=False, cancel_futures=True)
        listing_pool.shutdown(wait=False, cancel_futures=True)
        print(f"{green('Videos'.ljust(10))} {tally((saved, 'created'), (auto_accepted, 'auto-accepted'), (auto_rejected, 'auto-rejected'))}")


def apply_implied_tags(articles):
    changed = []
    for a in articles:
        meta = a["meta"]
        tags = meta.get("tags")
        if not isinstance(tags, list):
            continue
        lowered = {str(t).strip().lower() for t in tags}
        add = []
        for tag in tags:
            for implied in IMPLIED_TAGS.get(str(tag).strip(), []):
                if implied.lower() in lowered or any(implied.lower() == x.lower() for x in add):
                    continue
                add.append(implied)
        if add:
            meta["tags"] = tags + add
            changed.append(a)
            change("Implied", a["id"], ", ".join(add), yellow)
    with ThreadPoolExecutor(max_workers=IO_WORKERS) as executor:
        list(executor.map(write_meta, changed))


def run_solid_build():
    project_root = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
    print(cyan("Building site..."))
    clear_bar()
    result = subprocess.run(
        ["npm", "run", "build:solid"],
        cwd=project_root,
        shell=(os.name == "nt"),
    )
    if result.returncode != 0:
        print(red(f"npm run build:solid failed with exit code {result.returncode}"), file=sys.stderr)
        sys.exit(result.returncode)



def extract_citation_video_id(url):
    if not isinstance(url, str):
        return None
    try:
        parsed = urllib.parse.urlparse(url.strip())
    except Exception:
        return None
    host = (parsed.hostname or "").lower()
    if host not in YT_CITATION_HOSTS:
        return None
    if host == "youtu.be":
        vid = parsed.path.strip("/").split("/")[0]
        return vid or None
    if parsed.path == "/watch":
        vid = urllib.parse.parse_qs(parsed.query).get("v", [None])[0]
        return vid or None
    m = YT_SHORT_PATH_RE.match(parsed.path)
    return m.group(2) if m else None


def sync_youtube_citation_pages(articles, content_dir=CONTENT_DIR):
    root = Path(content_dir)
    existing_names = {a["id"] for a in articles} | {
        p.name for p in root.iterdir() if p.is_dir()
    }
    existing_video_articles = {}
    video_citing_titles = {}

    for a in articles:
        meta = a["meta"]
        if a["kind"] == "videos":
            vid = extract_citation_video_id(meta.get(THUMB_FIELD))
            if vid:
                if vid in existing_video_articles and existing_video_articles[vid]["id"] != a["id"]:
                    print(yellow(f"  ! duplicate video {vid}: {existing_video_articles[vid]['id']} & {a['id']}"))
                else:
                    existing_video_articles[vid] = a

        page_title = (meta.get("title") or a["id"]).strip()
        for cite in meta.get("citations") or []:
            if not isinstance(cite, str) or not cite.strip():
                continue
            vid = extract_citation_video_id(cite)
            if vid:
                video_citing_titles.setdefault(vid, set()).add(page_title)

    for vid, existing_art in existing_video_articles.items():
        titles = video_citing_titles.get(vid)
        if titles:
            titles.discard(existing_art["meta"].get("title"))

    created = updated = unchanged = 0
    for vid, citing_titles in video_citing_titles.items():
        if not citing_titles:
            continue
        canonical = f"https://youtu.be/{vid}"
        if vid in existing_video_articles:
            art = existing_video_articles[vid]
            meta = art["meta"]
            current = list(meta.get("tags") or [])
            seen = {str(t).strip().lower() for t in current}
            added = []
            for t in sorted(citing_titles):
                if t.lower() not in seen:
                    current.append(t)
                    seen.add(t.lower())
                    added.append(t)
            if added:
                meta["tags"] = current
                if art.get("indent") is None:
                    art["indent"] = 2
                write_meta(art)
                change("YT Tag", art["id"], dim(", ".join(added)))
                updated += 1
            else:
                unchanged += 1
        else:
            while True:
                folder_id = "".join(secrets.choice(ID_ALPHABET) for _ in range(16))
                if folder_id not in existing_names:
                    existing_names.add(folder_id)
                    break
            folder = root / folder_id
            folder.mkdir(parents=True, exist_ok=False)
            meta = {
                "title": canonical,
                "type": "Videos",
                "tags": sorted(citing_titles),
                THUMB_FIELD: canonical,
            }
            meta_path = folder / "meta.json"
            meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
            articles.append({
                "id": folder_id,
                "folder": folder,
                "meta": meta,
                "kind": "videos",
                "indent": 2,
                "mtime": file_time(meta_path),
                "body_tags": [],
            })
            change("YT Page", folder_id, dim(canonical))
            created += 1

    print(f"{green('YT Pages'.ljust(10))} " + tally((created, "created"), (updated, "updated"), (unchanged, "unchanged")))



def favicon_filename(domain):
    cleaned = re.sub(r"^https?://(www\.)?", "", domain)
    return re.sub(r"[^\w\-.]", "_", cleaned) + ".png"


def build_citation_favicons(articles, workers=16, skip_network=False):
    os.makedirs(FAVICON_DIR, exist_ok=True)
    failed = set(load_json_file(OUT_FAVICON_FAILED) if os.path.exists(OUT_FAVICON_FAILED) else [])

    all_links, all_domains, all_downloads, seen_downloads = set(), set(), [], set()
    for a in articles:
        meta = a["meta"]
        for c in meta.get("citations") or []:
            if isinstance(c, str) and re.match(r"^https?://", c.strip(), re.I):
                url = c.strip()
                all_links.add(url)
                parsed = urllib.parse.urlparse(url)
                if parsed.scheme and parsed.netloc:
                    all_domains.add(f"{parsed.scheme}://{parsed.netloc}")
        page_title = (meta.get("title") or "").strip() or a["id"]
        for dl in meta.get("downloadLinks") or []:
            if not isinstance(dl, dict):
                continue
            url = (dl.get("url") or "").strip()
            label = (dl.get("label") or "").strip()
            if not url or not re.match(r"^https?://", url, re.I) or url in seen_downloads:
                continue
            seen_downloads.add(url)
            all_downloads.append({
                "url": url,
                "label": label or url,
                "page": a["id"],
                "pageTitle": page_title,
            })

    new_failed = set()
    fetched = 0
    if not skip_network:
        todo = sorted(
            d for d in all_domains
            if not os.path.exists(os.path.join(FAVICON_DIR, favicon_filename(d))) and d not in failed
        )

        def fetch_one(domain):
            fpath = os.path.join(FAVICON_DIR, favicon_filename(domain))
            for path in ("/favicon.ico", "/favicon.png"):
                try:
                    req = urllib.request.Request(domain.rstrip("/") + path, headers=FAVICON_HEADERS)
                    with urllib.request.urlopen(req, timeout=5) as r:
                        data = r.read()
                    if len(data) > 100:
                        write_bytes(data, fpath)
                        return domain, True
                except Exception:
                    continue
            return domain, False

        if todo:
            with ThreadPoolExecutor(max_workers=min(workers, 16)) as ex:
                for domain, ok in ex.map(fetch_one, todo):
                    if ok:
                        fetched += 1
                    else:
                        new_failed.add(domain)

    write_json(sorted(failed | new_failed), OUT_FAVICON_FAILED)
    write_json(sorted(all_links), OUT_CITATION_LINKS)
    write_json(all_downloads, OUT_DOWNLOAD_LINKS)
    print(f"{green('Favicons'.ljust(10))} " + tally((len(all_links), "links"), (fetched, "fetched"), (len(new_failed), "new failed")))


if __name__ == '__main__':
    main()
