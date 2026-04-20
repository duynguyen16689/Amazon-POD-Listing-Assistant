// ========================================
// File Parser — Google Sheets POE format
// Spec: §7.3, §10.1, §10.2, §10.3
// ========================================

const Parser = (() => {

  // ── Spec §10.1: Column name mapping from Google Sheets POE export ────
  // Aliases cover: exact match, lowercase variant, alternate wordings
  const SEARCH_TERM_COLUMNS = {
    // Core search term
    search_term: [
      'search term', 'search_term', 'keyword', 'term',
    ],
    // Volume — spec: "Search Volume (Past 360 days)"
    search_volume: [
      'search volume (past 360 days)',
      'search volume (past 90 days)',
      'search volume', 'search_volume', 'volume', 'total count',
    ],
    // Growth 90d — spec: "Search Volume Growth (Past 90 days)"
    growth_90: [
      'search volume growth (past 90 days)',
      'search volume growth (past 90 days) (%)',
      'growth (past 90 days)',
      'growth 90 days', 'growth_90', 'growth 90',
    ],
    // Growth 180d — spec: "Search Volume Growth (Past 180 days)"
    growth_180: [
      'search volume growth (past 180 days)',
      'search volume growth (past 180 days) (%)',
      'growth (past 180 days)',
      'growth 180 days', 'growth_180', 'growth 180',
    ],
    // Click Share — spec: "Click Share (Past 360 days)"
    click_share: [
      'click share (past 360 days)',
      'click share (past 360 days) (%)',
      'click share (past 90 days)',
      'click share (%)',
      'click share', 'click_share',
    ],
    // Search Conversion — spec: "Search Conversion Rate (Past 360 days)"
    search_conversion: [
      'search conversion rate (past 360 days)',
      'search conversion rate (past 360 days) (%)',
      'search conversion rate (%)',
      'search conversion rate', 'search conversion', 'conversion rate', 'conversion',
    ],
    // Top Clicked Products — Title columns (ASIN stored separately)
    top_clicked_1_title: [
      'top clicked product #1 title', 'top clicked product 1 title',
      'top clicked asin #1 title', 'top clicked 1 title',
      '#1 top clicked product title',
      'top clicked product #1', 'top clicked asin 1', 'top clicked 1',
    ],
    top_clicked_1_asin: [
      'top clicked product #1 asin', 'top clicked product 1 asin',
      'top clicked asin #1', 'top clicked 1 asin',
      '#1 top clicked product asin',
    ],
    top_clicked_2_title: [
      'top clicked product #2 title', 'top clicked product 2 title',
      'top clicked asin #2 title', 'top clicked 2 title',
      '#2 top clicked product title',
      'top clicked product #2', 'top clicked asin 2', 'top clicked 2',
    ],
    top_clicked_2_asin: [
      'top clicked product #2 asin', 'top clicked product 2 asin',
      'top clicked asin #2', 'top clicked 2 asin',
      '#2 top clicked product asin',
    ],
    top_clicked_3_title: [
      'top clicked product #3 title', 'top clicked product 3 title',
      'top clicked asin #3 title', 'top clicked 3 title',
      '#3 top clicked product title',
      'top clicked product #3', 'top clicked asin 3', 'top clicked 3',
    ],
    top_clicked_3_asin: [
      'top clicked product #3 asin', 'top clicked product 3 asin',
      'top clicked asin #3', 'top clicked 3 asin',
      '#3 top clicked product asin',
    ],
  };

  // Numeric fields (need parsing)
  const NUMERIC_KEYS = new Set([
    'search_volume', 'growth_90', 'growth_180', 'click_share', 'search_conversion',
  ]);

  // ── detectFileType ───────────────────────────────────────────────────
  function detectFileType(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    if (ext === 'csv') return 'csv';
    if (ext === 'tsv' || ext === 'txt') return 'tsv';
    if (ext === 'xlsx' || ext === 'xls') return 'xlsx';
    return 'csv';
  }

  // ── mapColumns: find best-matching column index per key ───────────────
  function mapColumns(headers, schema) {
    const map = {};
    for (const [key, aliases] of Object.entries(schema)) {
      map[key] = -1;
      for (const alias of aliases) {
        // Try exact match first, then includes
        let idx = headers.findIndex(h => h === alias);
        if (idx === -1) idx = headers.findIndex(h => h.includes(alias));
        if (idx !== -1) { map[key] = idx; break; }
      }
    }
    return map;
  }

  // ── cleanValue: spec §10.2 normalize numerics ────────────────────────
  function cleanValue(key, raw) {
    if (raw == null || raw === '') return null;
    let val = String(raw).trim();

    if (NUMERIC_KEYS.has(key)) {
      val = val.replace(/%/g, '').replace(/\$/g, '').replace(/,/g, '');
      // Range like "10-20" → midpoint
      if (/^\d[\d.]*-[\d.]+$/.test(val)) {
        const parts = val.split('-').map(Number);
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
          return (parts[0] + parts[1]) / 2;
        }
      }
      const num = parseFloat(val);
      return isNaN(num) ? null : num;
    }

    // Spec §10.3: normalize search_term text
    if (key === 'search_term') {
      return val.toLowerCase().trim().replace(/\s+/g, ' ');
    }

    return val.trim();
  }

  // ── processRows: shared row parsing ─────────────────────────────────
  function processRows(rawRows, headers, nicheName, mode) {
    const columnMap = mapColumns(headers, SEARCH_TERM_COLUMNS);
    const rows = [];

    for (const row of rawRows) {
      if (!row.some(cell => cell !== '' && cell != null)) continue;

      const obj = {
        niche_name: nicheName,          // spec §7.3: customer_need from tab name
        customer_need: nicheName,
        data_mode: mode,                // spec §10.4: mode from sheet type
      };

      for (const [key, colIndex] of Object.entries(columnMap)) {
        obj[key] = colIndex !== -1 && colIndex < row.length
          ? cleanValue(key, row[colIndex])
          : null;
      }

      // Normalize: click_share and search_conversion — convert % values
      // POE exports sometimes give 3.7 (meaning 3.7%), sometimes 0.037 (fraction)
      // If click_share > 1 then it's already a percentage → divide by 100
      if (obj.click_share != null && obj.click_share > 1) {
        obj.click_share = obj.click_share / 100;
      }
      if (obj.search_conversion != null && obj.search_conversion > 1) {
        obj.search_conversion = obj.search_conversion / 100;
      }

      // Convenience alias: top_clicked_1, top_clicked_2, top_clicked_3
      // (legacy field used in AI prompt and display)
      obj.top_clicked_1 = obj.top_clicked_1_title || null;
      obj.top_clicked_2 = obj.top_clicked_2_title || null;
      obj.top_clicked_3 = obj.top_clicked_3_title || null;

      // Only keep rows with a valid search_term
      if (obj.search_term && obj.search_term.length > 1) {
        rows.push(obj);
      }
    }

    return rows;
  }

  // ── parseCsvText: main Google Sheets parser ──────────────────────────
  // Google Sheets POE format:
  //   Row 0 (1): "Niche Name: xxx" metadata
  //   Row 1-3: other metadata (ignored)
  //   Row 4 (5): actual column headers
  //   Row 5+: data rows
  function parseCsvText(csvText, tabName, mode) {
    const parsed = Papa.parse(csvText, {
      skipEmptyLines: false,
      delimiter: ',',
    });

    const allRows = parsed.data;
    if (!allRows || allRows.length < 5) {
      throw new Error(`Tab "${tabName}" has insufficient data (needs at least 5 rows)`);
    }

    // Extract niche name from row 0 cell 0
    let nicheName = tabName;
    const row0val = String(allRows[0]?.[0] || '').replace(/^\uFEFF/, '').trim();
    const nameMatch = row0val.match(/^Niche Name:\s*(.+)$/i);
    if (nameMatch) {
      nicheName = nameMatch[1].trim();
    } else if (row0val && row0val.toLowerCase() !== 'niche name') {
      nicheName = row0val;
    }

    // Row 4 (index 4) = headers
    const headerRow = allRows[4];
    if (!headerRow || headerRow.every(h => !h)) {
      throw new Error(`Tab "${tabName}" missing header row at row 5`);
    }

    const headers = headerRow.map(h => String(h || '').trim().toLowerCase());
    const dataRows = allRows.slice(5);

    const rows = processRows(dataRows, headers, nicheName, mode || 'mixed');

    if (rows.length === 0) {
      throw new Error(`Tab "${tabName}" has no valid data rows`);
    }

    return {
      tabName,
      nicheName,
      mode: mode || 'mixed',
      headers,
      columnMap: mapColumns(headers, SEARCH_TERM_COLUMNS),
      rows,
      totalRows: rows.length,
    };
  }

  // ── parseFile: upload CSV/XLSX ───────────────────────────────────────
  function parseFile(file, mode) {
    return new Promise((resolve, reject) => {
      const type = detectFileType(file.name);
      const tabName = file.name.replace(/\.[^.]+$/, '');

      if (type === 'xlsx') {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const wb = XLSX.read(e.target.result, { type: 'array' });
            const allRows = [];
            for (const sheetName of wb.SheetNames) {
              const sheet = wb.Sheets[sheetName];
              const jsonData = XLSX.utils.sheet_to_json(sheet, { header: 1 });
              try {
                const result = parseCsvText(
                  Papa.unparse(jsonData),
                  sheetName,
                  mode
                );
                allRows.push(...result.rows);
              } catch (e) { /* skip invalid sheets */ }
            }
            resolve({ tabName, rows: allRows, totalRows: allRows.length });
          } catch (err) {
            reject(new Error(`Failed to parse XLSX: ${err.message}`));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsArrayBuffer(file);
      } else {
        Papa.parse(file, {
          skipEmptyLines: false,
          complete: (results) => {
            try {
              const result = parseCsvText(
                results.data.map(r => r.join(',')).join('\n'),
                tabName,
                mode
              );
              resolve(result);
            } catch (err) {
              reject(new Error(`Failed to parse CSV: ${err.message}`));
            }
          },
          error: (err) => reject(new Error(`Parse error: ${err.message}`)),
        });
      }
    });
  }

  return { parseCsvText, parseFile, detectFileType, mapColumns, SEARCH_TERM_COLUMNS };
})();
