// ============================================================
// ConfigService — SSOT Config Manager
// Loads/saves config from server, provides cached getter
// ============================================================

const ConfigService = (() => {

  let _cache = null;
  let _loaded = false;

  /**
   * Load config from server. Must be called once before accessing config.
   * @returns {Promise<object>} The full config object
   */
  async function load() {
    try {
      const res = await fetch('/api/config');
      if (!res.ok) throw new Error(`Config load failed: ${res.status}`);
      _cache = await res.json();
      _loaded = true;
      console.log('[ConfigService] Config loaded:', Object.keys(_cache));
      return _cache;
    } catch (err) {
      console.warn('[ConfigService] Failed to load config, using defaults:', err.message);
      _cache = _getDefaults();
      _loaded = true;
      return _cache;
    }
  }

  /**
   * Save config back to server (merges with existing).
   * @param {object} partial - Partial config to merge
   * @returns {Promise<boolean>} true if saved successfully
   */
  async function save(partial) {
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(partial),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error?.message || `Save failed: ${res.status}`);
      }
      // Reload cache after save
      const updated = await res.json();
      _cache = updated;
      console.log('[ConfigService] Config saved successfully');
      return true;
    } catch (err) {
      console.error('[ConfigService] Save failed:', err.message);
      return false;
    }
  }

  /**
   * Get a config value by dot-notation path.
   * @param {string} path - e.g. 'quote.family_count', 'models.model'
   * @param {*} fallback - default value if not found
   * @returns {*} The config value
   */
  function get(path, fallback = undefined) {
    if (!_cache) {
      console.warn('[ConfigService] Config not loaded yet, returning fallback');
      return fallback;
    }
    const parts = path.split('.');
    let val = _cache;
    for (const p of parts) {
      if (val == null || typeof val !== 'object') return fallback;
      val = val[p];
    }
    return val !== undefined ? val : fallback;
  }

  /**
   * Get the full config object (cached).
   * @returns {object} Full config
   */
  function getAll() {
    return _cache || _getDefaults();
  }

  /**
   * Get a prompt template and interpolate variables.
   * @param {string} promptKey - e.g. 'listing_system', 'quote_family_user'
   * @param {object} vars - key-value pairs to interpolate
   * @returns {string} The interpolated prompt
   */
  function getPrompt(promptKey, vars = {}) {
    const template = get(`prompts.${promptKey}`, '');
    if (!template) {
      console.warn(`[ConfigService] Prompt "${promptKey}" not found in config`);
      return '';
    }
    return interpolate(template, vars);
  }

  /**
   * Interpolate {{key}} markers in a template string.
   * @param {string} template
   * @param {object} vars
   * @returns {string}
   */
  function interpolate(template, vars = {}) {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return vars[key] !== undefined ? String(vars[key]) : match;
    });
  }

  /**
   * Check if config is loaded.
   * @returns {boolean}
   */
  function isLoaded() {
    return _loaded;
  }

  /**
   * Minimal fallback defaults if server config cannot be loaded.
   */
  function _getDefaults() {
    return {
      prompts: {},
      quote: {
        mode: 'template-first',
        family_count: 5,
        require_unique_final_quote: true,
        allow_reuse_family: true,
        max_family_reuse_per_batch: 4,
        length_preference: 'short',
      },
      listing: {
        title_primary_keyword_rule: 'single-primary-keyword',
        search_terms_max_bytes: 249,
        bullets_style_rule: 'benefit-first',
        title_max_chars: 200,
      },
      models: {
        model: 'gpt-5.4-mini',
        temperature: 0.7,
        top_p: 1,
        max_tokens_listing: 2500,
        max_tokens_quote: 500,
      },
      ui: {
        default_mode: 'job_title',
        batch_size_limit: 50,
        show_advanced_settings: true,
      },
    };
  }

  return {
    load,
    save,
    get,
    getAll,
    getPrompt,
    interpolate,
    isLoaded,
  };
})();
