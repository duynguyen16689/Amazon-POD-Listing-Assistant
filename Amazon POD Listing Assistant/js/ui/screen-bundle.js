// ============================================================
// Screen Bundle — Design Bundle Generator (Step 5)
// Replaces the old Batch Scale screen entirely.
// ============================================================

const ScreenBundle = (() => {

  const PRODUCT_LABELS = { mug: '☕ Mug', shirt: '👕 Shirt', poster: '🖼️ Poster', blanket: '🛏️ Blanket' };

  function escHtml(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Safe niche string extractor ───────────────────────────────
  function _toNicheString(n) {
    if (!n) return '';
    if (typeof n === 'string') return n;
    if (typeof n === 'object') {
      return n.niche || n.customerNeed || n.name || n.label || JSON.stringify(n);
    }
    return String(n);
  }

  // ── Chrome Profile Manager state (in-memory) ──────────────────
  let _profiles = JSON.parse(localStorage.getItem('pod_gflow_profiles') || '[]');

  function _saveProfiles() {
    localStorage.setItem('pod_gflow_profiles', JSON.stringify(_profiles));
  }

  function _addProfile(name, chromePath) {
    const id = 'profile_' + Date.now();
    _profiles.push({ id, name, chromePath, createdAt: new Date().toISOString(), status: 'ready' });
    _saveProfiles();
  }

  function _deleteProfile(id) {
    _profiles = _profiles.filter(p => p.id !== id);
    _saveProfiles();
  }

  function _getProfiles() { return _profiles; }

  // ── Render ────────────────────────────────────────────────────
  function render() {
    const state = AppState.getState();
    const {
      project = {}, scoredKeywords = [], detectedAngles = {},
      nicheRanking = [], generatedBundles = [], bundleConfig = {}, bundleProgress = {}
    } = state;
    const { productType = 'mug', dataMode = 'job_title' } = project;
    const isJobTitle = dataMode !== 'name';

    // FIX: safe niche extraction — both object arrays and string arrays
    const rawNiches = nicheRanking.length > 0
      ? nicheRanking.map(_toNicheString)
      : [...new Set((scoredKeywords || []).map(k => k.customerNeed || k.niche || ''))];
    const niches = rawNiches.filter(n => n && typeof n === 'string' && n.trim() !== '');

    const styles = StyleLibrary.getAll();

    const container = document.getElementById('screen-bundle');
    if (!container) return;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">🎨 Design Bundle Generator</h2>
          <p class="section-description">
            Tạo bộ bundle hoàn chỉnh: style → quote → prompt → listing → xuất ZIP để gửi Google Flow.
          </p>
        </div>
        <div style="display:flex; gap:var(--space-2); align-items:center; flex-wrap:wrap;">
          <span class="mode-badge ${isJobTitle ? 'badge-job' : 'badge-name'}">
            ${isJobTitle ? '💼 Chế độ Job Title' : '👤 Chế độ Name'}
          </span>
          <span class="mode-badge" style="background:rgba(124,92,252,0.12);color:var(--accent-primary);border:1px solid rgba(124,92,252,0.25);">
            ${PRODUCT_LABELS[productType] || '☕ Mug'}
          </span>
        </div>
      </div>

      <div class="bundle-layout">

        <!-- LEFT COLUMN -->
        <div class="bundle-left">

          <!-- 1. Style Library -->
          <div class="card" style="margin-bottom:var(--space-4);" id="bundle-style-panel">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-3);">
              <h4>🎨 Bước 1 — Chọn Style</h4>
              <label class="toggle-wrapper" style="gap:6px; cursor:pointer;">
                <input type="checkbox" class="toggle-input" id="bundle-random-style" ${bundleConfig.randomStyle ? 'checked' : ''}>
                <span class="toggle-track"></span>
                <span class="toggle-label" style="font-size:var(--text-sm);">Random style</span>
              </label>
            </div>
            <div class="style-grid" id="style-grid">
              ${styles.map(s => `
                <div class="style-card ${bundleConfig.selectedStyleId === s.id ? 'selected' : ''}" data-style-id="${s.id}" title="${escHtml(s.visualDirection)}">
                  <div class="style-card-emoji">${s.emoji || '🎨'}</div>
                  <div class="style-card-name">${escHtml(s.styleName)}</div>
                  <div class="style-card-tags">${(s.bestFitNiches || []).slice(0, 3).map(n => `<span class="style-tag">${escHtml(n)}</span>`).join('')}</div>
                </div>
              `).join('')}
            </div>
            <div style="margin-top:var(--space-3);">
              <button class="btn btn-secondary btn-sm" id="btn-upload-style">📂 Tải style JSON tùy chỉnh</button>
              <input type="file" id="style-json-input" accept=".json" style="display:none;">
            </div>
            <div class="style-detail-preview" id="style-detail-preview">
              ${bundleConfig.selectedStyleId ? _renderStyleDetail(StyleLibrary.getById(bundleConfig.selectedStyleId)) : ''}
            </div>
          </div>

          <!-- 2. Quote Generation -->
          <div class="card" style="margin-bottom:var(--space-4);" id="bundle-quote-panel">
            <h4 style="margin-bottom:var(--space-3);">💬 Bước 2 — Tạo Quote</h4>
            <div class="form-group">
              <label class="form-label">Ngách / Customer Need</label>
              <select class="form-select" id="bundle-niche-select">
                <option value="">— Nhập thủ công bên dưới —</option>
                ${niches.map(n => `<option value="${escHtml(n)}" ${bundleConfig.selectedNiche === n ? 'selected':''}>${escHtml(n)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-top:var(--space-2);">
              <input type="text" class="form-input" id="bundle-niche-custom"
                placeholder="Hoặc gõ ngách tùy chỉnh (retirement, nurse, dad...)"
                value="${escHtml(bundleConfig.selectedNicheCustom || '')}">
            </div>
            <div class="form-group" style="margin-top:var(--space-3);">
              <label class="form-label">Angle / Cảm xúc chủ đạo</label>
              <select class="form-select" id="bundle-angle-select">
                <option value="sentimental" ${bundleConfig.angle === 'sentimental' ? 'selected':''}>💛 Trân trọng / Sentimental</option>
                <option value="funny" ${bundleConfig.angle === 'funny' ? 'selected':''}>😄 Hài hước / Funny</option>
                <option value="pride" ${bundleConfig.angle === 'pride' ? 'selected':''}>🏆 Tự hào / Pride</option>
                <option value="milestone" ${bundleConfig.angle === 'milestone' ? 'selected':''}>🎉 Cột mốc / Milestone</option>
                <option value="gift" ${bundleConfig.angle === 'gift' ? 'selected':''}>🎁 Quà tặng / Gift</option>
              </select>
            </div>
            <div class="form-group" style="margin-top:var(--space-3);">
              <label class="form-label">${isJobTitle ? 'Chức danh mẫu (để preview quote)' : 'Tên mẫu (để preview quote)'}</label>
              <input type="text" class="form-input" id="bundle-entity-preview"
                placeholder="${isJobTitle ? 'Teacher, Nurse, Boss...' : 'Emma, Olivia, Harry...'}"
                value="${escHtml(bundleConfig.entityPreview || (isJobTitle ? 'Teacher' : 'Emma'))}">
            </div>
            <button class="btn btn-primary" id="btn-generate-quotes" style="margin-top:var(--space-3); width:100%;">
              💬 Tạo Quote
            </button>
            <div id="quote-list" style="margin-top:var(--space-3);">
              ${_renderQuoteList(state.generatedQuotes || [], bundleConfig.selectedQuote)}
            </div>
          </div>

          <!-- 3. Prompt Preview -->
          <div class="card" style="margin-bottom:var(--space-4);" id="bundle-prompt-panel">
            <h4 style="margin-bottom:var(--space-3);">🖼️ Bước 3 — Prompt Preview</h4>
            ${_renderPromptPreview(bundleConfig, productType)}
          </div>

          <!-- 4. Entity List -->
          <div class="card" style="margin-bottom:var(--space-4);" id="bundle-config-panel">
            <h4 style="margin-bottom:var(--space-3);">📋 Bước 4 — Danh sách ${isJobTitle ? 'Job Title' : 'Tên'}</h4>
            <p style="font-size:var(--text-sm); color:var(--text-muted); margin-bottom:var(--space-3);">
              ${isJobTitle
                ? 'Dán mỗi chức danh (Job Title) trên một dòng. Mỗi dòng → 1 bundle.'
                : 'Dán mỗi tên (First Name / Full Name) trên một dòng. Mỗi dòng → 1 bundle.'
              }
            </p>
            <textarea class="form-textarea" id="bundle-entity-input" rows="8"
              placeholder="${isJobTitle
                ? 'Boss\nTeacher\nNurse\nManager\nEngineer\nAnalyst'
                : 'Emma\nOlivia\nLiam\nNoah\nSophia\nJackson'
              }"
            >${(state.batchEntities || []).join('\n')}</textarea>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:var(--space-2);">
              <span id="bundle-entity-counter" style="font-size:var(--text-sm); color:var(--text-muted);">
                ${(state.batchEntities || []).length} mục
              </span>
              <div style="display:flex; align-items:center; gap:8px;">
                <label class="form-label" style="margin:0; white-space:nowrap;">Biến thể:</label>
                <select class="form-select" id="bundle-num-variants" style="width:auto;">
                  <option value="1" ${(bundleConfig.numConceptVariants||1)===1?'selected':''}>1 quote/entity</option>
                  <option value="2" ${(bundleConfig.numConceptVariants||1)===2?'selected':''}>2 quote/entity</option>
                  <option value="3" ${(bundleConfig.numConceptVariants||1)===3?'selected':''}>3 quote/entity</option>
                </select>
              </div>
            </div>
          </div>

          <!-- 5. Generate Button -->
          <button class="btn btn-primary btn-lg" id="btn-generate-bundles" style="width:100%;">
            ⚡ Tạo Bundles
          </button>
          <div id="bundle-progress-wrap" style="margin-top:var(--space-3);">
            ${bundleProgress.running ? _renderProgress(bundleProgress) : ''}
          </div>

        </div><!-- /bundle-left -->

        <!-- RIGHT COLUMN: Output + Google Flow Profile Manager -->
        <div class="bundle-right">

          <!-- Output -->
          <div id="bundle-output-panel" style="margin-bottom:var(--space-4);">
            ${generatedBundles.length === 0 ? _renderEmpty() : _renderBundleOutput(generatedBundles)}
          </div>

          <!-- Google Flow Profile Manager -->
          ${_renderGoogleFlowPanel()}

        </div><!-- /bundle-right -->

      </div><!-- /bundle-layout -->

      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-bundle-back">← Quay lại Listing</button>
        <button class="btn btn-primary btn-lg" id="btn-bundle-export"
          ${(generatedBundles || []).length === 0 ? 'disabled' : ''}>
          📦 Tải ZIP (${(generatedBundles || []).length} bundles) →
        </button>
      </div>
    `;

    _bindEvents();
  }

  // ── Sub-renderers ─────────────────────────────────────────────

  function _renderStyleDetail(style) {
    if (!style) return '';
    return `
      <div style="margin-top:var(--space-3); padding:var(--space-3); background:rgba(255,255,255,0.04); border-radius:8px; font-size:var(--text-sm);">
        <strong>${style.emoji} ${escHtml(style.styleName)}</strong>
        <div style="color:var(--text-muted); margin-top:4px;">${escHtml(style.visualDirection)}</div>
        <div style="margin-top:6px;"><span style="color:var(--text-secondary);">🎨 Màu:</span> ${escHtml(style.colorHints)}</div>
        <div style="margin-top:4px;"><span style="color:var(--text-secondary);">✍️ Font:</span> ${escHtml(style.fontMood)}</div>
      </div>
    `;
  }

  function _renderQuoteList(quotes, selectedQuote) {
    if (!quotes || quotes.length === 0) {
      return `<div style="color:var(--text-muted); font-size:var(--text-sm); padding:var(--space-3); text-align:center;">
        Nhấn "Tạo Quote" để tạo gợi ý.
      </div>`;
    }
    return quotes.map((q, i) => `
      <div class="quote-card ${selectedQuote === q.quote ? 'selected' : ''}" data-quote-idx="${i}" data-quote="${escHtml(q.quote)}">
        <div class="quote-card-text">"${escHtml(q.quote)}"</div>
        <div class="quote-card-meta">
          <span class="quote-score score-${q.score >= 8 ? 'high' : q.score >= 6 ? 'mid' : 'low'}">${q.score}/10</span>
          <span style="color:var(--text-muted); font-size:var(--text-xs);">${escHtml(q.reason || '')}</span>
          ${q.flags && q.flags.length > 0 ? `<span class="qa-badge qa-badge-warn">⚠️ ${escHtml(q.flags[0].msg)}</span>` : ''}
        </div>
      </div>
    `).join('');
  }

  function _renderPromptPreview(bundleConfig, productType) {
    const { selectedQuote, selectedStyleId } = bundleConfig;
    const style = selectedStyleId ? StyleLibrary.getById(selectedStyleId) : null;

    if (!selectedQuote || !style) {
      return `<div style="color:var(--text-muted); font-size:var(--text-sm);">
        Chọn style (Bước 1) và quote (Bước 2) để xem prompt tự động.
      </div>`;
    }

    let prompt = '';
    try {
      prompt = PromptBuilder.buildImagePrompt(selectedQuote, style, productType);
    } catch (e) {
      prompt = '(Lỗi tạo prompt: ' + e.message + ')';
    }

    return `
      <div style="position:relative;">
        <textarea class="prompt-textarea-preview" id="prompt-preview-text" readonly rows="6">${escHtml(prompt)}</textarea>
        <button class="btn btn-sm btn-secondary" id="btn-copy-prompt"
          style="position:absolute; top:8px; right:8px; font-size:11px; padding:4px 10px;">
          📋 Copy
        </button>
      </div>
      <button class="btn btn-sm btn-secondary" id="btn-show-variants" style="margin-top:8px; width:100%;">
        🔁 Xem 3 biến thể prompt
      </button>
      <div id="prompt-variants-list" style="display:none; margin-top:8px;"></div>
      <div style="margin-top:var(--space-2); font-size:var(--text-xs); color:var(--text-muted);">
        💡 Copy prompt để dán vào <strong>Google Flow</strong> / Midjourney / Ideogram / ImageFX.
      </div>
    `;
  }

  function _renderProgress(progress) {
    const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
    return `
      <div class="bundle-progress-wrap">
        <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:var(--text-sm);">
          <span>⚡ Đang tạo bundles...</span>
          <span>${progress.done} / ${progress.total}</span>
        </div>
        <div class="batch-progress-bar">
          <div class="batch-progress-fill" style="width:${pct}%"></div>
        </div>
        ${progress.error ? `<div style="color:var(--color-warning); font-size:var(--text-xs); margin-top:4px;">⚠️ ${escHtml(progress.error)}</div>` : ''}
      </div>
    `;
  }

  function _renderEmpty() {
    return `
      <div class="batch-output-empty card">
        <div class="batch-empty-icon">🎨</div>
        <h4>Chưa có bundle nào</h4>
        <p style="color:var(--text-muted);">
          Cấu hình bên trái, sau đó nhấn <strong>Tạo Bundles</strong>.
        </p>
        <div class="batch-empty-hints">
          <div class="batch-hint">🎨 Chọn style POD phù hợp</div>
          <div class="batch-hint">💬 Tạo và chọn quote</div>
          <div class="batch-hint">📋 Dán danh sách entities</div>
          <div class="batch-hint">📦 Tải ZIP để gửi Google Flow</div>
        </div>
      </div>
    `;
  }

  function _renderBundleOutput(bundles) {
    const qaResult = BundleEngine.runQA([...bundles]);
    return `
      <div class="bundle-output-header">
        <div class="bundle-output-stats">
          <span class="stat-badge stat-total">${bundles.length} bundles</span>
          <span class="stat-badge stat-ok">${qaResult.passed} ✓ OK</span>
          ${qaResult.warnings > 0 ? `<span class="stat-badge stat-warn">${qaResult.warnings} ⚠️</span>` : ''}
          ${qaResult.duplicateGroups > 0 ? `<span class="stat-badge stat-dup">${qaResult.duplicateGroups} 🔁 trùng</span>` : ''}
        </div>
        <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px;">
          Nhấn dòng để xem chi tiết. Tải ZIP để xuất toàn bộ.
        </div>
      </div>
      <div class="bundle-table-wrap">
        <table class="bundle-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Entity</th>
              <th>Quote</th>
              <th>Title</th>
              <th>QA</th>
            </tr>
          </thead>
          <tbody>
            ${bundles.map((b, i) => `
              <tr class="bundle-row ${b.qa?.hasDuplicate ? 'bundle-dup' : ''}" data-bundle-idx="${i}">
                <td>${i + 1}</td>
                <td><strong>${escHtml(b.entity)}</strong></td>
                <td style="max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escHtml(b.quote)}">"${escHtml(b.quote.substring(0,35))}${b.quote.length>35?'...':''}"</td>
                <td style="max-width:200px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escHtml(b.title)}">${escHtml(b.title.substring(0,40))}${b.title.length>40?'...':''}</td>
                <td>
                  ${b.qa?.passed && !b.qa?.hasDuplicate ? '<span class="qa-badge qa-badge-ok">✓</span>' : ''}
                  ${!b.qa?.passed ? `<span class="qa-badge qa-badge-warn" title="${escHtml((b.qa?.warnings||[]).join(', '))}">⚠️</span>` : ''}
                  ${b.qa?.hasDuplicate ? '<span class="qa-badge qa-badge-dup">🔁</span>' : ''}
                </td>
              </tr>
              <tr class="bundle-detail-row" id="bundle-detail-${i}" style="display:none;">
                <td colspan="5">${_renderBundleDetail(b)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function _renderBundleDetail(bundle) {
    return `
      <div style="padding:var(--space-3); background:rgba(255,255,255,0.03); border-radius:8px; font-size:var(--text-sm);">
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-3);">
          <div>
            <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px;">TITLE</div>
            <div style="margin-bottom:8px;">${escHtml(bundle.title)}</div>
            <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px;">QUOTE</div>
            <div style="margin-bottom:8px; font-style:italic;">"${escHtml(bundle.quote)}"</div>
            <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px;">SEARCH TERMS</div>
            <div>${escHtml(bundle.searchTerms)}</div>
          </div>
          <div>
            <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px;">BULLETS</div>
            <ul style="padding-left:16px; margin:0;">
              ${(bundle.bullets||[]).map(b => `<li style="margin-bottom:4px;">${escHtml(b)}</li>`).join('')}
            </ul>
          </div>
        </div>
        <div style="margin-top:var(--space-3);">
          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px;">IMAGE PROMPT</div>
          <div style="background:rgba(0,0,0,0.25); padding:8px; border-radius:6px; font-family:monospace; font-size:11px; max-height:80px; overflow:auto; white-space:pre-wrap;">${escHtml(bundle.prompt)}</div>
        </div>
        ${bundle.qa?.warnings?.length > 0 ? `
          <div style="margin-top:var(--space-2); color:var(--color-warning); font-size:11px;">
            ⚠️ QA: ${bundle.qa.warnings.map(w => escHtml(w)).join(' | ')}
          </div>
        ` : ''}
      </div>
    `;
  }

  // ── Google Flow Profile Manager ───────────────────────────────
  function _renderGoogleFlowPanel() {
    const profiles = _getProfiles();
    return `
      <div class="card" id="gflow-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:var(--space-3);">
          <div>
            <h4 style="margin:0;">🌊 Google Flow — Chrome Profiles</h4>
            <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:3px;">
              Quản lý profile Chrome để gửi prompt → Google ImageFX / Google Flow tự động.
            </div>
          </div>
          <button class="btn btn-primary btn-sm" id="btn-gflow-add-profile">➕ Thêm Profile</button>
        </div>

        <!-- Add profile form (hidden by default) -->
        <div id="gflow-add-form" style="display:none; background:rgba(255,255,255,0.04); border-radius:8px; padding:var(--space-3); margin-bottom:var(--space-3);">
          <div class="form-group">
            <label class="form-label">Tên profile</label>
            <input type="text" class="form-input" id="gflow-profile-name" placeholder="Ví dụ: Account 1, Personal, Work...">
          </div>
          <div class="form-group" style="margin-top:var(--space-2);">
            <label class="form-label">Đường dẫn Chrome User Data</label>
            <input type="text" class="form-input" id="gflow-profile-path"
              placeholder="C:\Users\YourName\AppData\Local\Google\Chrome\User Data\Profile 1">
          </div>
          <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px; margin-bottom:var(--space-2);">
            💡 Mở <code>chrome://version</code> → xem "Thư mục hồ sơ" để lấy đường dẫn.
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-primary btn-sm" id="btn-gflow-save-profile">💾 Lưu Profile</button>
            <button class="btn btn-secondary btn-sm" id="btn-gflow-cancel-profile">Huỷ</button>
          </div>
        </div>

        <!-- Profile list -->
        <div id="gflow-profile-list">
          ${profiles.length === 0 ? `
            <div style="color:var(--text-muted); font-size:var(--text-sm); text-align:center; padding:var(--space-4);">
              Chưa có profile nào. Nhấn <strong>Thêm Profile</strong> để bắt đầu.
            </div>
          ` : profiles.map(p => `
            <div class="gflow-profile-card" data-profile-id="${p.id}">
              <div class="gflow-profile-info">
                <div class="gflow-profile-name">🪪 ${escHtml(p.name)}</div>
                <div class="gflow-profile-path">${escHtml(p.chromePath || 'Chưa có đường dẫn')}</div>
                <div class="gflow-profile-meta">Tạo: ${p.createdAt ? new Date(p.createdAt).toLocaleDateString('vi-VN') : '?'}</div>
              </div>
              <button class="btn btn-sm" style="background:rgba(239,68,68,0.12); color:#ef4444; border:1px solid rgba(239,68,68,0.2);"
                data-delete-profile="${p.id}">🗑️</button>
            </div>
          `).join('')}
        </div>

        <!-- Instructions -->
        <div style="margin-top:var(--space-4); padding:var(--space-3); background:rgba(124,92,252,0.06); border-radius:8px; border:1px solid rgba(124,92,252,0.15);">
          <div style="font-size:var(--text-sm); font-weight:600; margin-bottom:var(--space-2);">📋 Hướng dẫn dùng Google Flow</div>
          <ol style="font-size:var(--text-xs); color:var(--text-muted); padding-left:16px; margin:0; line-height:1.8;">
            <li>Tạo bundles → <strong>Tải ZIP</strong></li>
            <li>Giải nén file ZIP vào thư mục mong muốn</li>
            <li>Copy file <code>google_flow_image_gen.js</code> từ <code>Tool_Scale/scripts/google_flow/</code> vào thư mục ZIP</li>
            <li>Chạy file <code>run-google-flow.bat</code> — script sẽ tự động gửi từng prompt vào Google Flow</li>
            <li>Ảnh được lưu vào mỗi bundle subfolder dưới dạng <code>design.png</code></li>
          </ol>
          <div style="margin-top:var(--space-2); font-size:var(--text-xs); color:var(--text-muted);">
            💡 <strong>Lưu ý:</strong> Cần cài Node.js + Puppeteer. Profile Chrome phải đã đăng nhập Google tại
            <a href="https://labs.google/fx/tools/image-fx" target="_blank" style="color:var(--accent-primary);">ImageFX</a>.
          </div>
        </div>

        <!-- Quick copy prompt button -->
        ${AppState.getState().bundleConfig?.selectedQuote ? `
          <div style="margin-top:var(--space-3);">
            <button class="btn btn-secondary" id="btn-open-imagefx" style="width:100%;">
              🌐 Mở Google ImageFX (Manual)
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }

  // ── Event binding ─────────────────────────────────────────────
  function _bindEvents() {

    // Style cards
    document.querySelectorAll('.style-card').forEach(card => {
      card.addEventListener('click', () => {
        const styleId = card.dataset.styleId;
        const state = AppState.getState();
        AppState.setState({
          bundleConfig: { ...state.bundleConfig, selectedStyleId: styleId, randomStyle: false }
        });
        // Uncheck random toggle
        const toggle = document.getElementById('bundle-random-style');
        if (toggle) toggle.checked = false;
        _refreshPromptAndStyles();
      });
    });

    // Random style toggle
    document.getElementById('bundle-random-style')?.addEventListener('change', e => {
      const state = AppState.getState();
      AppState.setState({ bundleConfig: { ...state.bundleConfig, randomStyle: e.target.checked } });
    });

    // Upload custom style JSON
    document.getElementById('btn-upload-style')?.addEventListener('click', () =>
      document.getElementById('style-json-input')?.click()
    );
    document.getElementById('style-json-input')?.addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const added = StyleLibrary.parseAndAddFromJson(ev.target.result);
          _showToast(`✅ Đã thêm ${added.length} style: ${added.join(', ')}`, 'success');
          render();
        } catch (err) {
          _showToast('❌ Lỗi: ' + err.message, 'error');
        }
      };
      reader.readAsText(file);
    });

    // Generate quotes
    document.getElementById('btn-generate-quotes')?.addEventListener('click', () => {
      const selectVal = document.getElementById('bundle-niche-select')?.value || '';
      const customVal = document.getElementById('bundle-niche-custom')?.value?.trim() || '';
      const niche = customVal || selectVal;
      const angle = document.getElementById('bundle-angle-select')?.value || 'sentimental';
      const entity = document.getElementById('bundle-entity-preview')?.value?.trim() || '';
      const state = AppState.getState();
      const { productType = 'mug', dataMode = 'job_title' } = state.project || {};

      if (!entity) {
        _showToast('⚠️ Nhập entity mẫu (chức danh hoặc tên) để tạo quote.', 'warn');
        return;
      }

      const quotes = QuoteEngine.generateQuotes({
        niche, entity, mode: dataMode, angle, tone: 'balanced', productType
      });

      AppState.setState({
        generatedQuotes: quotes,
        bundleConfig: {
          ...state.bundleConfig,
          selectedNiche: niche,
          selectedNicheCustom: customVal,
          angle,
          entityPreview: entity,
        }
      });

      const quoteList = document.getElementById('quote-list');
      if (quoteList) {
        quoteList.innerHTML = _renderQuoteList(quotes, AppState.getState().bundleConfig.selectedQuote);
        _bindQuoteCards();
      }
    });

    _bindQuoteCards();

    // Copy prompt
    document.getElementById('btn-copy-prompt')?.addEventListener('click', () => {
      const text = document.getElementById('prompt-preview-text')?.value;
      if (text) navigator.clipboard.writeText(text).then(() => _showToast('✅ Đã sao chép!', 'success'));
    });

    // Show prompt variants
    document.getElementById('btn-show-variants')?.addEventListener('click', () => _togglePromptVariants());

    // Entity input counter
    document.getElementById('bundle-entity-input')?.addEventListener('input', e => {
      const count = e.target.value.split('\n').map(l => l.trim()).filter(Boolean).length;
      const counter = document.getElementById('bundle-entity-counter');
      if (counter) counter.textContent = `${count} mục`;
    });

    // Generate bundles
    document.getElementById('btn-generate-bundles')?.addEventListener('click', async () => {
      await _generateBundles();
    });

    // Bundle row expand
    document.querySelectorAll('.bundle-row').forEach(row => {
      row.addEventListener('click', () => {
        const idx = row.dataset.bundleIdx;
        const detailRow = document.getElementById(`bundle-detail-${idx}`);
        if (detailRow) detailRow.style.display = detailRow.style.display === 'none' ? '' : 'none';
      });
    });

    // Export ZIP
    document.getElementById('btn-bundle-export')?.addEventListener('click', async () => {
      const state = AppState.getState();
      const bundles = state.generatedBundles || [];
      if (bundles.length === 0) return;
      const btn = document.getElementById('btn-bundle-export');
      if (btn) btn.textContent = '⏳ Đang tạo ZIP...';
      try {
        if (!BundleExporter.isReady()) {
          _showToast('❌ JSZip chưa được tải. Kiểm tra kết nối mạng.', 'error'); return;
        }
        await BundleExporter.exportAsZip(bundles, state.project);
        _showToast(`✅ Đã tải ZIP với ${bundles.length} bundles!`, 'success');
      } catch (e) {
        _showToast('❌ Lỗi xuất ZIP: ' + e.message, 'error');
      } finally {
        if (btn) btn.textContent = `📦 Tải ZIP (${bundles.length} bundles) →`;
      }
    });

    // Nav
    document.getElementById('btn-bundle-back')?.addEventListener('click', () => App.navigateTo('listing'));

    // Open ImageFX
    document.getElementById('btn-open-imagefx')?.addEventListener('click', () => {
      window.open('https://labs.google/fx/tools/image-fx', '_blank');
    });

    // ── Google Flow Profile Manager events ──
    _bindGFlowEvents();
  }

  function _bindGFlowEvents() {
    // Show add form
    document.getElementById('btn-gflow-add-profile')?.addEventListener('click', () => {
      const form = document.getElementById('gflow-add-form');
      if (form) form.style.display = form.style.display === 'none' ? '' : 'none';
    });

    // Cancel
    document.getElementById('btn-gflow-cancel-profile')?.addEventListener('click', () => {
      const form = document.getElementById('gflow-add-form');
      if (form) form.style.display = 'none';
    });

    // Save profile
    document.getElementById('btn-gflow-save-profile')?.addEventListener('click', () => {
      const name = document.getElementById('gflow-profile-name')?.value?.trim();
      const path = document.getElementById('gflow-profile-path')?.value?.trim();
      if (!name) { _showToast('⚠️ Nhập tên profile!', 'warn'); return; }
      _addProfile(name, path || '');
      _showToast(`✅ Đã thêm profile: ${name}`, 'success');
      // Re-render just the profile list and panel
      const panel = document.getElementById('gflow-panel');
      if (panel) {
        panel.outerHTML = _renderGoogleFlowPanel();
        _bindGFlowEvents();
      } else {
        render();
      }
    });

    // Delete profile buttons
    document.querySelectorAll('[data-delete-profile]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const id = btn.dataset.deleteProfile;
        _deleteProfile(id);
        _showToast('🗑️ Đã xoá profile.', 'info');
        const panel = document.getElementById('gflow-panel');
        if (panel) {
          panel.outerHTML = _renderGoogleFlowPanel();
          _bindGFlowEvents();
        } else {
          render();
        }
      });
    });
  }

  function _bindQuoteCards() {
    document.querySelectorAll('.quote-card').forEach(card => {
      card.addEventListener('click', () => {
        const quote = card.dataset.quote;
        const state = AppState.getState();
        AppState.setState({ bundleConfig: { ...state.bundleConfig, selectedQuote: quote } });
        document.querySelectorAll('.quote-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        _refreshPromptAndStyles();
      });
    });
  }

  function _togglePromptVariants() {
    const state = AppState.getState();
    const { selectedQuote, selectedStyleId } = state.bundleConfig;
    const style = selectedStyleId ? StyleLibrary.getById(selectedStyleId) : null;
    const productType = state.project?.productType || 'mug';
    const container = document.getElementById('prompt-variants-list');
    if (!container) return;

    if (container.style.display !== 'none') { container.style.display = 'none'; return; }
    if (!selectedQuote || !style) {
      container.innerHTML = '<div style="color:var(--color-warning); font-size:var(--text-sm);">Chọn style và quote trước.</div>';
      container.style.display = 'block'; return;
    }

    const variants = PromptBuilder.buildVariants(selectedQuote, style, productType);
    container.innerHTML = variants.map((v, i) => `
      <div style="margin-top:8px;">
        <div style="font-size:var(--text-xs); color:var(--text-muted); margin-bottom:4px;">Biến thể ${i + 1}:</div>
        <div style="background:rgba(0,0,0,0.2); padding:8px; border-radius:6px; font-family:monospace; font-size:11px; max-height:80px; overflow:auto; white-space:pre-wrap;">${escHtml(v)}</div>
      </div>
    `).join('');
    container.style.display = 'block';
  }

  function _refreshPromptAndStyles() {
    const state = AppState.getState();
    const { bundleConfig, project } = state;
    const productType = project?.productType || 'mug';

    // Update style grid
    document.querySelectorAll('.style-card').forEach(c => {
      c.classList.toggle('selected', c.dataset.styleId === bundleConfig.selectedStyleId);
    });

    // Update style detail
    const detailEl = document.getElementById('style-detail-preview');
    if (detailEl) {
      detailEl.innerHTML = bundleConfig.selectedStyleId
        ? _renderStyleDetail(StyleLibrary.getById(bundleConfig.selectedStyleId))
        : '';
    }

    // Update prompt preview
    const promptPanel = document.getElementById('bundle-prompt-panel');
    if (promptPanel) {
      promptPanel.innerHTML = `<h4 style="margin-bottom:var(--space-3);">🖼️ Bước 3 — Prompt Preview</h4>${_renderPromptPreview(bundleConfig, productType)}`;
      document.getElementById('btn-copy-prompt')?.addEventListener('click', () => {
        const text = document.getElementById('prompt-preview-text')?.value;
        if (text) navigator.clipboard.writeText(text).then(() => _showToast('✅ Đã sao chép!', 'success'));
      });
      document.getElementById('btn-show-variants')?.addEventListener('click', () => _togglePromptVariants());
    }
  }

  // ── Bundle generation ─────────────────────────────────────────
  async function _generateBundles() {
    const state = AppState.getState();
    const { bundleConfig, project = {}, scoredKeywords = [], generatedQuotes = [] } = state;
    const { productType = 'mug', dataMode = 'job_title' } = project;

    if (!bundleConfig.selectedStyleId && !bundleConfig.randomStyle) {
      _showToast('⚠️ Chọn style (Bước 1) trước khi tạo bundle.', 'warn'); return;
    }
    if (!bundleConfig.selectedQuote && generatedQuotes.length === 0) {
      _showToast('⚠️ Tạo và chọn quote (Bước 2) trước.', 'warn'); return;
    }

    const input = document.getElementById('bundle-entity-input')?.value || '';
    const entityList = [...new Set(input.split('\n').map(l => l.trim()).filter(Boolean))];
    if (entityList.length === 0) {
      _showToast(`⚠️ Nhập danh sách ${dataMode === 'name' ? 'tên' : 'chức danh'} vào Bước 4.`, 'warn'); return;
    }

    const numVariants = parseInt(document.getElementById('bundle-num-variants')?.value || '1');

    let resolvedStyle;
    if (bundleConfig.randomStyle) {
      resolvedStyle = StyleLibrary.getRandomStyle(bundleConfig.angle || '');
    } else {
      resolvedStyle = StyleLibrary.getById(bundleConfig.selectedStyleId);
    }

    const quoteOptions = bundleConfig.selectedQuote
      ? [bundleConfig.selectedQuote, ...(generatedQuotes || []).map(q => q.quote).filter(q => q !== bundleConfig.selectedQuote)]
      : (generatedQuotes || []).map(q => q.quote);

    const config = {
      quote: bundleConfig.selectedQuote || quoteOptions[0] || '',
      style: resolvedStyle,
      niche: bundleConfig.selectedNicheCustom || bundleConfig.selectedNiche || project.selectedNiches?.[0] || '',
      angle: bundleConfig.angle || 'sentimental',
      tone: project.tone || 'balanced',
      mode: dataMode,
      productType,
      templateFamily: 'general',
    };

    AppState.setState({ batchEntities: entityList });
    AppState.setState({
      bundleProgress: { done: 0, total: entityList.length * numVariants, running: true, error: null },
      generatedBundles: [],
    });

    const progressWrap = document.getElementById('bundle-progress-wrap');
    if (progressWrap) {
      progressWrap.innerHTML = _renderProgress({ done: 0, total: entityList.length * numVariants, running: true, error: null });
    }

    const bundles = [];
    let done = 0;

    for (const entity of entityList) {
      for (let v = 0; v < numVariants; v++) {
        const quote = quoteOptions[v % Math.max(quoteOptions.length, 1)] || config.quote;
        try {
          const bundle = BundleEngine.generateBundle(entity, { ...config, quote }, scoredKeywords);
          if (numVariants > 1) {
            bundle.folderName = `${bundle.folderName}-v${v + 1}`;
            bundle.meta.variantIndex = v + 1;
          }
          bundles.push(bundle);
        } catch (e) {
          console.error('Bundle gen error:', entity, e);
        }
        done++;
        if (progressWrap) {
          progressWrap.innerHTML = _renderProgress({ done, total: entityList.length * numVariants, running: true });
        }
        await new Promise(r => setTimeout(r, 0));
      }
    }

    BundleEngine.runQA(bundles);
    AppState.setState({
      generatedBundles: bundles,
      bundleProgress: { done, total: entityList.length * numVariants, running: false, error: null },
    });

    render();
    _showToast(`✅ Đã tạo ${bundles.length} bundles!`, 'success');
    // Scroll to output
    document.getElementById('bundle-output-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ── Toast ─────────────────────────────────────────────────────
  function _showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) { console.log(msg); return; }
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  return { render };
})();
