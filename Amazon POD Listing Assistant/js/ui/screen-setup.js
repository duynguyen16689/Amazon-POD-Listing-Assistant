// ========================================
// Screen 2: Analysis Setup
// Spec §18 Step 2, §21.2
// ========================================
// Fields per spec only:
//   - Product Type (Coffee Mug — fixed)
//   - Mode (read-only, auto from sheet type)
//   - Tone preference
//   - Preferred Angles (optional)
//   - AI settings

const ScreenSetup = (() => {

  function render() {
    const state = AppState.getState();
    const p = state.project;
    const angles = AngleEngine.getAllAngles();
    const selectedProduct = state.selectedProductType || 'mug';

    // Product type data
    const PRODUCT_TYPES = [
      { id: 'mug',     label: 'Coffee Mug', emoji: '☕', desc: 'desk use · gift · office humor' },
      { id: 'shirt',   label: 'T-Shirt',    emoji: '👕', desc: 'wearable identity · slogan · profession' },
      { id: 'poster',  label: 'Poster',     emoji: '🖼️', desc: 'wall art · room decor · typography' },
      { id: 'blanket', label: 'Blanket',    emoji: '🛋️', desc: 'cozy gift · comfort · sentimental' },
    ];
    const activeProduct = PRODUCT_TYPES.find(pt => pt.id === selectedProduct) || PRODUCT_TYPES[0];

    // Niche summary
    const loadedTabs = state.loadedTabs || [];
    const analyzeAll = p.analyzeAllNiches !== false;
    const selectedNiches = p.selectedNiches || [];
    const nicheCount = analyzeAll ? loadedTabs.length : selectedNiches.length;
    const activeSheet = SheetRegistry.getSheets().find(s => s.id === state.activeSheetId);
    const modeLabel = p.dataMode === 'job_title' ? '💼 Job Title Mode' : '👤 Name Mode';
    const modeDesc = p.dataMode === 'job_title'
      ? 'profession · workplace · office humor'
      : 'personalization · family · recipient gift';

    const container = document.getElementById('screen-setup');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Thiết lập phân tích</h2>
          <p class="section-description">
            Kiểm tra cài đặt trước khi chạy phân tích từ khóa.
          </p>
        </div>
      </div>

      <!-- Summary banner ────────────────────────────────────────────── -->
      <div class="setup-summary-banner">
        <div class="setup-summary-item">
          <span class="setup-summary-label">Sheet</span>
          <span class="setup-summary-value">${activeSheet?.label || '—'}</span>
        </div>
        <div class="setup-summary-divider"></div>
        <div class="setup-summary-item">
          <span class="setup-summary-label">Mode</span>
          <span class="setup-summary-value">${modeLabel}</span>
        </div>
        <div class="setup-summary-divider"></div>
        <div class="setup-summary-item">
          <span class="setup-summary-label">Niches</span>
          <span class="setup-summary-value">${nicheCount} ${analyzeAll ? '(all)' : 'selected'}</span>
        </div>
        <div class="setup-summary-divider"></div>
        <div class="setup-summary-item">
          <span class="setup-summary-label">Product</span>
          <span class="setup-summary-value">${activeProduct.emoji} ${activeProduct.label}</span>
        </div>
      </div>

      <div class="setup-layout">

        <!-- Left col: product + mode (read-only) + tone ─────────────── -->
        <div class="setup-section">
          <div class="card">
            <h4 style="margin-bottom: var(--space-5);">⚙️ Analysis Config</h4>

            <!-- Product Type selector — 4 cards (multi-product upgrade §18.1) -->
            <div class="form-group" style="margin-bottom: var(--space-5);">
              <label class="form-label">Loại sản phẩm</label>
              <div class="product-type-grid" id="product-type-grid">
                ${PRODUCT_TYPES.map(pt => `
                  <div class="product-type-card ${pt.id === selectedProduct ? 'selected' : ''}"
                       data-product="${pt.id}" id="pt-card-${pt.id}">
                    <div class="product-type-emoji">${pt.emoji}</div>
                    <div class="product-type-label">${pt.label}</div>
                    <div class="product-type-desc">${pt.desc}</div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Data Mode — read-only, auto from sheet type (spec §10.4) -->
            <div class="form-group" style="margin-bottom: var(--space-4);">
              <label class="form-label">Chế độ dữ liệu
                <span style="font-size:10px; color:var(--text-muted); font-weight:normal;"> (tự động từ sheet)</span>
              </label>
              <div style="display:flex; align-items:center; gap:var(--space-3); padding: var(--space-3);
                          background:var(--bg-glass); border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
                <span style="font-size:18px;">${p.dataMode === 'job_title' ? '💼' : '👤'}</span>
                <div>
                  <div style="font-weight:var(--weight-semibold); color:var(--text-primary);">${modeLabel}</div>
                  <div style="font-size:var(--text-xs); color:var(--text-muted);">${modeDesc}</div>
                </div>
              </div>
            </div>

            <!-- Tone of Voice — spec §17.2 -->
            <div class="form-group" style="margin-bottom: var(--space-4);">
              <label class="form-label">Giọng điệu nội dung</label>
              <select class="form-select" id="setup-tone">
                ${ [
                  { val: 'playful',      label: 'Vui vẻ' },
                  { val: 'funny',        label: 'Hài hước' },
                  { val: 'warm',         label: 'Ấm áp' },
                  { val: 'bold',         label: 'Mạnh / Nổi bật' },
                  { val: 'clean',        label: 'Giản dị' },
                  { val: 'premium',      label: 'Cao cấp' },
                  { val: 'balanced',     label: 'Cân bằng' },
                ].map(t =>
                  `<option value="${t.val}" ${p.tone === t.val ? 'selected' : ''}>${t.label}</option>`
                ).join('') }
              </select>
              <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px;">
                Ảnh hưởng cách AI viết nội dung listing.
              </div>
            </div>

            <!-- Generation settings -->
            <div class="form-group">
              <label class="form-label">Tạo nội dung</label>
              <div style="display:flex; flex-direction:column; gap:var(--space-3);">
                <label class="toggle-wrapper">
                  <input type="checkbox" class="toggle-input" id="setup-gen-bullets" ${p.generateBullets ? 'checked' : ''}>
                  <span class="toggle-track"></span>
                  <span class="toggle-label">Tạo Bullet Points</span>
                </label>
                <label class="toggle-wrapper">
                  <input type="checkbox" class="toggle-input" id="setup-gen-desc" ${p.generateDescription ? 'checked' : ''}>
                  <span class="toggle-track"></span>
                  <span class="toggle-label">Tạo Mô tả sản phẩm</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- Right col: angles + AI settings ─────────────────────────── -->
        <div class="setup-section">
          <div class="card" style="margin-bottom: var(--space-4);">
            <h4 style="margin-bottom: var(--space-4);">🎯 Góc triển khai ưu tiên
              <span style="font-weight:normal; font-size:var(--text-sm); color:var(--text-muted);"> (không bắt buộc)</span>
            </h4>
            <p style="font-size:var(--text-xs); color:var(--text-muted); margin-bottom:var(--space-3);">
              Gợi ý hướng nội dung cho AI. Nếu không chọn, hệ thống sẽ tự suy ra từ dữ liệu.
            </p>
            <div class="checkbox-grid">
              ${ [
                { key: 'funny',           emoji: '😂', label: 'Hài hước / Vui nhộn' },
                { key: 'sarcastic',       emoji: '😏', label: 'Mỉa nhẹ / Châm biếm thông minh' },
                { key: 'cute',            emoji: '🥰', label: 'Dễ thương / Ngọt ngào' },
                { key: 'appreciation',    emoji: '🙏', label: 'Tri ân / Cảm ơn' },
                { key: 'profession_pride',emoji: '💼', label: 'Tự hào nghề nghiệp' },
                { key: 'office_humor',    emoji: '🏢', label: 'Hài hước công sở' },
                { key: 'motivational',    emoji: '💪', label: 'Truyền động lực / Cảm hứng' },
                { key: 'gift',            emoji: '🎁', label: 'Quà tặng / Tặng quà' },
                { key: 'minimal',         emoji: '✨', label: 'Tối giản / Gọn sạch' },
                { key: 'family',          emoji: '👨‍👩‍👧‍👦', label: 'Gia đình / Mối quan hệ' },
              ].map(a => `
                <div class="checkbox-item">
                  <input type="checkbox" id="angle-${a.key}" value="${a.key}"
                    ${p.preferredAngles.includes(a.key) ? 'checked' : ''}>
                  <label for="angle-${a.key}">${a.emoji} ${a.label}</label>
                </div>
              `).join('') }
            </div>
          </div>

          <!-- AI Settings -->
          <div class="card ai-settings-card">
            <div class="ai-settings-header">
              <div class="ai-settings-title">
                <span class="ai-icon">🤖</span>
                <h4>AI gợi ý từ khóa</h4>
                <span class="ai-badge">GPT-5 mini</span>
              </div>
              <label class="toggle-wrapper">
                <input type="checkbox" class="toggle-input" id="setup-use-ai" ${p.useAI ? 'checked' : ''}>
                <span class="toggle-track"></span>
                <span class="toggle-label" id="ai-toggle-label">${p.useAI ? 'Đang bật' : 'Đang tắt'}</span>
              </label>
            </div>
            <p class="ai-settings-desc">
              GPT-5 mini phân tích từ khóa và tạo listing tối ưu cho Amazon SEO.
            </p>

            <div class="ai-config-panel ${p.useAI ? '' : 'ai-config-disabled'}">
              <div class="form-group" style="margin-bottom: var(--space-3);">
                <label class="form-label">Base URL <span class="required">*</span></label>
                <input type="text" class="form-input" id="setup-base-url"
                  value="${GptClient.getConfig().baseUrl}"
                  placeholder="https://api.openai.com/v1">
              </div>
              <div class="form-group" style="margin-bottom: var(--space-3);">
                <label class="form-label">Model <span class="required">*</span></label>
                <input type="text" class="form-input" id="setup-model"
                  value="${GptClient.getConfig().model}"
                  placeholder="gpt-4o-mini">
              </div>
              <div class="form-group" style="margin-bottom: var(--space-3);">
                <label class="form-label">API Key <span class="required">*</span></label>
                <div class="api-key-input-wrapper">
                  <input type="password" class="form-input api-key-input" id="setup-api-key"
                    value="${GptClient.getApiKey()}"
                    placeholder="sk-xxxxxxxxxxxxxxxxxxxx">
                  <button class="btn btn-ghost btn-icon api-key-toggle" id="btn-toggle-key">👁️</button>
                </div>
              </div>
              <div class="ai-actions-row">
                <button class="btn btn-secondary btn-sm" id="btn-save-key">💾 Save Config</button>
                <button class="btn btn-secondary btn-sm" id="btn-test-connection">🔗 Test Connection</button>
                <div class="ai-connection-status" id="ai-connection-status">
                  ${GptClient.hasApiKey()
                    ? '<span class="status-dot status-ready"></span> Key saved'
                    : '<span class="status-dot status-none"></span> No key configured'}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>



      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-setup-back">← Quay lại</button>
        <button class="btn btn-primary btn-lg" id="btn-setup-analyze">🔍 Phân tích từ khóa</button>
      </div>
    `;

    bindEvents();
  }

  // ── bindEvents ───────────────────────────────────────────────────────
  function bindEvents() {
    // Product Type cards
    document.querySelectorAll('.product-type-card').forEach(card => {
      card.addEventListener('click', () => {
        const productId = card.dataset.product;
        AppState.setState({
          selectedProductType: productId,
          productProfileId: productId,
        });
        // Update project.productType for backward compat
        AppState.updateProject({ productType: productId });
        // Visual update — re-render would be expensive; just toggle classes
        document.querySelectorAll('.product-type-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        // Update summary banner
        const PRODUCT_TYPES = {
          mug:     { emoji: '☕', label: 'Coffee Mug' },
          shirt:   { emoji: '👕', label: 'T-Shirt' },
          poster:  { emoji: '🖼️', label: 'Poster' },
          blanket: { emoji: '🛋️', label: 'Blanket' },
        };
        const bannerEl = document.querySelector('.setup-summary-item .setup-summary-value:last-of-type');
        // Find the product summary value via iteration
        document.querySelectorAll('.setup-summary-item').forEach(item => {
          const label = item.querySelector('.setup-summary-label');
          if (label && label.textContent.trim() === 'Product') {
            const val = item.querySelector('.setup-summary-value');
            if (val && PRODUCT_TYPES[productId]) {
              val.textContent = `${PRODUCT_TYPES[productId].emoji} ${PRODUCT_TYPES[productId].label}`;
            }
          }
        });
      });
    });

    // Tone
    const toneEl = document.getElementById('setup-tone');
    if (toneEl) toneEl.addEventListener('change', () => AppState.updateProject({ tone: toneEl.value }));

    // Generation toggles
    bindToggle('setup-gen-bullets', 'generateBullets');
    bindToggle('setup-gen-desc', 'generateDescription');

    // Angle checkboxes
    document.querySelectorAll('[id^="angle-"]').forEach(cb => {
      cb.addEventListener('change', () => {
        const checked = [...document.querySelectorAll('[id^="angle-"]:checked')].map(el => el.value);
        AppState.updateProject({ preferredAngles: checked });
      });
    });

    // AI toggle
    const aiToggle = document.getElementById('setup-use-ai');
    if (aiToggle) {
      aiToggle.addEventListener('change', () => {
        AppState.updateProject({ useAI: aiToggle.checked });
        const panel = document.querySelector('.ai-config-panel');
        const label = document.getElementById('ai-toggle-label');
        if (panel) panel.classList.toggle('ai-config-disabled', !aiToggle.checked);
        if (label) label.textContent = aiToggle.checked ? 'Đang bật' : 'Đang tắt';
      });
    }

    // API key toggle visibility
    const toggleKeyBtn = document.getElementById('btn-toggle-key');
    const apiKeyInput = document.getElementById('setup-api-key');
    if (toggleKeyBtn && apiKeyInput) {
      toggleKeyBtn.addEventListener('click', () => {
        const isPassword = apiKeyInput.type === 'password';
        apiKeyInput.type = isPassword ? 'text' : 'password';
        toggleKeyBtn.textContent = isPassword ? '🔒' : '👁️';
      });
    }

    // Save API key and Config
    document.getElementById('btn-save-key')?.addEventListener('click', () => {
      const key = apiKeyInput?.value.trim();
      const baseUrl = document.getElementById('setup-base-url')?.value.trim();
      const model = document.getElementById('setup-model')?.value.trim();
      GptClient.setConfig(key, baseUrl, model);
      const statusEl = document.getElementById('ai-connection-status');
      if (statusEl) {
        statusEl.innerHTML = key
          ? '<span class="status-dot status-ready"></span> Config saved ✅'
          : '<span class="status-dot status-none"></span> No key configured';
      }
      const btn = document.getElementById('btn-save-key');
      if (btn) {
        btn.textContent = '✅ Saved!';
        setTimeout(() => { btn.textContent = '💾 Save Config'; }, 2000);
      }
    });

    // Test connection
    document.getElementById('btn-test-connection')?.addEventListener('click', async () => {
      const baseUrl = document.getElementById('setup-base-url')?.value.trim();
      const model = document.getElementById('setup-model')?.value.trim();
      if (apiKeyInput) GptClient.setConfig(apiKeyInput.value.trim(), baseUrl, model);
      const statusEl = document.getElementById('ai-connection-status');
      const testBtn = document.getElementById('btn-test-connection');
      if (testBtn) { testBtn.disabled = true; testBtn.textContent = '⏳ Testing…'; }
      if (statusEl) statusEl.innerHTML = '<span class="status-dot status-testing"></span> Testing…';

      const result = await GptClient.testConnection();
      if (testBtn) { testBtn.disabled = false; testBtn.textContent = '🔗 Test Connection'; }
      if (statusEl) {
        statusEl.innerHTML = result.success
          ? '<span class="status-dot status-ok"></span> Connected ✅'
          : `<span class="status-dot status-error"></span> ${result.message}`;
      }
    });

    // Navigation
    document.getElementById('btn-setup-back')?.addEventListener('click', () => App.navigateTo('upload'));
    document.getElementById('btn-setup-analyze')?.addEventListener('click', () => {
      runAnalysis();
    });
  }

  // ── runAnalysis ──────────────────────────────────────────────────────
  // Spec §18 Steps 3-8
  async function runAnalysis() {
    const state = AppState.getState();
    const project = state.project;
    const loadedTabs = state.loadedTabs || [];
    const activeSheet = SheetRegistry.getSheets().find(s => s.id === state.activeSheetId);

    if (!activeSheet) {
      alert('No sheet selected. Please go back and select a sheet.');
      return;
    }

    // Determine which tabs to fetch
    const analyzeAll = project.analyzeAllNiches !== false;
    const tabsToFetch = analyzeAll
      ? loadedTabs
      : loadedTabs.filter(t => (project.selectedNiches || []).includes(t.gid));

    if (tabsToFetch.length === 0) {
      alert('No niches selected. Please go back and load tabs.');
      return;
    }

    // Navigate early to analysis (will show loading state)
    AppState.setState({ _analysisLoading: true, _analysisProgress: 0, _analysisTotal: tabsToFetch.length });
    App.navigateTo('analysis');

    try {
      // Step 3+4: Fetch and parse each tab
      const allRows = [];
      const mode = project.dataMode;
      const spreadsheetId = SheetRegistry.getSpreadsheetId(activeSheet);
      if (!spreadsheetId) throw new Error('Cannot extract spreadsheet ID from sheet URL.');

      for (let i = 0; i < tabsToFetch.length; i++) {
        const tab = tabsToFetch[i];
        AppState.setState({ _analysisProgress: i + 1 });
        if (typeof ScreenAnalysis !== 'undefined') {
          ScreenAnalysis.render();
        }

        try {
          const fetchUrl = SheetRegistry.buildTabFetchUrl(spreadsheetId, tab.gid);
          const res = await fetchWithRetry(fetchUrl);
          const csvText = await res.text();
          const parsed = Parser.parseCsvText(csvText, tab.name, mode);
          allRows.push(...parsed.rows);
        } catch (err) {
          console.warn(`Skipping tab "${tab.name}": ${err.message}`);
        }

        // Rate-limit courtesy delay between tabs
        if (i < tabsToFetch.length - 1) await delay(300);
      }

      if (allRows.length === 0) {
        throw new Error('No valid data found in selected niches. Check sheet access and format.');
      }

      // Step 5: Score keywords
      const { scored, rejected } = Scorer.scoreKeywords(allRows, 'mug', mode);

      // Step 6+7 included in scoreKeywords (candidate filtering + role assignment)

      // Detect angles
      const angles = AngleEngine.detectAngles(allRows, project.preferredAngles);

      // Step 9: Niche ranking (spec §19)
      const nicheRanking = Scorer.rankNiches(scored);

      // Competitive cues (spec §20.3)
      const competitiveCues = buildCompetitiveCues(allRows);

      // Generate rule-based listing (AI can override in next screen)
      const rulesListing = Generator.generateListings(scored, project, angles);

      AppState.setState({
        searchTermData: allRows,
        scoredKeywords: scored,
        rejectedKeywords: rejected,
        detectedAngles: angles,
        nicheRanking,
        competitiveCues,
        generatedListings: [rulesListing],
        _analysisLoading: false,
      });

      if (typeof ScreenAnalysis !== 'undefined') {
        ScreenAnalysis.render();
      }

      // If AI enabled and key present, trigger AI generation
      if (project.useAI && GptClient.hasApiKey()) {
        AppState.setState({ aiGenerating: true, aiError: null });
        try {
          const aiListing = await AiGenerator.generateListings(scored, project, angles);
          AppState.setState({ generatedListings: [aiListing], aiGenerating: false });
          if (typeof ScreenListing !== 'undefined' && AppState.getState().currentScreen === 'listing') {
            ScreenListing.render();
          }
        } catch (err) {
          AppState.setState({ aiGenerating: false, aiError: err.message });
          if (typeof ScreenListing !== 'undefined' && AppState.getState().currentScreen === 'listing') {
            ScreenListing.render();
          }
        }
      }

    } catch (err) {
      AppState.setState({ _analysisLoading: false });
      alert(`Analysis failed: ${err.message}`);
      App.navigateTo('setup');
    }
  }

  // ── buildCompetitiveCues: spec §20.3 ────────────────────────────────
  function buildCompetitiveCues(rows) {
    const titles = [];
    const seenTitles = new Set();

    for (const row of rows) {
      for (const field of ['top_clicked_1', 'top_clicked_2', 'top_clicked_3',
                           'top_clicked_1_title', 'top_clicked_2_title', 'top_clicked_3_title']) {
        const t = row[field];
        if (t && typeof t === 'string' && t.length > 5 && !seenTitles.has(t.toLowerCase())) {
          seenTitles.add(t.toLowerCase());
          titles.push(t);
        }
      }
    }

    // Count word frequency in titles
    const wordFreq = {};
    const STOP_WORDS = new Set(['a', 'an', 'the', 'for', 'and', 'or', 'of', 'in', 'to', 'with', 'by',
      'on', 'at', '-', '|', '&', 'oz', 'inches', 'pack', 'set', 'piece', '1', '2', '3',
      'gift', 'gifts']);

    for (const title of titles) {
      const words = title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/);
      for (const w of words) {
        if (w.length > 2 && !STOP_WORDS.has(w)) {
          wordFreq[w] = (wordFreq[w] || 0) + 1;
        }
      }
    }

    // Top recurring words
    const recurringWords = Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }));

    // Audience phrases (multi-word patterns)
    const audiencePhrases = extractPhrases(titles, [
      'for mom', 'for dad', 'for boss', 'for nurse', 'for teacher', 'for doctor',
      'for her', 'for him', 'for women', 'for men', 'for sister', 'for brother',
      'for grandma', 'for grandpa', 'for friend', 'for coworker',
    ]);

    // Gift phrases
    const giftPhrases = extractPhrases(titles, [
      'gift', 'christmas gift', 'birthday gift', 'mothers day', 'fathers day',
      'gifts for', 'gift for', 'appreciation gift', 'retirement gift',
    ]);

    // Style/humor patterns
    const stylePhrases = extractPhrases(titles, [
      'funny', 'sarcastic', 'cute', 'personalized', 'custom', 'unique', 'novelty',
      'best ever', 'proud', 'worlds best',
    ]);

    return {
      totalTitles: titles.length,
      sampleTitles: titles.slice(0, 15),
      recurringWords,
      audiencePhrases,
      giftPhrases,
      stylePhrases,
    };
  }

  function extractPhrases(titles, patterns) {
    const counts = {};
    for (const t of titles) {
      const lower = t.toLowerCase();
      for (const p of patterns) {
        if (lower.includes(p)) {
          counts[p] = (counts[p] || 0) + 1;
        }
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .filter(([, c]) => c > 0)
      .map(([phrase, count]) => ({ phrase, count }));
  }

  // ── utilities ────────────────────────────────────────────────────────
  async function fetchWithRetry(url, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await fetch(url);
        if (res.ok) return res;
        if (res.status === 429 && i < retries - 1) {
          await delay(2000 * (i + 1));
          continue;
        }
        throw new Error(`HTTP ${res.status}`);
      } catch (err) {
        if (i === retries - 1) throw err;
        await delay(1000);
      }
    }
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  function bindToggle(elementId, projectKey) {
    const el = document.getElementById(elementId);
    if (el) el.addEventListener('change', () => AppState.updateProject({ [projectKey]: el.checked }));
  }

  return { render };
})();
