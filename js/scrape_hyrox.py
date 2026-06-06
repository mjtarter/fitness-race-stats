"""
Hyrox results scraper — results.hyrox.com/season-8/
Fetches 2025 Rome Mixed Doubles (HYROX DOUBLES) results for Matt Tarter.
Exports all result rows to hyrox_results.csv and prints JSON to the console.

Usage:
    python3 scrape_hyrox.py
"""

import asyncio
import csv
import json
from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeout

TARGET_URL = "https://results.hyrox.com/season-8/"
OUTPUT_FILE = "hyrox_results.csv"

# Exact values from the page's <select> elements
RACE_VALUE = "2025 Rome"
DIVISION_VALUE = "HD_ROME25_OVERALL"  # HYROX DOUBLES - Overall (Mixed Doubles)

async def main():
    rows = []

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            viewport={"width": 1280, "height": 900},
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/124.0.0.0 Safari/537.36"
            ),
        )
        page = await context.new_page()

        print(f"Loading {TARGET_URL} ...")
        try:
            await page.goto(TARGET_URL, wait_until="networkidle", timeout=30000)
        except PlaywrightTimeout:
            print("Timed out on networkidle — proceeding.")

        # 1. Select race
        print(f"Selecting race: {RACE_VALUE}")
        await page.select_option('select[name="event_main_group"]', label=RACE_VALUE)
        await page.wait_for_function(
            f"""() => {{
                const sel = document.querySelector('select[name="event"]');
                return sel && [...sel.options].some(o => o.value === '{DIVISION_VALUE}');
            }}""",
            timeout=10000,
        )

        # 2. Select division — this triggers the gender dropdown to add "Mixed"
        print(f"Selecting division: HYROX DOUBLES - Overall ({DIVISION_VALUE})")
        await page.select_option('select[name="event"]', value=DIVISION_VALUE)

        # 3. Wait for "Mixed" to appear in the gender dropdown, then select it
        print("Waiting for Mixed gender option...")
        await page.wait_for_function(
            """() => {
                const sel = document.querySelector('select[name="search[sex]"]');
                return sel && [...sel.options].some(o => o.text.toLowerCase().includes('mixed'));
            }""",
            timeout=10000,
        )

        # Read the actual value of the Mixed option
        mixed_value = await page.evaluate(
            """() => {
                const sel = document.querySelector('select[name="search[sex]"]');
                const opt = [...sel.options].find(o => o.text.toLowerCase().includes('mixed'));
                return opt ? opt.value : null;
            }"""
        )
        print(f"Mixed gender option value: {mixed_value!r}")
        await page.select_option('select[name="search[sex]"]', value=mixed_value)

        # 4. Fill athlete name
        print(f"Entering name: Matt Tarter")
        await page.fill('input[name="search[name]"]', "Tarter")
        await page.fill('input[name="search[firstname]"]', "Matt")

        # 5. Max results per page
        await page.select_option('select[name="num_results"]', value="100")

        # 6. Submit
        print("Clicking Show Results...")
        await page.click("#default-submit")
        await page.wait_for_timeout(3000)

        await page.screenshot(path="screenshot_results.png", full_page=True)
        print("screenshot_results.png saved.")

        # Check for empty results
        page_text = await page.evaluate("() => document.body.innerText")
        if "0 Results" in page_text or "No results found" in page_text:
            print("0 results returned — check screenshot_results.png.")
            await browser.close()
            return

        # Dump page HTML to inspect the result row structure
        page_html = await page.content()
        with open("results_dump.html", "w") as f:
            f.write(page_html)

        # Log all <a> tags found anywhere on the page
        all_links = await page.evaluate("""() =>
            [...document.querySelectorAll('a')].map(a => ({
                text: a.innerText.trim(),
                href: a.href,
                cls: a.className
            }))
        """)
        print(f"All <a> tags on page: {json.dumps(all_links[:20], indent=2)}")

        # Log clickable elements containing "Tarter"
        tarter_els = await page.evaluate("""() =>
            [...document.querySelectorAll('*')].filter(el =>
                el.children.length === 0 && el.innerText && el.innerText.includes('Tarter')
            ).map(el => ({
                tag: el.tagName,
                text: el.innerText.trim(),
                cls: el.className,
                id: el.id
            }))
        """)
        print(f"Elements containing 'Tarter': {json.dumps(tarter_els, indent=2)}")

        # 7. Extract the detail URL from the <a> inside h4.type-relay_member and navigate to it
        print("Finding detail page URL...")
        detail_href = await page.evaluate("""() => {
            const a = document.querySelector('h4.type-relay_member a, h4[class*="relay_member"] a');
            return a ? a.getAttribute('href') : null;
        }""")
        if not detail_href:
            print("Could not find detail link — check results_dump.html.")
            await browser.close()
            return

        detail_url = f"https://results.hyrox.com/season-8/{detail_href}" if detail_href.startswith("?") else detail_href
        print(f"Navigating to detail page: {detail_url}")
        try:
            await page.goto(detail_url, wait_until="networkidle", timeout=20000)
        except PlaywrightTimeout:
            pass

        await page.wait_for_timeout(3000)
        await page.screenshot(path="screenshot_detail.png", full_page=True)
        print("screenshot_detail.png saved.")

        # Dump the detail page HTML for inspection if needed
        detail_html = await page.content()
        with open("detail_dump.html", "w") as f:
            f.write(detail_html)

        # 8. Extract all label/value pairs from the detail page
        # The detail page typically shows splits in a table or definition list
        detail_text = await page.evaluate("() => document.body.innerText")
        with open("detail_text.txt", "w") as f:
            f.write(detail_text)
        print("detail_text.txt saved.")

        # Try extracting from tables on the detail page
        tables = await page.query_selector_all("table")
        for t_idx, table in enumerate(tables):
            t_rows = await table.query_selector_all("tr")
            for tr in t_rows:
                cells = await tr.query_selector_all("td, th")
                values = [(await c.inner_text()).strip() for c in cells]
                if any(values):
                    row = {f"col_{i}": v for i, v in enumerate(values)}
                    row["_table"] = t_idx
                    rows.append(row)

        # Fallback: extract dl/dt/dd pairs (common for splits)
        if not rows:
            keys = [await el.inner_text() for el in await page.query_selector_all("dt, .split-label, [class*='label']")]
            vals = [await el.inner_text() for el in await page.query_selector_all("dd, .split-value, [class*='value']")]
            for k, v in zip(keys, vals):
                rows.append({"label": k.strip(), "value": v.strip()})

        await browser.close()

    if not rows:
        print("No data rows found — check screenshot_results.png.")
        return

    # Write CSV
    all_keys = list(dict.fromkeys(k for row in rows for k in row))
    with open(OUTPUT_FILE, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=all_keys)
        writer.writeheader()
        writer.writerows(rows)

    print(f"\nExported {len(rows)} row(s) to {OUTPUT_FILE}")
    print(json.dumps(rows, indent=2))


if __name__ == "__main__":
    asyncio.run(main())
