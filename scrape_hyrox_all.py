"""
Hyrox 2025 Rome full results scraper
Outputs competitors-rome2025.js with new Competitor(...) entries

Usage:
    python3 scrape_hyrox_all.py

Options (edit constants below):
    DIVISIONS_TO_RUN   — if non-empty, only divisions whose label contains one of
                         these strings (case-insensitive) will be scraped.
                         Set to [] to scrape ALL divisions.
    HEADLESS           — set False to watch the browser
"""

import asyncio
import json
import os
import re
from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeout

BASE_URL = "https://results.hyrox.com/season-8/"
RACE_LABEL = "2025 Rome"
OUTPUT_FILE = "js/competitors-rome2025.js"
HEADLESS = True

# Whitelist: only scrape divisions whose label contains one of these strings.
# Set to [] to scrape all divisions.
DIVISIONS_TO_RUN = ["HYROX DOUBLES - Saturday"]

# Whitelist: only scrape gender options whose text contains one of these strings.
# Set to [] to scrape all genders.
GENDERS_TO_RUN = ["mixed"]

# Stop after this many competitors (for testing). Set to 0 for no limit.
MAX_COMPETITORS = 0

UA = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


# ---------------------------------------------------------------------------
# Page helpers
# ---------------------------------------------------------------------------

async def goto(page, url, timeout=30000):
    try:
        await page.goto(url, wait_until="networkidle", timeout=timeout)
    except PlaywrightTimeout:
        pass


async def discover_divisions(page):
    """Return [{value, label}] for every division available under 2025 Rome."""
    await goto(page, BASE_URL)
    await page.select_option('select[name="event_main_group"]', label=RACE_LABEL)
    await page.wait_for_timeout(2000)
    return await page.evaluate("""() => {
        const sel = document.querySelector('select[name="event"]');
        return [...sel.options]
            .filter(o => o.value)
            .map(o => ({ value: o.value, label: o.text.trim() }));
    }""")


async def get_sex_value(page, division_value):
    """
    After selecting a division, read the available sex options.
    Returns the value that means 'show all' (empty/%) or the only non-empty option.
    """
    options = await page.evaluate("""() => {
        const sel = document.querySelector('select[name="search[sex]"]');
        if (!sel) return [];
        return [...sel.options].map(o => ({ value: o.value, text: o.text.trim() }));
    }""")
    if not options:
        return "%"
    # Prefer an explicit "all" option, otherwise return each value individually
    for opt in options:
        if opt["value"] in ("%", "", "all") or "all" in opt["text"].lower():
            return opt["value"]
    # Fall back to no filter
    return "%"


# ---------------------------------------------------------------------------
# Collect all competitor idps for a division
# ---------------------------------------------------------------------------

async def load_division(page, division_value):
    """Select race + division on the search form. Returns available gender options."""
    await goto(page, BASE_URL)
    await page.select_option('select[name="event_main_group"]', label=RACE_LABEL)
    await page.wait_for_function(
        f"""() => {{
            const sel = document.querySelector('select[name="event"]');
            return sel && [...sel.options].some(o => o.value === '{division_value}');
        }}""",
        timeout=10000,
    )
    await page.select_option('select[name="event"]', value=division_value)
    await page.wait_for_timeout(1500)
    return await page.evaluate("""() => {
        const sel = document.querySelector('select[name="search[sex]"]');
        if (!sel) return [];
        return [...sel.options]
            .filter(o => o.value)
            .map(o => ({ value: o.value, text: o.text.trim() }));
    }""")


