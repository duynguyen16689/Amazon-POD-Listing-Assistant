// ============================================================
// TrademarkChecker — Kiểm tra trademark trong bundle content
// Port từ C# TrademarkChecker.cs (CreateListingFile.Infrastructure)
//
// Tối ưu performance (giống C#):
//   - Pure alphanumeric single-word → Set (O(1) lookup)
//   - Complex / multi-word / special chars → chunked compiled RegExp
//
// Data source: Google Sheet CSV qua /api/trademark-csv proxy
// Cache: localStorage với TTL 24h
// ============================================================

const TrademarkChecker = (() => {

  const SHEET_URL_DEFAULT =
    'https://docs.google.com/spreadsheets/d/1Zj7lWnWJWhgYvD-e2isuM7VQ4mQLgDByRCsYFz8kY5Y/export?format=csv&gid=0';

  const CACHE_KEY      = 'trademark_cache_v1';
  const CACHE_TTL_MS   = 24 * 60 * 60 * 1000; // 24 giờ
  const CHUNK_SIZE     = 500;                  // max patterns per RegExp (tránh stack overflow)
  const MAX_RETRIES    = 3;
  const PURE_WORD_RE   = /^[a-zA-Z0-9]+$/;

  // ── Internal state ─────────────────────────────────────────
  let _singleWordSet   = new Set();   // lowercase pure-alphanumeric trademarks
  let _complexRegexes  = [];          // chunked compiled RegExp cho multi-word / special
  let _isLoaded        = false;
  let _count           = 0;

  // ── Utilities ──────────────────────────────────────────────

  function _delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  /** JS equivalent of C# Regex.Escape() */
  function _regexEscape(str) {
    return str.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
  }

  /**
   * Port of C# BuildFlexiblePattern():
   * Add \b word boundary only when char at boundary is alphanumeric.
   */
  function _buildFlexiblePattern(trademark) {
    const escaped = _regexEscape(trademark);
    const prefix  = /^[a-zA-Z0-9]/.test(trademark) ? '\\b' : '';
    const suffix  = /[a-zA-Z0-9]$/.test(trademark) ? '\\b' : '';
    return prefix + escaped + suffix;
  }

  // ── CSV Parser ─────────────────────────────────────────────
  // Port of C# ParseCsv() — handles quoted fields with escaped ""

  function _parseCsv(csv) {
    const lines    = csv.split(/\r\n|\r|\n/);
    const keywords = [];

    for (let i = 1; i < lines.length; i++) { // i=1: skip header row
      const line = lines[i].trim();
      if (!line) continue;

      let value;
      if (line.startsWith('"')) {
        // Quoted field — find closing quote
        let end = 1;
        while (end < line.length) {
          if (line[end] === '"') {
            if (end + 1 < line.length && line[end + 1] === '"') { end += 2; continue; }
            break;
          }
          end++;
        }
        value = line.slice(1, end).replace(/""/g, '"');
      } else {
        const comma = line.indexOf(',');
        value = comma >= 0 ? line.slice(0, comma) : line;
      }

      value = value.trim();
      if (value) keywords.push(value);
    }

    return keywords;
  }

  // ── Data structure builder ─────────────────────────────────

  function _buildDataStructures(rawKeywords) {
    // Deduplicate (case-insensitive), filter len < 2
    const unique = new Map(); // lowercase → original casing
    for (const kw of rawKeywords) {
      const cleaned = kw.trim().replace(/^"|"$/g, '');
      if (cleaned.length >= 2) unique.set(cleaned.toLowerCase(), cleaned);
    }

    // Classify
    _singleWordSet  = new Set();
    const complex   = [];

    for (const [lower, original] of unique) {
      if (PURE_WORD_RE.test(original)) {
        _singleWordSet.add(lower);
      } else {
        complex.push(original);
      }
    }

    // Sort by length desc → longer phrases matched first (prevents partial overlaps)
    complex.sort((a, b) => b.length - a.length);

    // Build chunked compiled RegExp
    _complexRegexes = [];
    for (let ci = 0; ci < complex.length; ci += CHUNK_SIZE) {
      const chunk   = complex.slice(ci, ci + CHUNK_SIZE);
      const pattern = '(' + chunk.map(_buildFlexiblePattern).join('|') + ')';
      _complexRegexes.push(new RegExp(pattern, 'gi'));
    }

    _count    = unique.size;
    _isLoaded = true;
  }

  // ── localStorage Cache ─────────────────────────────────────

  function _saveCache(keywords) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), keywords }));
    } catch (_) { /* ignore QuotaExceededError */ }
  }

  function _loadCache() {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (Date.now() - data.timestamp > CACHE_TTL_MS) { localStorage.removeItem(CACHE_KEY); return null; }
      return Array.isArray(data.keywords) ? data.keywords : null;
    } catch (_) { return null; }
  }

  // ── Load ───────────────────────────────────────────────────

  /**
   * Tải trademark data từ Google Sheet qua /api/trademark-csv proxy.
   * Retry MAX_RETRIES lần (2s/4s delay) trước khi fallback về localStorage cache.
   * Throw nếu cả fetch lẫn cache đều fail → caller phải block bundle generation.
   *
   * @param {string} [sheetUrl] optional override
   * @returns {Promise<number>} số lượng trademarks đã load
   */
  async function loadAsync(sheetUrl) {
    const url = sheetUrl || SHEET_URL_DEFAULT;
    let rawKeywords = null;
    let lastError   = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`[TrademarkChecker] Đang tải dữ liệu (lần ${attempt}/${MAX_RETRIES})...`);
        const resp = await fetch(`/api/trademark-csv?url=${encodeURIComponent(url)}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status} ${resp.statusText}`);
        const csv = await resp.text();
        if (!csv || csv.trim().length < 10) throw new Error('Response CSV trống hoặc không hợp lệ');
        rawKeywords = _parseCsv(csv);
        if (rawKeywords.length === 0) throw new Error('Không tìm thấy keyword nào trong CSV');
        _saveCache(rawKeywords);
        console.log(`[TrademarkChecker] Fetch OK: ${rawKeywords.length} keywords thô`);
        break;
      } catch (err) {
        lastError = err;
        console.warn(`[TrademarkChecker] Lần ${attempt}/${MAX_RETRIES} thất bại: ${err.message}`);
        if (attempt < MAX_RETRIES) {
          const wait = 2000 * attempt;
          console.log(`[TrademarkChecker] Thử lại sau ${wait / 1000}s...`);
          await _delay(wait);
        }
      }
    }

    // Fallback to cache if all fetches failed
    if (!rawKeywords) {
      console.warn('[TrademarkChecker] Tất cả fetch thất bại. Kiểm tra cache localStorage...');
      const cached = _loadCache();
      if (cached && cached.length > 0) {
        rawKeywords = cached;
        console.warn('[TrademarkChecker] ⚠️ Dùng cache (có thể đã cũ).');
      } else {
        throw new Error(
          `Không thể tải trademark database sau ${MAX_RETRIES} lần thử: ${lastError?.message || 'Unknown error'}`
        );
      }
    }

    _buildDataStructures(rawKeywords);
    console.log(
      `[TrademarkChecker] ✅ Loaded: ${_count} trademarks` +
      ` (${_singleWordSet.size} single-word, ${_complexRegexes.length} regex chunks)`
    );
    return _count;
  }

  // ── Public check API ───────────────────────────────────────

  function isLoaded()  { return _isLoaded; }
  function getCount()  { return _count; }

  /**
   * Tìm tất cả trademark violations trong một đoạn text.
   * @param {string} text
   * @returns {string[]} danh sách terms vi phạm (unique, case-preserved)
   */
  function findViolations(text) {
    if (!text || !_isLoaded || _count === 0) return [];

    const violations = [];

    // 1. Check single words via Set (O(1) per word)
    const words = text.match(/[a-zA-Z0-9]+/g) || [];
    for (const word of words) {
      if (
        _singleWordSet.has(word.toLowerCase()) &&
        !violations.some(v => v.toLowerCase() === word.toLowerCase())
      ) {
        violations.push(word);
      }
    }

    // 2. Check complex patterns via chunked RegExp
    for (const regex of _complexRegexes) {
      regex.lastIndex = 0; // reset global flag
      let m;
      while ((m = regex.exec(text)) !== null) {
        const val = m[0].trim();
        if (val.length > 0 && !violations.some(v => v.toLowerCase() === val.toLowerCase())) {
          violations.push(val);
        }
      }
    }

    return violations;
  }

  /**
   * Kiểm tra tất cả các field của một bundle.
   * Fields: Title, Quote, Search Terms, Description, Bullet 1-5
   *
   * @param {Object} bundle — { title, bullets, description, quote, final_quote, searchTerms, backend_terms }
   * @returns {{ hasViolations: boolean, violations: { field: string, terms: string[] }[] }}
   */
  function checkBundle(bundle) {
    if (!_isLoaded) return { hasViolations: false, violations: [] };

    const results = [];

    function chk(fieldName, text) {
      if (!text) return;
      const terms = findViolations(text);
      if (terms.length > 0) results.push({ field: fieldName, terms });
    }

    chk('Title',        bundle.title        || '');
    chk('Quote',        bundle.quote        || bundle.final_quote || '');
    chk('Search Terms', bundle.searchTerms  || bundle.backend_terms || '');
    chk('Description',  bundle.description  || '');

    const bullets = bundle.bullets || [];
    bullets.forEach((b, i) => chk(`Bullet ${i + 1}`, b));

    return { hasViolations: results.length > 0, violations: results };
  }

  /**
   * Tạo chuỗi log human-readable từ kết quả check.
   */
  function formatViolationLog(result) {
    if (!result || !result.hasViolations) return '✅ Không vi phạm trademark.';
    return result.violations.map(v => `⚠️ [${v.field}]: ${v.terms.join(', ')}`).join(' | ');
  }

  /**
   * Tạo đoạn text để inject vào GPT prompt khi retry,
   * yêu cầu AI tránh các terms bị vi phạm.
   */
  function buildAvoidanceNote(result) {
    if (!result || !result.hasViolations) return '';
    const allTerms = [...new Set(result.violations.flatMap(v => v.terms))];
    return (
      '\n\n## ⚠️ TRADEMARK AVOIDANCE — BẮT BUỘC TUÂN THỦ\n' +
      'Các từ sau đây là TRADEMARK và KHÔNG ĐƯỢC xuất hiện trong BẤT KỲ field nào\n' +
      '(title, bullets, description, quote, search terms):\n' +
      allTerms.map(t => `  - "${t}"`).join('\n') +
      '\nThay bằng từ đồng nghĩa hoặc cách diễn đạt generic. KHÔNG dùng các từ này hoặc biến thể của chúng.'
    );
  }

  return {
    loadAsync,
    isLoaded,
    getCount,
    findViolations,
    checkBundle,
    formatViolationLog,
    buildAvoidanceNote,
  };
})();
