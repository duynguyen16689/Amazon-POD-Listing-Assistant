"""
Google Sheets loader (v3) — hỗ trợ đầy đủ:

Tab discovery ưu tiên theo thứ tự:
1. Sheets API v4 với Google API key (tốt nhất, hỗ trợ mọi public/shared sheet)
2. Google Sheets JSON feed (chỉ với sheet publish-to-web)
3. Fallback CSV probe — thử GID từ URL rồi brute-force common GIDs
4. Fallback: [{name: 'Tab đang xem', gid: <gid từ URL hoặc 0>}]

CSV fetching dùng export URL (không cần auth cho shared sheet).

Lưu ý:
- Sheet "anyone with link can view" → cần API key để list tabs
- Sheet "publish to web" → JSON feed hoạt động, không cần API key
- API key lấy tại: console.cloud.google.com → Sheets API → Credentials
"""
import re
import io
import json

import requests
import pandas as pd


SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets"


# ─────────────────────────────────────────────────────────────
#  URL helpers
# ─────────────────────────────────────────────────────────────

def extract_sheet_id(url: str) -> str | None:
    """Extract spreadsheet ID from any Google Sheets URL."""
    m = re.search(r"/spreadsheets/d/([a-zA-Z0-9_-]+)", url)
    return m.group(1) if m else None


def extract_gid_from_url(url: str) -> str | None:
    """Extract currently active GID from URL fragment/param."""
    m = re.search(r"[?&#]gid=(\d+)", url)
    return m.group(1) if m else None


# ─────────────────────────────────────────────────────────────
#  Tab discovery — priority order
# ─────────────────────────────────────────────────────────────

def get_sheet_tabs(sheet_id: str, api_key: str = "", hint_gid: str = "") -> list[dict]:
    """
    Discover all tabs in a Google Sheet.

    Args:
        sheet_id:  The spreadsheet ID
        api_key:   Google Sheets API key (optional but recommended)
        hint_gid:  GID extracted from the URL (used as fallback hint)

    Returns:
        list of {name, gid}
    """
    # Method 1: Sheets API v4 (best — works for any shared/public sheet)
    if api_key:
        tabs = _get_tabs_via_api_v4(sheet_id, api_key)
        if tabs:
            return tabs

    # Method 2: htmlview page parsing (works for shared sheets without API key)
    tabs = _get_tabs_via_htmlview(sheet_id)
    if tabs:
        return tabs

    # Method 3: JSON feed (published-to-web sheets only)
    tabs = _get_tabs_via_feed(sheet_id)
    if tabs:
        return tabs

    # Method 4: CSV probe — try known/hint GIDs
    tabs = _get_tabs_via_csv_probe(sheet_id, hint_gid)
    if tabs:
        return tabs

    # Method 5: Fallback — return hint GID or default
    fallback_gid = hint_gid or "0"
    fallback_name = f"Tab (GID={fallback_gid})" if hint_gid else "Sheet1 (default)"
    return [{"name": fallback_name, "gid": fallback_gid}]


def _get_tabs_via_api_v4(sheet_id: str, api_key: str) -> list[dict]:
    """
    Method 1: Google Sheets API v4.
    Works for any sheet that is at least 'anyone with link can view'.
    Requires a valid Google API key with Sheets API enabled.
    """
    url = (
        f"{SHEETS_API_BASE}/{sheet_id}"
        f"?fields=sheets.properties(sheetId,title,index)"
        f"&key={api_key}"
    )
    try:
        resp = requests.get(url, timeout=15, headers=_headers())
        if resp.status_code != 200:
            return []
        data = resp.json()
        sheets = data.get("sheets", [])
        tabs = []
        for s in sorted(sheets, key=lambda x: x["properties"].get("index", 0)):
            props = s.get("properties", {})
            tabs.append({
                "name": props.get("title", "Sheet"),
                "gid": str(props.get("sheetId", "0")),
            })
        return tabs
    except Exception:
        return []