async def collect_idps_for_gender(page, division_value, gender_value):
    """
    Submit the search form for one gender and paginate through all results,
    returning a list of (idp, raw_name) tuples.
    Uses URL-based pagination (page=N) for reliability.
    """
    idps = []
    seen = set()

    # Build explicit pagination URLs with all parameters (session-independent)
    list_url = (
        f"{BASE_URL}?pid=list&pidp=ranking_nav&ranking=time_finish_netto"
        f"&event={division_value}&num_results=100"
        f"&search%5Bsex%5D={gender_value}"
        f"&search%5Bage_class%5D=%25&search%5Bnation%5D=%25"
    )

    page_num = 1
    while True:
        url = list_url if page_num == 1 else f"{list_url}&page={page_num}"
        await goto(page, url)
        await page.wait_for_timeout(2500)

        body_text = await page.evaluate("() => document.body.innerText")
        if "0 Results" in body_text or "No results found" in body_text:
            break

        new_items = await page.evaluate("""() => {
            const base = window.location.origin + window.location.pathname;
            const items = [];
            document.querySelectorAll('a').forEach(a => {
                const href = a.getAttribute('href') || '';
                const m = href.match(/[?&]idp=([^&]+)/);
                if (m) {
                    const fullUrl = href.startsWith('http') ? href : base + href;
                    items.push({ idp: m[1], href: fullUrl, name: a.innerText.trim() });
                }
            });
            const seen = new Set();
            return items.filter(i => !seen.has(i.idp) && seen.add(i.idp));
        }""")

        if not new_items:
            break

        added = 0
        for item in new_items:
            if item["idp"] not in seen:
                seen.add(item["idp"])
                idps.append((item["idp"], item["href"], item["name"]))
                added += 1

        print(f"      Page {page_num}: +{added} new (running total {len(idps)})")

        if added == 0:
            break

        page_num += 1

    return idps


async def collect_idps_for_division(page, division_value, division_label):
    """
    Iterate through all gender options for this division and collect every idp.
    Returns list of (idp, raw_name, gender_str) tuples.
    """
    all_idps = []
    seen = set()

    gender_options = await load_division(page, division_value)
    if not gender_options:
        gender_options = [{"value": "%", "text": "All"}]

    for opt in gender_options:
        if GENDERS_TO_RUN and not any(
            term.lower() in opt["text"].lower() for term in GENDERS_TO_RUN
        ):
            print(f"    Skipping gender: {opt['text']}")
            continue
        gender_str = infer_gender_from_option(opt["text"])
        print(f"    Gender option: {opt['text']} → {gender_str}")

        # Re-load the division form for each gender pass
        await load_division(page, division_value)

        idps = await collect_idps_for_gender(page, division_value, opt["value"])
        for idp, href, name in idps:
            if idp not in seen:
                seen.add(idp)
                all_idps.append((idp, href, name, gender_str))

    return all_idps


# ---------------------------------------------------------------------------
# Scrape a single competitor's detail page
# ---------------------------------------------------------------------------

