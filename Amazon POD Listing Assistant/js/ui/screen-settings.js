// ============================================================
// Screen Settings — Config SSOT Management
// Dedicated settings screen for prompts, rules, model params
// ============================================================

const ScreenSettings = (() => {

  function escHtml(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function _cfgGet(path, fallback) {
    if (typeof ConfigService !== 'undefined' && ConfigService.isLoaded()) {
      return ConfigService.get(path, fallback);
    }
    return fallback;
  }

  // ── Render ─────────────────────────────────────────────────────

  function render() {
    const container = document.getElementById('screen-settings');
    if (!container) return;

    container.innerHTML = `
      <div class="section-header" style="margin-bottom:var(--space-4);">
        <div>
          <h2 class="section-title">⚙️ Settings</h2>
          <p class="section-description">
            Config SSOT — Quản lý prompts, rules, model settings. Mọi thay đổi được lưu vào <code>config.json</code>.
          </p>
        </div>
        <button class="btn btn-secondary btn-sm" id="btn-settings-back">← Quay lại</button>
      </div>

      <!-- Config Status Banner -->
      <div class="card" style="padding:var(--space-3); margin-bottom:var(--space-4); display:flex; align-items:center; justify-content:space-between;">
        <div style="display:flex; align-items:center; gap:var(--space-3);">
          <span style="font-size:20px;">📄</span>
          <div>
            <div style="font-weight:var(--weight-semibold); color:var(--text-primary); font-size:var(--text-sm);">config.json</div>
            <div style="font-size:var(--text-xs); color:var(--text-muted);" id="config-load-status">
              ${ConfigService.isLoaded() ? '✅ Loaded — ' + Object.keys(ConfigService.getAll()).join(', ') : '⚠️ Not loaded'}
            </div>
          </div>
        </div>
        <div style="display:flex; gap:var(--space-2);">
          <button class="btn btn-secondary btn-sm" id="btn-reload-config">🔄 Reload</button>
          <button class="btn btn-primary btn-sm" id="btn-save-config">💾 Save Config</button>
          <span id="config-save-status" style="font-size:var(--text-xs); color:var(--text-muted); display:flex; align-items:center;"></span>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="settings-tab-nav" style="display:flex; gap:0; margin-bottom:0; border-bottom:2px solid var(--border-subtle);">
        ${_renderTabBtn('prompts', '📝 Prompts', true)}
        ${_renderTabBtn('quote', '💬 Quote Settings', false)}
        ${_renderTabBtn('listing', '📋 Listing Rules', false)}
        ${_renderTabBtn('models', '🤖 Model', false)}
        ${_renderTabBtn('ui', '🖥️ UI / Workflow', false)}
      </div>

      <!-- Tab Panels -->
      <div class="settings-tab-content" style="background:var(--bg-glass); border:1px solid var(--border-subtle); border-top:none;
                  border-radius:0 0 var(--radius-md) var(--radius-md); padding:var(--space-5);">

        <!-- Prompts Tab -->
        <div class="settings-panel" id="settings-panel-prompts">
          <div style="margin-bottom:var(--space-4);">
            <h4 style="margin:0 0 4px 0; color:var(--text-primary);">📝 Generation Prompts</h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Các prompt gửi tới GPT. Sử dụng <code>{{variableName}}</code> cho dynamic values.
              Có thể chỉnh sửa trực tiếp. Lưu bằng nút Save Config.
            </p>
          </div>
          ${_renderPromptField('Quote Family — System Prompt', 'cfg-prompt-quote-sys', 'quote_family_system', 4,
            'Prompt system để GPT tạo quote template families. Vars: {{productLabel}}, {{placeholder}}')}
          ${_renderPromptField('Quote Family — User Prompt', 'cfg-prompt-quote-user', 'quote_family_user', 8,
            'Prompt user yêu cầu GPT trả quote families. Vars: {{familyCount}}, {{angle}}, {{tone}}, {{niche}}, ...')}
          <hr style="border-color:var(--border-subtle); margin:var(--space-4) 0;">
          ${_renderPromptField('Quote Derive Section (khi có family)', 'cfg-prompt-derive', 'quote_family_derive_section', 5,
            'Section inject vào listing prompt khi có quote family. Vars: {{quoteFamily}}, {{entity}}, {{productType}}')}
          ${_renderPromptField('Quote No-Family Section', 'cfg-prompt-nofam', 'quote_no_family_section', 3,
            'Section khi không có quote family (fallback). Vars: {{entity}}, {{productType}}')}
          <hr style="border-color:var(--border-subtle); margin:var(--space-4) 0;">
          ${_renderPromptField('Listing — System Prompt', 'cfg-prompt-listing-sys', 'listing_system', 10,
            'System prompt cho GPT listing optimizer. Vars: {{entity}}, {{searchTermsMaxBytes}}')}
          ${_renderPromptField('Listing — User Prompt', 'cfg-prompt-listing-user', 'listing_user', 12,
            'User prompt với keyword data + output format. Vars: {{entity}}, {{entityLabel}}, {{titleKwDetail}}, {{quoteFamilySection}}, ...')}
        </div>

        <!-- Quote Tab -->
        <div class="settings-panel" id="settings-panel-quote" style="display:none;">
          <div style="margin-bottom:var(--space-4);">
            <h4 style="margin:0 0 4px 0; color:var(--text-primary);">💬 Quote Settings</h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Cấu hình cho quote template families và final_quote derivation.
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:var(--space-4);">
            ${_renderInput('Quote Mode', 'cfg-quote-mode', 'text', _cfgGet('quote.mode', 'template-first'), 'template-first | direct')}
            ${_renderInput('Family Count', 'cfg-quote-family-count', 'number', _cfgGet('quote.family_count', 5), 'Số quote families GPT tạo mỗi batch')}
            ${_renderInput('Length Preference', 'cfg-quote-length', 'text', _cfgGet('quote.length_preference', 'short'), 'short | medium | long')}
            ${_renderInput('Max Family Reuse / Batch', 'cfg-quote-max-reuse', 'number', _cfgGet('quote.max_family_reuse_per_batch', 4), 'Số lần tối đa 1 family được dùng lại')}
          </div>
          <div style="margin-top:var(--space-4);">
            <label class="toggle-wrapper">
              <input type="checkbox" class="toggle-input" id="cfg-quote-unique" ${_cfgGet('quote.require_unique_final_quote', true) ? 'checked' : ''}>
              <span class="toggle-track"></span>
              <span class="toggle-label">Require unique final_quote per batch</span>
            </label>
            <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px; margin-left:52px;">
              Nếu bật, mỗi bundle trong batch phải có final_quote khác nhau.
            </div>
          </div>
        </div>

        <!-- Listing Tab -->
        <div class="settings-panel" id="settings-panel-listing" style="display:none;">
          <div style="margin-bottom:var(--space-4);">
            <h4 style="margin:0 0 4px 0; color:var(--text-primary);">📋 Listing Rules</h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Quy tắc cho Title, Bullets, Search Terms, Description.
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4);">
            ${_renderInput('Title Keyword Rule', 'cfg-listing-title-rule', 'text', _cfgGet('listing.title_primary_keyword_rule', 'single-primary-keyword'), 'single-primary-keyword')}
            ${_renderInput('Title Max Characters', 'cfg-listing-title-max', 'number', _cfgGet('listing.title_max_chars', 200), 'Amazon title character limit')}
            ${_renderInput('Search Terms Max Bytes', 'cfg-listing-st-bytes', 'number', _cfgGet('listing.search_terms_max_bytes', 249), 'Amazon backend byte limit (249)')}
            ${_renderInput('Bullets Style', 'cfg-listing-bullets-style', 'text', _cfgGet('listing.bullets_style_rule', 'benefit-first'), 'benefit-first | keyword-first')}
          </div>
          <div style="margin-top:var(--space-4);">
            <label class="form-label" style="font-size:12px;">Bullets Bucket Structure</label>
            <div style="font-family:monospace; font-size:11px; padding:var(--space-3); background:rgba(0,0,0,0.2); border-radius:var(--radius-sm); color:var(--text-secondary);">
              ${JSON.stringify(_cfgGet('listing.bullets_bucket_structure', ['use_case','gift_intent','product_facts','humor_angle','everyday_appeal']))}
            </div>
            <div style="font-size:10px; color:var(--text-muted); margin-top:4px;">5-bucket structure cho bullet points (edit trong config.json)</div>
          </div>
          <hr style="border-color:var(--border-subtle); margin:var(--space-4) 0;">
          <div style="margin-bottom:var(--space-3);">
            <h5 style="margin:0 0 4px 0; color:var(--text-primary);">🔍 Batch Uniqueness Validation</h5>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Kiểm tra trùng lặp giữa các bundle trong cùng batch.
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4);">
            ${_renderInput('Max Title Overlap Ratio', 'cfg-listing-overlap', 'number', _cfgGet('listing.max_title_overlap_ratio', 0.6), '0.0 → 1.0 — Ngưỡng cảnh báo trùng title (thấp hơn = nghiêm ngặt hơn)', '0.05')}
          </div>
          <div style="margin-top:var(--space-3);">
            <label class="toggle-wrapper">
              <input type="checkbox" class="toggle-input" id="cfg-listing-uniqueness" ${_cfgGet('listing.uniqueness_check', true) ? 'checked' : ''}>
              <span class="toggle-track"></span>
              <span class="toggle-label">Enable batch uniqueness check</span>
            </label>
            <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px; margin-left:52px;">
              Khi bật, hệ thống sẽ cảnh báo nếu title/description giữa các bundle giống nhau quá mức.
            </div>
          </div>
        </div>

        <!-- Model Tab -->
        <div class="settings-panel" id="settings-panel-models" style="display:none;">
          <div style="margin-bottom:var(--space-4);">
            <h4 style="margin:0 0 4px 0; color:var(--text-primary);">🤖 Model Settings</h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Cấu hình model GPT, temperature, max tokens cho mỗi loại generation.
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4);">
            ${_renderInput('Model Name', 'cfg-model-name', 'text', _cfgGet('models.model', 'gpt-5.4-mini'), 'gpt-5.4-mini, gpt-4o-mini, ...')}
            ${_renderInput('Temperature', 'cfg-model-temp', 'number', _cfgGet('models.temperature', 0.7), '0.0 → 2.0 (creativity level)', '0.01')}
            ${_renderInput('Max Tokens — Listing', 'cfg-model-max-listing', 'number', _cfgGet('models.max_tokens_listing', 2500), 'Token limit for listing gen')}
            ${_renderInput('Max Tokens — Quote', 'cfg-model-max-quote', 'number', _cfgGet('models.max_tokens_quote', 500), 'Token limit for quote family gen')}
            ${_renderInput('Top P', 'cfg-model-top-p', 'number', _cfgGet('models.top_p', 1), '0.0 → 1.0', '0.01')}
          </div>
        </div>

        <!-- UI Tab -->
        <div class="settings-panel" id="settings-panel-ui" style="display:none;">
          <div style="margin-bottom:var(--space-4);">
            <h4 style="margin:0 0 4px 0; color:var(--text-primary);">🖥️ UI / Workflow Settings</h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin:0;">
              Cấu hình giao diện và giới hạn workflow.
            </p>
          </div>
          <div style="display:grid; grid-template-columns:1fr; gap:var(--space-4);">
            ${_renderInput('Batch Size Limit', 'cfg-ui-batch-limit', 'number', _cfgGet('ui.batch_size_limit', 50), 'Max bundles per generation')}
          </div>
          <div style="margin-top:var(--space-4);">
            <label class="toggle-wrapper">
              <input type="checkbox" class="toggle-input" id="cfg-ui-advanced" ${_cfgGet('ui.show_advanced_settings', true) ? 'checked' : ''}>
              <span class="toggle-track"></span>
              <span class="toggle-label">Show advanced settings</span>
            </label>
          </div>
        </div>

      </div>

      <!-- Bottom Save -->
      <div style="margin-top:var(--space-4); display:flex; gap:var(--space-3); align-items:center; justify-content:flex-end;">
        <span id="config-save-status-bottom" style="font-size:var(--text-xs); color:var(--text-muted);"></span>
        <button class="btn btn-primary" id="btn-save-config-bottom">💾 Save Config</button>
      </div>
    `;

    _bindEvents();
  }

  // ── Render Helpers ─────────────────────────────────────────────

  function _renderTabBtn(id, label, active) {
    return `<button class="settings-tab-btn ${active ? 'active' : ''}" data-tab="${id}"
      style="padding:10px 20px; font-size:13px; font-weight:var(--weight-semibold); cursor:pointer;
             background:${active ? 'var(--bg-glass)' : 'transparent'}; border:none; color:${active ? 'var(--text-primary)' : 'var(--text-muted)'};
             border-bottom:${active ? '2px solid var(--color-primary)' : '2px solid transparent'};
             transition:all .15s ease;"
    >${label}</button>`;
  }

  function _renderPromptField(label, id, configKey, rows, hint) {
    const value = _cfgGet(`prompts.${configKey}`, '');
    return `
      <div class="form-group" style="margin-bottom:var(--space-4);">
        <label class="form-label" style="font-size:12px; font-weight:var(--weight-semibold); display:flex; justify-content:space-between; align-items:center;">
          <span>${label}</span>
          <code style="font-size:9px; color:var(--text-muted); font-weight:normal; background:rgba(0,0,0,0.2); padding:2px 6px; border-radius:4px;">prompts.${configKey}</code>
        </label>
        ${hint ? `<div style="font-size:10px; color:var(--text-muted); margin-bottom:6px;">${hint}</div>` : ''}
        <textarea class="form-input cfg-prompt-textarea" id="${id}" data-config-key="prompts.${configKey}"
                  rows="${rows}" style="font-family:'JetBrains Mono',monospace; font-size:11px; line-height:1.6; resize:vertical;
                  background:rgba(0,0,0,0.25); border:1px solid var(--border-subtle);"
        >${escHtml(value)}</textarea>
      </div>
    `;
  }

  function _renderInput(label, id, type, value, hint, step) {
    return `
      <div class="form-group">
        <label class="form-label" style="font-size:12px; font-weight:var(--weight-semibold);">${label}</label>
        <input type="${type}" class="form-input cfg-input" id="${id}" value="${escHtml(String(value))}"
               ${step ? `step="${step}"` : ''} style="font-size:13px;">
        ${hint ? `<div style="font-size:10px; color:var(--text-muted); margin-top:3px;">${hint}</div>` : ''}
      </div>
    `;
  }

  // ── Event Binding ──────────────────────────────────────────────

  function _bindEvents() {
    // Back button
    document.getElementById('btn-settings-back')?.addEventListener('click', () => {
      const prev = AppState.getState()._prevScreen || 'upload';
      App.navigateTo(prev);
    });

    // Tab switching
    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        // Panels
        document.querySelectorAll('.settings-panel').forEach(p => p.style.display = 'none');
        const panel = document.getElementById(`settings-panel-${tabId}`);
        if (panel) panel.style.display = 'block';
        // Buttons
        document.querySelectorAll('.settings-tab-btn').forEach(b => {
          b.classList.remove('active');
          b.style.background = 'transparent';
          b.style.color = 'var(--text-muted)';
          b.style.borderBottom = '2px solid transparent';
        });
        btn.classList.add('active');
        btn.style.background = 'var(--bg-glass)';
        btn.style.color = 'var(--text-primary)';
        btn.style.borderBottom = '2px solid var(--color-primary)';
      });
    });

    // Save Config (both top and bottom buttons)
    const saveBtns = [document.getElementById('btn-save-config'), document.getElementById('btn-save-config-bottom')];
    const statusEls = [document.getElementById('config-save-status'), document.getElementById('config-save-status-bottom')];

    saveBtns.forEach((btn, idx) => {
      if (!btn) return;
      btn.addEventListener('click', async () => {
        saveBtns.forEach(b => { if (b) { b.disabled = true; b.textContent = '⏳ Saving...'; } });
        statusEls.forEach(s => { if (s) s.textContent = ''; });

        try {
          const payload = _collectPayload();
          const ok = await ConfigService.save(payload);
          statusEls.forEach(s => {
            if (s) {
              s.textContent = ok ? '✅ Saved!' : '❌ Failed';
              s.style.color = ok ? 'var(--color-success)' : 'var(--color-danger)';
            }
          });
        } catch (err) {
          statusEls.forEach(s => {
            if (s) { s.textContent = `❌ ${err.message}`; s.style.color = 'var(--color-danger)'; }
          });
        }

        saveBtns.forEach(b => { if (b) { b.disabled = false; b.textContent = '💾 Save Config'; } });
      });
    });

    // Reload Config
    document.getElementById('btn-reload-config')?.addEventListener('click', async () => {
      const btn = document.getElementById('btn-reload-config');
      if (btn) { btn.disabled = true; btn.textContent = '⏳ Loading...'; }
      await ConfigService.load();
      if (btn) { btn.disabled = false; btn.textContent = '🔄 Reload'; }
      render(); // re-render with fresh config
    });
  }

  // ── Collect form values ────────────────────────────────────────

  function _collectPayload() {
    const payload = { prompts: {}, quote: {}, listing: {}, models: {}, ui: {} };

    // Prompts
    document.querySelectorAll('.cfg-prompt-textarea').forEach(ta => {
      const key = ta.dataset.configKey;
      if (key && key.startsWith('prompts.')) {
        payload.prompts[key.replace('prompts.', '')] = ta.value;
      }
    });

    // Quote
    const _val = (id) => document.getElementById(id)?.value;
    payload.quote.mode = _val('cfg-quote-mode') || 'template-first';
    payload.quote.family_count = parseInt(_val('cfg-quote-family-count'), 10) || 5;
    payload.quote.length_preference = _val('cfg-quote-length') || 'short';
    payload.quote.max_family_reuse_per_batch = parseInt(_val('cfg-quote-max-reuse'), 10) || 4;
    payload.quote.require_unique_final_quote = document.getElementById('cfg-quote-unique')?.checked ?? true;

    // Listing
    payload.listing.title_primary_keyword_rule = _val('cfg-listing-title-rule') || 'single-primary-keyword';
    payload.listing.title_max_chars = parseInt(_val('cfg-listing-title-max'), 10) || 200;
    payload.listing.search_terms_max_bytes = parseInt(_val('cfg-listing-st-bytes'), 10) || 249;
    payload.listing.bullets_style_rule = _val('cfg-listing-bullets-style') || 'benefit-first';
    payload.listing.max_title_overlap_ratio = parseFloat(_val('cfg-listing-overlap')) || 0.6;
    payload.listing.uniqueness_check = document.getElementById('cfg-listing-uniqueness')?.checked ?? true;

    // Models
    payload.models.model = _val('cfg-model-name') || 'gpt-5.4-mini';
    payload.models.temperature = parseFloat(_val('cfg-model-temp')) || 0.7;
    payload.models.max_tokens_listing = parseInt(_val('cfg-model-max-listing'), 10) || 2500;
    payload.models.max_tokens_quote = parseInt(_val('cfg-model-max-quote'), 10) || 500;
    payload.models.top_p = parseFloat(_val('cfg-model-top-p')) || 1;

    // UI
    payload.ui.batch_size_limit = parseInt(_val('cfg-ui-batch-limit'), 10) || 50;
    payload.ui.show_advanced_settings = document.getElementById('cfg-ui-advanced')?.checked ?? true;

    return payload;
  }

  return { render };
})();