def _get_tabs_via_htmlview(sheet_id: str) -> list[dict]:
    """
    Method 2: Parse /htmlview page.
    This exactly mirrors the Web App's logic to fetch tabs from any shared sheet
    without requiring an API Key or 'publish to web'.
    """
    url = f"https://docs.google.com/spreadsheets/d/{sheet_id}/htmlview"
    try:
        resp = requests.get(url, timeout=12, headers=_headers())
        if resp.status_code != 200:
            return []
        
        # Look for JS: items.push({name: "tab name", ..., gid: "123456", ...})
        pattern = r'items\.push\(\{name:\s*"([^"]+)"[^}]+gid:\s*"(\d+)"'
        matches = re.findall(pattern, resp.text)
        
        tabs = []
        for name, gid in matches:
            tabs.append({"name": name, "gid": gid})
        return tabs
    except Exception:
        return []


def _get_tabs_via_feed(sheet_id: str) -> list[dict]:
    """
    Method 2: Google Sheets JSON feed.
    Only works for sheets published-to-web (File → Share → Publish to web).
    """
    url = (
        f"https://spreadsheets.google.com/feeds/worksheets"
        f"/{sheet_id}/public/basic?alt=json"
    )
    try:
        resp = requests.get(url, timeout=12, headers=_headers())
        if resp.status_code != 200:
            return []
        data = json.loads(resp.text)
        entries = data.get("feed", {}).get("entry", [])
        if not entries:
            return []
        tabs = []
        for entry in entries:
            title = entry.get("title", {}).get("$t", "Sheet")
            gid = "0"
            for link in entry.get("link", []):
                href = link.get("href", "")
                gid_m = re.search(r"/(\d+)$", href)
                if gid_m:
                    gid = gid_m.group(1)
                    break
            tabs.append({"name": title, "gid": gid})
        return tabs
    except Exception:
        return []


def _get_tabs_via_csv_probe(sheet_id: str, hint_gid: str = "") -> list[dict]:
    """
    Method 3: Try to fetch CSV from hint GID + common fallbacks.
    If we can fetch the CSV, we know the GID is valid.
    Returns single-tab list with the working GID.
    """
    gids_to_try = []
    if hint_gid and hint_gid != "0":
        gids_to_try.append(hint_gid)
    gids_to_try.append("0")   # default first tab

    for gid in gids_to_try:
        try:
            csv_text = fetch_sheet_as_csv(sheet_id, gid)
            if csv_text and len(csv_text) > 10:
                # We got data — return this as a single tab
                name = f"Tab (GID={gid})" if gid != "0" else "Sheet1"
                return [{"name": name, "gid": gid}]
        except Exception:
            continue
    return []


# ─────────────────────────────────────────────────────────────
#  CSV fetching
# ─────────────────────────────────────────────────────────────

def fetch_sheet_as_csv(sheet_id: str, gid: str = "0") -> str:
    """Fetch a sheet tab as CSV text via public export URL."""
    url = (
        f"https://docs.google.com/spreadsheets/d/{sheet_id}"
        f"/export?format=csv&gid={gid}"
    )
    resp = requests.get(url, timeout=30, headers=_headers())
    resp.raise_for_status()
    return resp.text


def csv_text_to_records(csv_text: str) -> list[dict]:
    """Parse CSV text into list of row dicts. Normalises column names."""
    df = pd.read_csv(io.StringIO(csv_text))
    df.columns = [c.strip().lower().replace(" ", "_") for c in df.columns]
    if "search_term" in df.columns:
        df = df[df["search_term"].notna() & (df["search_term"].astype(str).str.strip() != "")]
    return df.to_dict(orient="records")


# ─────────────────────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────────────────────

def _headers() -> dict:
    return {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        ),
        "Accept-Language": "en-US,en;q=0.9",
    }