async def scrape_detail_page(page, detail_url, name_hint=""):
    await goto(page, detail_url, timeout=20000)
    await page.wait_for_timeout(1000)

    return await page.evaluate(r"""() => {
        const r = {
            name: null, nationality: null,
            race: null, division: null, ageGroup: null, totalTime: null,
            skiErg: null, sledPush: null, sledPull: null, burpees: null,
            row: null, farmersCarry: null, lunges: null, wallBalls: null,
            runTotal: null,
        };

        // --- splits table (label → value) ---
        document.querySelectorAll('table').forEach(table => {
            table.querySelectorAll('tr').forEach(tr => {
                const cells = [...tr.querySelectorAll('td, th')].map(c => c.innerText.trim());
                if (cells.length < 2) return;
                const key = cells[0].toLowerCase();
                const val = cells[1];
                if (!val || val === '–') return;
                // Skip cumulative split rows (e.g. "1000m SkiErg In", "Rox Out")
                if (key.endsWith(' in') || key.endsWith(' out') || key.startsWith('rox ')) return;

                if (key === 'race') r.race = val;
                else if (key === 'division') r.division = val;
                else if (key.includes('age group')) r.ageGroup = val;
                else if (key.includes('overall time')) r.totalTime = val;
                else if (key.includes('skierg') || key.includes('ski erg')) r.skiErg = val;
                else if (key.includes('sled push')) r.sledPush = val;
                else if (key.includes('sled pull')) r.sledPull = val;
                else if (key.includes('burpee')) r.burpees = val;
                else if ((key.includes('row') || key === '1000m row') && !key.includes('roxzone')) r.row = val;
                else if (key.includes('farmers') || key.includes('carry')) r.farmersCarry = val;
                else if (key.includes('lunge')) r.lunges = val;
                else if (key.includes('wall ball')) r.wallBalls = val;
                else if (key === 'run total') r.runTotal = val;
            });
        });

        // --- name and nationality ---
        // Try 1: relay member cells "Last, First (NAT)" (_FCO-style pages)
        const memberNames = [];
        const seenNames = new Set();
        document.querySelectorAll('td').forEach(td => {
            const raw = td.innerText.trim();
            const m = raw.match(/^([^,(]+),\s*([^(]+)\s*\(([A-Z]{3})\)/);
            if (m) {
                const fullName = `${m[2].trim()} ${m[1].trim()}`;
                if (!seenNames.has(fullName)) {
                    seenNames.add(fullName);
                    memberNames.push(fullName);
                    if (!r.nationality) r.nationality = m[3];
                }
            }
        });
        if (memberNames.length > 0) r.name = memberNames.join(', ');

        // Try 2: f-__fullname cells (pid=list detail pages) — "Last, First" format
        if (!r.name) {
            const nameCells = [...document.querySelectorAll('td[class*="f-__fullname"]')];
            const listNames = [];
            nameCells.forEach(td => {
                const raw = td.innerText.trim();
                const parts = raw.split(',');
                if (parts.length >= 2) {
                    const converted = `${parts[1].trim()} ${parts[0].trim()}`;
                    if (!seenNames.has(converted)) {
                        seenNames.add(converted);
                        listNames.push(converted);
                    }
                } else if (raw && !seenNames.has(raw)) {
                    seenNames.add(raw);
                    listNames.push(raw);
                }
            });
            if (listNames.length > 0) r.name = listNames.join(', ');
        }

        // Nationality: search entire page text for "(ABC)" 3-letter country codes
        if (!r.nationality) {
            const allText = document.body.innerText || '';
            const m = allText.match(/\(([A-Z]{3})\)/);
            if (m) r.nationality = m[1];
        }

        // Nationality fallback: flag image src or class
        if (!r.nationality) {
            const flag = document.querySelector('img[class*="flag"], span[class*="flag"]');
            if (flag) {
                const src = (flag.src || flag.className || '');
                const m = src.match(/[_-]([a-z]{2,3})[._]/i);
                if (m) r.nationality = m[1].toUpperCase();
            }
        }

        return r;
    }""")


# ---------------------------------------------------------------------------
# Formatting helpers
# ---------------------------------------------------------------------------

def parse_name_hint(raw):
    """
    Convert list-page name hint to 'First Last' format.
    - Non-_FCO entries: "Last, First" → "First Last"
    - _FCO entries: "First1 Last1, First1 Last1, First2 Last2" (deduplicated, already correct order)
    """
    raw = raw.strip()
    parts = [p.strip() for p in raw.split(',') if p.strip()]
    if not parts:
        return raw

    if len(parts) == 2:
        # Single person "Last, First" format
        return f"{parts[1].strip()} {parts[0].strip()}"

    # Multiple parts — deduplicate while preserving order (already First Last)
    seen, names = set(), []
    for part in parts:
        if part not in seen:
            seen.add(part)
            names.append(part)
    return ', '.join(names)


def normalize_time(t):
    if not t:
        return "0:00:00"
    t = str(t).strip()
    parts = t.split(":")
    if len(parts) == 3:
        return f"{int(parts[0])}:{parts[1]}:{parts[2]}"
    return t


def infer_gender(label):
    low = label.lower()
    if "female" in low or "women" in low:
        return "female"
    if "mixed" in low:
        return "mixed"
    return "male"


def infer_gender_from_option(option_text):
    low = option_text.lower()
    if "female" in low or "women" in low or "woman" in low or low == "w":
        return "female"
    if "mixed" in low or low == "x":
        return "mixed"
    return "male"


def infer_division_type(label):
    low = label.lower()
    if "pro" in low:
        return "pro"
    if "doubles" in low or "relay" in low:
        return "doubles"
    return "open"


