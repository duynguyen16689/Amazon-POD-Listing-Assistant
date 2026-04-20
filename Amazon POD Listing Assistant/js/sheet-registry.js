// ========================================
// Sheet Registry — Google Sheets Config
// ========================================

const SheetRegistry = (() => {
  const STORAGE_KEY = 'pod_sheet_registry';

  // Default sheets pre-loaded (user's 2 sheets)
  const DEFAULT_SHEETS = [
    {
      id: 'sheet_name_data',
      label: 'Name Data',
      type: 'name',
      url: 'https://docs.google.com/spreadsheets/d/1JSA0Uq_NLIusmiWqI9y3hwKVB_NlJ1Ewxle_T2lIvXk/edit?gid=450034628#gid=450034628',
      enabled: true,
    },
    {
      id: 'sheet_job_data',
      label: 'Job Data',
      type: 'job',
      url: 'https://docs.google.com/spreadsheets/d/1_NZeFf92MLAjWJu9uqt_1CcfP09qoEMKPOT7gZCjRKo/edit?gid=896701966#gid=896701966',
      enabled: true,
    },
  ];

  // ── Persistence ──────────────────────────────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return null;
  }

  function save(sheets) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
    } catch (_) {}
  }

  function getSheets() {
    return load() || DEFAULT_SHEETS;
  }

  // ── CRUD ─────────────────────────────────────────────────────────────
  function addSheet(entry) {
    const sheets = getSheets();
    // Generate unique id
    const id = 'sheet_' + Date.now();
    const newEntry = {
      id,
      label: entry.label || 'New Sheet',
      type: entry.type || 'other',
      url: entry.url || '',
      enabled: true,
    };
    sheets.push(newEntry);
    save(sheets);
    return newEntry;
  }

  function removeSheet(id) {
    const sheets = getSheets().filter(s => s.id !== id);
    save(sheets);
  }

  function updateSheet(id, partial) {
    const sheets = getSheets().map(s => s.id === id ? { ...s, ...partial } : s);
    save(sheets);
  }

  function toggleSheet(id) {
    const sheets = getSheets().map(s => s.id === id ? { ...s, enabled: !s.enabled } : s);
    save(sheets);
    return sheets.find(s => s.id === id)?.enabled;
  }

  // ── URL helpers ──────────────────────────────────────────────────────
  /**
   * Convert any Google Sheets share URL to a CSV export URL.
   * Supports formats:
   *   /d/{id}/edit?gid={gid}
   *   /d/{id}/edit#gid={gid}
   *   /d/{id}/export?format=csv&gid={gid}   (already correct)
   */
  function buildFetchUrl(entry) {
    const url = entry.url || '';

    // Already a fetch/export URL
    if (url.includes('/export?format=csv')) return url;

    // Extract spreadsheet ID
    const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!idMatch) throw new Error(`Invalid Google Sheets URL: "${url}"`);
    const spreadsheetId = idMatch[1];

    // Extract gid from ?gid=... or #gid=...
    const gidMatch = url.match(/[?&#]gid=(\d+)/);
    const gid = gidMatch ? gidMatch[1] : '0';

    return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
  }

  /**
   * Discover ALL sheet tabs in a Google Sheets file by fetching /htmlview
   * and parsing the embedded JS items array.
   * Returns: { spreadsheetId, tabs: [{name, gid}] }
   */
  async function discoverSheetTabs(entry) {
    const url = entry.url || '';
    const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!idMatch) throw new Error(`Invalid Google Sheets URL: "${url}"`);
    const spreadsheetId = idMatch[1];

    const htmlViewUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/htmlview`;
    const res = await fetch(htmlViewUrl);
    if (!res.ok) throw new Error(`Cannot access Google Sheet (HTTP ${res.status})`);

    const html = await res.text();

    // Parse: items.push({name: "tab name", ..., gid: "123456", ...})
    const tabs = [];
    const regex = /items\.push\(\{name:\s*"([^"]+)"[^}]+gid:\s*"(\d+)"/g;
    let m;
    while ((m = regex.exec(html)) !== null) {
      tabs.push({ name: m[1], gid: m[2] });
    }

    if (tabs.length === 0) {
      // Fallback: single tab using URL gid
      const gidMatch = url.match(/[?&#]gid=(\d+)/);
      tabs.push({ name: entry.label, gid: gidMatch ? gidMatch[1] : '0' });
    }

    return { spreadsheetId, tabs };
  }

  function buildTabFetchUrl(spreadsheetId, gid) {
    return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=csv&gid=${gid}`;
  }

  function getSpreadsheetId(sheet) {
    if (sheet.spreadsheetId) return sheet.spreadsheetId;
    const m = (sheet.url || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return m ? m[1] : null;
  }

  function getTypeLabel(type) {
    const labels = { name: '👤 Name', job: '💼 Job', other: '📊 Other' };
    return labels[type] || labels.other;
  }

  function getTypeColor(type) {
    const colors = { name: 'tag-primary', job: 'tag-info', other: 'tag-success' };
    return colors[type] || colors.other;
  }

  return {
    getSheets,
    addSheet,
    removeSheet,
    updateSheet,
    toggleSheet,
    buildFetchUrl,
    discoverSheetTabs,
    buildTabFetchUrl,
    getSpreadsheetId,
    getTypeLabel,
    getTypeColor,
  };
})();