def to_js_line(comp, gender, division_type):
    def q(v):
        return str(v or "Unknown").replace("\\", "\\\\").replace('"', '\\"')

    name = q(comp.get("name"))
    race = "2025 Rome"
    division = division_type
    nat = q(comp.get("nationality"))
    workout = normalize_time(comp.get("totalTime"))
    age = q(comp.get("ageGroup"))
    ski = normalize_time(comp.get("skiErg"))
    push = normalize_time(comp.get("sledPush"))
    pull = normalize_time(comp.get("sledPull"))
    burp = normalize_time(comp.get("burpees"))
    row = normalize_time(comp.get("row"))
    carry = normalize_time(comp.get("farmersCarry"))
    lunge = normalize_time(comp.get("lunges"))
    wall = normalize_time(comp.get("wallBalls"))
    run = normalize_time(comp.get("runTotal"))

    return (
        f'  new Competitor("{name}", "{race}", "{division}", "{gender}", '
        f'"{nat}", "{workout}", "{age}", '
        f'"{ski}", "{push}", "{pull}", "{burp}", '
        f'"{row}", "{carry}", "{lunge}", "{wall}", "{run}")'
    )


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

CHECKPOINT_FILE = "scrape_checkpoint.json"


def load_checkpoint():
    """Return set of already-scraped idps and list of already-written JS lines."""
    if not os.path.exists(CHECKPOINT_FILE):
        return set(), []
    with open(CHECKPOINT_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return set(data.get("done_idps", [])), data.get("lines", [])


def save_checkpoint(done_idps, lines):
    with open(CHECKPOINT_FILE, "w", encoding="utf-8") as f:
        json.dump({"done_idps": list(done_idps), "lines": lines}, f)


def flush_js(lines):
    js = (
        'import Competitor from "./Competitor.js";\n\n'
        'const competitors = [\n'
        + ',\n'.join(lines)
        + '\n];\n\nexport default competitors;\n'
    )
    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(js)


async def main():
    done_idps, all_lines = load_checkpoint()
    if done_idps:
        print(f"Resuming from checkpoint: {len(done_idps)} already done, {len(all_lines)} lines saved.")

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=HEADLESS)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 900},
            user_agent=UA,
        )
        page = await context.new_page()

        divisions = await discover_divisions(page)
        print(f"Found {len(divisions)} divisions for {RACE_LABEL}:")
        for d in divisions:
            print(f"  {d['value']:30s}  {d['label']}")

        for div in divisions:
            if DIVISIONS_TO_RUN and not any(
                term.lower() in div["label"].lower() for term in DIVISIONS_TO_RUN
            ):
                print(f"\nSkipping: {div['label']}")
                continue

            gender = infer_gender(div["label"])
            division_type = infer_division_type(div["label"])
            print(f"\n=== {div['label']} (gender={gender}, type={division_type}) ===")

            idps = await collect_idps_for_division(page, div["value"], div["label"])
            print(f"  Collected {len(idps)} competitor IDs")

            for i, (idp, detail_url, name_hint, gender) in enumerate(idps):
                if MAX_COMPETITORS and i >= MAX_COMPETITORS:
                    print(f"  Reached MAX_COMPETITORS={MAX_COMPETITORS}, stopping.")
                    break

                if idp in done_idps:
                    print(f"  [{i+1}/{len(idps)}] {idp}  (already done, skipping)")
                    continue

                print(f"  [{i+1}/{len(idps)}] {idp}  ({name_hint[:40]})  [{gender}]")
                try:
                    data = await scrape_detail_page(page, detail_url, name_hint)
                    if data:
                        extracted = data.get('name') or ''
                        # Use name_hint if detail page gave nothing or just a single word
                        if not extracted or ' ' not in extracted:
                            data['name'] = parse_name_hint(name_hint)
                        all_lines.append(to_js_line(data, gender, division_type))
                        print(f"    → {data.get('name')} | {data.get('totalTime')} | ski:{data.get('skiErg')}")
                except Exception as e:
                    print(f"  ERROR scraping {idp}: {e} — skipping")

                done_idps.add(idp)
                save_checkpoint(done_idps, all_lines)
                await asyncio.sleep(0.8)

        await browser.close()

    flush_js(all_lines)
    print(f"\nDone. Wrote {len(all_lines)} competitors to {OUTPUT_FILE}")

    # Clean up checkpoint on successful completion
    if os.path.exists(CHECKPOINT_FILE):
        os.remove(CHECKPOINT_FILE)


if __name__ == "__main__":
    asyncio.run(main())
