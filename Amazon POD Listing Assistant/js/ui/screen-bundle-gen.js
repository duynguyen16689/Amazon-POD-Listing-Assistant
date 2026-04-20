// ============================================================
// Screen Bundle Gen — GPT-powered Bundle Generator (Step 4)
// Each entity → 1 folder with Title.txt, Bullet Points.txt,
// Description.txt, Search Terms.txt, PromptImage.txt
// ============================================================

const ScreenBundleGen = (() => {

  function escHtml(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  // ── Render ────────────────────────────────────────────────────
  function render() {
    const state   = AppState.getState();
    const project = state.project || {};
    const scored  = state.scoredKeywords || [];
    const results = state.bundleGenResults || [];
    const progress = state.bundleGenProgress || {};
    const isJobTitle = project.dataMode !== 'name';
    const modeLabel  = isJobTitle ? '💼 Chế độ Job Title' : '👤 Chế độ Name';

    // Keyword role summaries for display
    const titleKws   = scored.filter(k => k.role === 'title').slice(0, 8);
    const bulletKws  = scored.filter(k => k.role === 'bullet').slice(0, 10);
    const descKws    = scored.filter(k => k.role === 'description').slice(0, 8);
    const backendKws = scored.filter(k => k.role === 'backend').slice(0, 10);

    const container = document.getElementById('screen-bundle-gen');
    if (!container) return;

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">📦 Bundle Generator</h2>
          <p class="section-description">
            Tạo bộ bundle hoàn chỉnh bằng GPT. Mỗi entity → 1 folder chứa Title, Bullet Points, Description, Search Terms, PromptImage.
          </p>
        </div>
        <div style="display:flex; gap:var(--space-2); align-items:center; flex-wrap:wrap;">
          <span class="mode-badge ${isJobTitle ? 'badge-job' : 'badge-name'}">${modeLabel}</span>
          <span style="font-size:var(--text-xs); color:var(--text-muted);">${scored.length} keywords đã chấm</span>
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-5);">

        <!-- LEFT: Config ────────────────────────────────── -->
        <div>

          <!-- Keyword summary ──────────────────────────── -->
          <div class="card" style="margin-bottom:var(--space-4); border-left:3px solid var(--color-primary);">
            <h4 style="margin-bottom:var(--space-3);">🏷️ Keywords sẽ được tích hợp</h4>
            <div style="font-size:var(--text-xs); color:var(--text-muted); margin-bottom:var(--space-3);">
              Keywords từ bước Analysis sẽ tự động được phân bổ vào Title, Bullet Points, Description, Search Terms.
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-3);">
              <div>
                <div style="font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.06em; margin-bottom:4px;">Title (${titleKws.length})</div>
                <div style="display:flex; flex-wrap:wrap; gap:3px;">
                  ${titleKws.map(k => `<span class="tag tag-primary" style="font-size:10px;">${escHtml(k.search_term)}</span>`).join('') || '<span style="color:var(--text-muted); font-size:10px;">—</span>'}
                </div>
              </div>
              <div>
                <div style="font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.06em; margin-bottom:4px;">Bullet (${bulletKws.length})</div>
                <div style="display:flex; flex-wrap:wrap; gap:3px;">
                  ${bulletKws.slice(0,5).map(k => `<span class="tag tag-info" style="font-size:10px;">${escHtml(k.search_term)}</span>`).join('')}
                  ${bulletKws.length > 5 ? `<span class="tag" style="font-size:10px;">+${bulletKws.length - 5}</span>` : ''}
                </div>
              </div>
              <div>
                <div style="font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.06em; margin-bottom:4px;">Description (${descKws.length})</div>
                <div style="display:flex; flex-wrap:wrap; gap:3px;">
                  ${descKws.slice(0,4).map(k => `<span class="tag tag-success" style="font-size:10px;">${escHtml(k.search_term)}</span>`).join('')}
                  ${descKws.length > 4 ? `<span class="tag" style="font-size:10px;">+${descKws.length - 4}</span>` : ''}
                </div>
              </div>
              <div>
                <div style="font-size:10px; color:var(--text-muted); text-transform:uppercase; letter-spacing:.06em; margin-bottom:4px;">Backend (${backendKws.length})</div>
                <div style="display:flex; flex-wrap:wrap; gap:3px;">
                  ${backendKws.slice(0,4).map(k => `<span class="tag tag-warning" style="font-size:10px;">${escHtml(k.search_term)}</span>`).join('')}
                  ${backendKws.length > 4 ? `<span class="tag" style="font-size:10px;">+${backendKws.length - 4}</span>` : ''}
                </div>
              </div>
            </div>
          </div>

          <!-- Bundle count input ─────────────────────────── -->
          <div class="card" style="margin-bottom:var(--space-4);">
            <h4 style="margin-bottom:var(--space-3);">📦 Số lượng Bundle</h4>
            <p style="font-size:var(--text-sm); color:var(--text-muted); margin-bottom:var(--space-3);">
              Chọn số lượng bundle cần tạo. Mỗi bundle là 1 bộ listing hoàn chỉnh với placeholder <code style="background:rgba(124,92,252,0.15); padding:2px 6px; border-radius:4px; color:var(--accent-primary, #7c5cfc); font-weight:600;">{ENTITY}</code> — sau đó bạn thay bằng ${isJobTitle ? 'chức danh' : 'tên'} thực tế.
            </p>
            <div style="display:flex; align-items:center; gap:var(--space-3);">
              <input type="number" class="form-input" id="bundlegen-count-input"
                min="1" max="50" step="1"
                value="${state.bundleGenCount || 5}"
                style="width:100px; text-align:center; font-size:var(--text-lg); font-weight:var(--weight-bold);">
              <span style="font-size:var(--text-sm); color:var(--text-muted);">bundle (tối đa 50)</span>
            </div>
            <div style="margin-top:var(--space-3); padding:var(--space-3); background:rgba(124,92,252,0.06);
                        border-radius:var(--radius-md); border:1px solid rgba(124,92,252,0.12);">
              <div style="font-size:var(--text-xs); color:var(--text-secondary); line-height:1.6;">
                <div style="margin-bottom:4px;">📌 <strong>Cách hoạt động:</strong></div>
                <div>1️⃣ GPT tạo <strong style="color:var(--accent-primary, #7c5cfc);">quote templates</strong> với <code>{ENTITY}</code></div>
                <div>2️⃣ Mỗi bundle = 1 bộ listing khác nhau (quote + title + bullets + desc + prompt)</div>
                <div>3️⃣ Tải ZIP → thay <code>{ENTITY}</code> bằng ${isJobTitle ? 'Job Title' : 'tên'} thực tế</div>
              </div>
            </div>
          </div>

          <!-- Pipeline info ──────────────────────────────── -->
          <div style="margin-bottom:var(--space-4); display:flex; gap:var(--space-2); font-size:var(--text-xs);
                      color:var(--text-muted); align-items:center; flex-wrap:wrap;">
            📐 <strong style="color:var(--accent-primary, #7c5cfc);">1 GPT call</strong> (quote templates) → rồi <strong>N GPT calls</strong> (listing per bundle)
          </div>

          <!-- API config notice ────────────────────────── -->
          ${!GptClient.hasApiKey() ? `
            <div class="card" style="margin-bottom:var(--space-4); border-left:3px solid var(--color-warning); background:rgba(255,165,0,0.06);">
              <div style="display:flex; align-items:center; gap:var(--space-2); margin-bottom:var(--space-2);">
                <span style="font-size:20px;">⚠️</span>
                <strong style="color:var(--color-warning);">API Key chưa được cấu hình</strong>
              </div>
              <p style="font-size:var(--text-sm); color:var(--text-muted); margin-bottom:var(--space-3);">
                Bundle Generator sử dụng GPT để tạo nội dung. Vui lòng nhập API Key trong phần Setup → AI Settings.
              </p>
              <button class="btn btn-secondary btn-sm" id="btn-go-setup-api">⚙️ Đi đến Setup</button>
            </div>
          ` : ''}

          <!-- Trademark status -->
          ${_renderTrademarkStatus(state)}

          <!-- Generate button ──────────────────────────── -->
          <button class="btn btn-primary btn-lg" id="btn-generate-bundles-gpt" style="width:100%;
            background:linear-gradient(135deg, #7c5cfc 0%, #6c63ff 50%, #8b5cf6 100%);
            font-size:var(--text-base); padding:14px 24px;"
            ${(!GptClient.hasApiKey() || state.trademarkStatus !== 'loaded') ? 'disabled' : ''}>
            🤖 Generate Bundles with GPT
          </button>

          <!-- Progress ──────────────────────────────────── -->
          <div id="bundlegen-progress" style="margin-top:var(--space-3);">
            ${progress.running ? _renderProgress(progress) : ''}
          </div>

        </div>

        <!-- RIGHT: Output ───────────────────────────────── -->
        <div>
          ${results.length === 0 ? _renderEmpty() : _renderResults(results, isJobTitle)}
        </div>

      </div>

      <!-- Navigation ──────────────────────────────────────── -->
      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-bundlegen-back">← Quay lại Analysis</button>
        <button class="btn btn-primary btn-lg" id="btn-bundlegen-download"
          ${results.length === 0 ? 'disabled' : ''}
          style="background:linear-gradient(135deg, #10b981 0%, #059669 100%);">
          📦 Download All Bundles (ZIP) — ${results.length} folder${results.length !== 1 ? 's' : ''}
        </button>
      </div>
    `;

    _bindEvents();
  }

  // ── Sub-renderers ──────────────────────────────────────────────

  // Trademark status card
  function _renderTrademarkStatus(state) {
    const status = state.trademarkStatus || 'loading';
    if (status === 'loaded') {
      return `
        <div style="margin-bottom:var(--space-3); padding:10px var(--space-3);
                    background:rgba(16,185,129,0.08); border-radius:var(--radius-md);
                    border:1px solid rgba(16,185,129,0.2); display:flex; align-items:center; gap:8px;">
          <span>🛡️</span>
          <span style="font-size:var(--text-xs); color:var(--color-success);">
            Trademark DB: <strong>${(state.trademarkCount || 0).toLocaleString()}</strong> keywords đã load
          </span>
        </div>`;
    }
    if (status === 'error') {
      return `
        <div style="margin-bottom:var(--space-3); padding:var(--space-3);
                    background:rgba(239,68,68,0.08); border-radius:var(--radius-md);
                    border:1px solid rgba(239,68,68,0.2);">
          <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
            <span>❌</span>
            <strong style="color:var(--color-error); font-size:var(--text-xs);">Trademark DB lỗi — không thể tạo bundle</strong>
          </div>
          <div style="font-size:11px; color:var(--text-muted); margin-bottom:8px;">${escHtml(state.trademarkLoadError || '')}</div>
          <button class="btn btn-secondary btn-sm" id="btn-retry-trademark">🔄 Thử lại</button>
        </div>`;
    }
    // loading
    return `
      <div style="margin-bottom:var(--space-3); padding:10px var(--space-3);
                  background:rgba(124,92,252,0.06); border-radius:var(--radius-md);
                  border:1px solid rgba(124,92,252,0.12); display:flex; align-items:center; gap:8px;">
        <span style="animation:spin 1s linear infinite; display:inline-block;">⏳</span>
        <span style="font-size:var(--text-xs); color:var(--text-muted);">Đang tải trademark database...</span>
      </div>`;
  }

  function _renderProgress(progress) {
    const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
    return `
      <div style="background:var(--bg-glass); border-radius:var(--radius-md); padding:var(--space-4); border:1px solid var(--border-subtle);">
        <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-size:var(--text-sm);">
          <span>🤖 Đang tạo bundles với GPT...</span>
          <span>${progress.done} / ${progress.total}</span>
        </div>
        <div style="background:var(--bg-elevated); border-radius:999px; height:8px; overflow:hidden;">
          <div style="height:100%; width:${pct}%; background:linear-gradient(90deg, #7c5cfc, #6c63ff);
                      border-radius:999px; transition:width 0.3s ease;"></div>
        </div>
        <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:6px;">${pct}% complete</div>
        ${progress.error ? `<div style="color:var(--color-error); font-size:var(--text-xs); margin-top:4px;">⚠️ ${escHtml(progress.error)}</div>` : ''}
      </div>
    `;
  }

  function _renderEmpty() {
    return `
      <div class="card" style="display:flex; flex-direction:column; align-items:center; justify-content:center;
                  min-height:400px; text-align:center;">
        <div style="font-size:64px; margin-bottom:var(--space-4); opacity:0.6;">📦</div>
        <h4 style="margin-bottom:var(--space-2);">Chưa có bundle nào</h4>
        <p style="color:var(--text-muted); max-width:320px; margin-bottom:var(--space-4);">
          Nhập danh sách entities ở bên trái, sau đó nhấn <strong>Generate Bundles with GPT</strong>.
        </p>
        <div style="display:flex; flex-direction:column; gap:var(--space-2); font-size:var(--text-sm); color:var(--text-secondary); text-align:left;">
          <div>📁 Mỗi entity → 1 folder</div>
          <div>📝 Title.txt (1 version, SEO-optimized)</div>
          <div>💬 <strong style="color:var(--accent-primary, #7c5cfc);">Quote.txt</strong> — GPT-generated design quote</div>
          <div>📋 Bullet Points.txt + Description.txt</div>
          <div>🔍 Search Terms.txt (≤249 bytes, từ Analysis)</div>
          <div>🖼️ PromptImage.txt (text-to-image prompt)</div>
        </div>
      </div>
    `;
  }

  function _renderResults(results, isJobTitle) {
    return `
      <div class="card" style="padding:0; overflow:hidden;">
        <div style="padding:var(--space-4); border-bottom:1px solid var(--border-subtle);
                    background:linear-gradient(135deg, rgba(124,92,252,0.08), rgba(139,92,246,0.04));">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <h4 style="margin:0;">✅ ${results.length} Bundle${results.length !== 1 ? 's' : ''} đã tạo</h4>
            <span style="font-size:var(--text-xs); color:var(--text-muted);">
              ${isJobTitle ? '💼 Job Title' : '👤 Name'} mode
            </span>
          </div>
        </div>
        <div style="max-height:600px; overflow-y:auto;">
          ${results.map((bundle, i) => `
            <div class="bundle-result-row" data-idx="${i}" style="
              padding:var(--space-3) var(--space-4); border-bottom:1px solid var(--border-subtle);
              cursor:pointer; transition:background 0.15s ease;
            " onmouseover="this.style.background='rgba(124,92,252,0.06)'" onmouseout="this.style.background='transparent'">
              <div style="display:flex; justify-content:space-between; align-items:center;">
                <div>
                  <div style="font-weight:var(--weight-semibold); color:var(--text-primary); margin-bottom:2px;">
                    📁 Bundle_${String(i+1).padStart(2,'0')}_${escHtml(bundle.entity)}
                  </div>
                  <div style="font-size:var(--text-xs); color:var(--text-muted); max-width:400px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                    ${escHtml(bundle.title)}
                  </div>
                </div>
                <span style="font-size:var(--text-xs); color:var(--color-success);">✓ Ready</span>
              </div>
            </div>
            <div class="bundle-detail-panel" id="bundle-detail-${i}" style="display:none;
              padding:var(--space-4); background:rgba(255,255,255,0.02); border-bottom:1px solid var(--border-subtle);">
              ${_renderBundleDetail(bundle)}
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function _renderBundleDetail(bundle) {
    const titlesArr = bundle.titles || [bundle.title || ''];
    const titlesHtml = titlesArr.map((t, i) =>
      `<div style="margin-bottom:6px;">
        <span style="font-size:9px; color:var(--color-primary); font-weight:var(--weight-bold); letter-spacing:.05em;">V${i+1}</span>
        <span style="margin-left:6px; color:var(--text-primary);">${escHtml(t)}</span>
      </div>`
    ).join('');

    return `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4); font-size:var(--text-sm);">
        <div>
          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">Title</div>
          <div style="margin-bottom:var(--space-3);">${titlesHtml}</div>

          ${bundle.final_quote ? `
          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">💬 Final Quote (Design Text)</div>
          <div style="margin-bottom:var(--space-3); font-size:var(--text-base); font-weight:var(--weight-semibold); color:var(--accent-primary, #7c5cfc);">${escHtml(bundle.final_quote)}</div>
          ${bundle.quote_family ? `<div style="font-size:10px; color:var(--text-muted); margin-bottom:var(--space-3);">Family: <em>${escHtml(bundle.quote_family)}</em></div>` : ''}
          ` : (bundle.quote ? `
          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">💬 Design Quote</div>
          <div style="margin-bottom:var(--space-3); font-size:var(--text-base); font-weight:var(--weight-semibold); color:var(--accent-primary, #7c5cfc);">${escHtml(bundle.quote)}</div>
          ` : '')}

          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">Description</div>
          <div style="margin-bottom:var(--space-3); color:var(--text-secondary); font-size:var(--text-xs); max-height:100px; overflow:auto;">${escHtml(bundle.description)}</div>

          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">Search Terms</div>
          <div style="font-family:monospace; font-size:11px; color:var(--text-secondary); max-height:60px; overflow:auto;
                      background:rgba(0,0,0,0.15); padding:6px 8px; border-radius:6px;">${escHtml(bundle.searchTerms)}</div>
        </div>
        <div>
          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">Bullet Points</div>
          <ul style="padding-left:16px; margin:0 0 var(--space-3) 0; color:var(--text-secondary); font-size:var(--text-xs);">
            ${(bundle.bullets || []).map(b => `<li style="margin-bottom:4px;">${escHtml(b)}</li>`).join('')}
          </ul>

          <div style="font-size:10px; letter-spacing:.08em; color:var(--text-muted); margin-bottom:4px; text-transform:uppercase;">PromptImage</div>
          <div style="font-family:monospace; font-size:11px; color:var(--text-secondary); max-height:120px; overflow:auto;
                      background:rgba(0,0,0,0.15); padding:6px 8px; border-radius:6px; white-space:pre-wrap;">${escHtml(bundle.promptImage)}</div>

          ${bundle._bundleContext ? `
          <div style="margin-top:var(--space-3); padding:var(--space-2) var(--space-3); background:rgba(124,92,252,0.06);
                      border-radius:var(--radius-sm); border:1px solid rgba(124,92,252,0.12);">
            <div style="font-size:9px; letter-spacing:.08em; color:var(--text-muted); text-transform:uppercase; margin-bottom:4px;">🎯 Creative Direction</div>
            <div style="font-size:10px; color:var(--text-secondary); display:flex; flex-wrap:wrap; gap:4px;">
              <span class="tag tag-primary" style="font-size:9px;">${escHtml(bundle._bundleContext.angle)}</span>
              <span class="tag tag-info" style="font-size:9px;">${escHtml(bundle._bundleContext.tone)}</span>
              <span class="tag tag-success" style="font-size:9px;">${escHtml(bundle._bundleContext.giftIntent)}</span>
              <span class="tag" style="font-size:9px;">${escHtml(bundle._bundleContext.useCase)}</span>
            </div>
          </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ── Bundle Context Generator ────────────────────────────────────
  // Creates per-bundle context to ensure each bundle gets unique creative direction.
  // Does NOT modify Step 1-3 keyword scoring/filtering/role assignment.

  const ANGLE_POOL = [
    'funny', 'appreciation', 'pride', 'gift', 'sarcastic',
    'motivational', 'cute', 'retirement', 'daily-use', 'identity',
  ];

  const TONE_POOL = [
    'playful', 'warm', 'bold', 'witty', 'heartfelt',
    'deadpan', 'cheerful', 'confident', 'lighthearted', 'sincere',
  ];

  const GIFT_INTENT_POOL = [
    'birthday gift', 'thank-you gift', 'holiday gift', 'office party gift',
    'retirement gift', 'coworker appreciation', 'self-purchase treat',
    'housewarming gift', 'graduation gift', 'just-because gift',
  ];

  const RECIPIENT_INTENT_POOL = [
    'for a friend', 'for a coworker', 'for mom/dad', 'for a boss',
    'for yourself', 'for a team', 'for a partner', 'for a sibling',
    'for a mentor', 'for anyone who loves coffee',
  ];

  const USE_CASE_POOL = [
    'morning coffee routine', 'office desk companion', 'work break stress relief',
    'kitchen display', 'conversation starter', 'desk personality piece',
    'daily commute mug', 'home office essential', 'breakroom standout',
    'weekend relaxation mug',
  ];

  /**
   * Build unique context for each bundle in the batch.
   * Rotates through creative direction pools so GPT receives
   * different angle/tone/intent per bundle.
   */
  function _buildBundleContext(index, total, project, detectedAngles) {
    const primaryAngle = detectedAngles?.primary?.label || 'funny';
    const secondaryAngle = detectedAngles?.secondary?.label || 'gift';

    return {
      bundleIndex: index + 1,
      bundleTotal: total,
      // Rotate through pools — each bundle gets a different combo
      angle: ANGLE_POOL[index % ANGLE_POOL.length],
      tone: TONE_POOL[index % TONE_POOL.length],
      giftIntent: GIFT_INTENT_POOL[index % GIFT_INTENT_POOL.length],
      recipientIntent: RECIPIENT_INTENT_POOL[index % RECIPIENT_INTENT_POOL.length],
      useCase: USE_CASE_POOL[index % USE_CASE_POOL.length],
      // Keep the primary detected angle for keyword alignment
      primaryAngle,
      secondaryAngle,
    };
  }

  // ── Batch Uniqueness Validation ────────────────────────────────
  // Checks for duplicate/near-duplicate outputs within a batch.

  function _wordSet(text) {
    return new Set(String(text || '').toLowerCase().split(/\s+/).filter(w => w.length > 2));
  }

  function _wordOverlapRatio(a, b) {
    const setA = _wordSet(a);
    const setB = _wordSet(b);
    if (setA.size === 0 || setB.size === 0) return 0;
    let overlap = 0;
    for (const w of setA) { if (setB.has(w)) overlap++; }
    return overlap / Math.min(setA.size, setB.size);
  }

  function _validateBatchUniqueness(results) {
    const maxOverlap = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
      ? ConfigService.get('listing.max_title_overlap_ratio', 0.6)
      : 0.6;

    const warnings = [];

    for (let i = 0; i < results.length; i++) {
      for (let j = i + 1; j < results.length; j++) {
        const a = results[i], b = results[j];
        // Title exact-match
        if (a.title && b.title && a.title.toLowerCase() === b.title.toLowerCase()) {
          warnings.push(`⚠️ Bundle ${i+1} & ${j+1}: exact duplicate titles`);
        }
        // Title near-duplicate
        const titleOverlap = _wordOverlapRatio(a.title, b.title);
        if (titleOverlap > maxOverlap) {
          warnings.push(`⚠️ Bundle ${i+1} & ${j+1}: title overlap ${(titleOverlap*100).toFixed(0)}% (max ${maxOverlap*100}%)`);
        }
        // Description near-duplicate
        const descOverlap = _wordOverlapRatio(a.description, b.description);
        if (descOverlap > 0.8) {
          warnings.push(`⚠️ Bundle ${i+1} & ${j+1}: description overlap ${(descOverlap*100).toFixed(0)}%`);
        }
      }
    }

    if (warnings.length > 0) {
      console.warn('[BundleGen] Batch uniqueness warnings:', warnings);
    }
    return warnings;
  }

  // ── GPT Prompt Builder ─────────────────────────────────────────

  function _buildPrompt(entity, scored, project, angles, quoteFamily = '', bundleContext = null, previousTitles = [], trademarkAvoidNote = '') {
    const isJobTitle = project.dataMode !== 'name';
    const productType = project.productType || 'mug';
    const entityLabel = isJobTitle ? 'Job Title' : 'Name';

    // Group keywords by role
    const titleKws   = scored.filter(k => k.role === 'title').map(k => k.search_term).slice(0, 8);
    const bulletKws  = scored.filter(k => k.role === 'bullet').map(k => k.search_term).slice(0, 12);
    const descKws    = scored.filter(k => k.role === 'description').map(k => k.search_term).slice(0, 10);
    const backendKws = scored.filter(k => k.role === 'backend').map(k => k.search_term).slice(0, 15);

    // Build keyword detail strings with volume/conversion data for AI context
    const titleKwDetail = scored.filter(k => k.role === 'title').slice(0, 8).map(k => {
      const parts = [`"${k.search_term}"`];
      if (k.search_volume) parts.push(`vol:${k.search_volume}`);
      if (k.search_conversion) parts.push(`conv:${(k.search_conversion * 100).toFixed(1)}%`);
      return parts.join(' ');
    }).join('\n  - ') || 'N/A';

    const bulletKwDetail = scored.filter(k => k.role === 'bullet').slice(0, 12).map(k => {
      return `"${k.search_term}" (vol:${k.search_volume || 0})`;
    }).join(', ') || 'N/A';

    // Get primary angle info
    const primaryAngle = angles?.primary ? `${angles.primary.label} (${angles.primary.id})` : 'general';
    const secondaryAngle = angles?.secondary ? `${angles.secondary.label}` : 'none';

    // Read config values
    const searchTermsMaxBytes = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
      ? ConfigService.get('listing.search_terms_max_bytes', 249)
      : 249;

    const modeDescription = isJobTitle
      ? 'Job Title — profession-themed, workplace humor, career identity product'
      : 'Name — personalized, recipient-focused, family/relationship gift product';

    // Build quote family section
    let quoteFamilySection = '';
    if (quoteFamily) {
      if (typeof ConfigService !== 'undefined' && ConfigService.isLoaded()
          && ConfigService.get('prompts.quote_family_derive_section')) {
        quoteFamilySection = ConfigService.getPrompt('quote_family_derive_section', {
          quoteFamily, entity, productType,
        });
      } else {
        quoteFamilySection = `### 0) Final Quote — Derive from Quote Family
You are given a quote family/creative pattern: "${quoteFamily}"
Your task is to REWRITE and EXPAND this pattern into a unique, fresh "final_quote" for this specific bundle.
- Keep the same creative direction but vary the wording, structure, and phrasing.
- The final_quote must contain the exact literal text "${entity}".
- 2-10 words, catchy, print-ready for a ${productType} design.
- Do NOT just copy the template verbatim. Create a variation that feels unique.
`;
      }
    } else {
      if (typeof ConfigService !== 'undefined' && ConfigService.isLoaded()
          && ConfigService.get('prompts.quote_no_family_section')) {
        quoteFamilySection = ConfigService.getPrompt('quote_no_family_section', {
          entity, productType,
        });
      } else {
        quoteFamilySection = `### 0) Final Quote
Generate a catchy, print-ready design quote (2-10 words) for this ${productType}.
- Must contain the exact literal text "${entity}".
- Suitable for POD printing.
`;
      }
    }

    // Build prompts from config or fallback
    let systemPrompt, userPrompt;

    const vars = {
      entity, productType, entityLabel, modeDescription,
      primaryAngle, secondaryAngle,
      titleKwDetail, bulletKwDetail,
      descKws: descKws.join(', ') || 'N/A',
      backendKws: backendKws.join(', ') || 'N/A',
      searchTermsMaxBytes,
      quoteFamilySection,
      quoteFamily: quoteFamily || '',
      // Per-bundle context (new — for bundle-specific generation)
      bundleAngle: bundleContext?.angle || primaryAngle,
      bundleTone: bundleContext?.tone || 'playful',
      bundleGiftIntent: bundleContext?.giftIntent || 'general gift',
      bundleRecipientIntent: bundleContext?.recipientIntent || 'for anyone',
      bundleUseCase: bundleContext?.useCase || 'daily use',
      bundleIndex: bundleContext?.bundleIndex || 1,
      bundleTotal: bundleContext?.bundleTotal || 1,
    };

    // Build bundle-specific section to append to user prompt
    let bundleSpecificSection = '';
    if (bundleContext) {
      bundleSpecificSection += `\n## Bundle-Specific Creative Direction (Bundle ${bundleContext.bundleIndex}/${bundleContext.bundleTotal})
- Creative Angle for this bundle: ${bundleContext.angle}
- Tone: ${bundleContext.tone}
- Gift Intent: ${bundleContext.giftIntent}
- Recipient: ${bundleContext.recipientIntent}
- Featured Use Case: ${bundleContext.useCase}
- IMPORTANT: Use this specific angle/tone/intent to make this bundle's listing DISTINCT from others in the batch.
`;
    }

    // Inject previous titles to avoid duplication
    if (previousTitles.length > 0) {
      bundleSpecificSection += `\n## Previously Generated Titles (DO NOT duplicate or closely paraphrase these)
${previousTitles.map((t, i) => `  ${i+1}. "${t}"`).join('\n')}
- Your title MUST be structurally different from all titles above.
- Vary the word order, phrasing pattern, and keyword placement.
`;
    }

    if (typeof ConfigService !== 'undefined' && ConfigService.isLoaded()
        && ConfigService.get('prompts.listing_system')) {
      systemPrompt = ConfigService.getPrompt('listing_system', vars);
      userPrompt = ConfigService.getPrompt('listing_user', vars);
    } else {
      // ── Hardcoded fallback ──
      systemPrompt = `You are an expert Amazon listing optimizer for Print-on-Demand (POD) products on Amazon.com.

## Your Writing Principles
- Amazon-safe content ONLY. No medical, legal, or exaggerated claims.
- Prioritize CLARITY and READABILITY first, SEO second.
- Do NOT keyword stuff. Avoid repeating near-duplicate phrases (e.g. do not put "funny coffee mug, funny mugs, coffee cups" all together).
- Use natural, professional English.

## Amazon Listing Content Rules

### Title Rules
- Must be clean, readable, and focused on exactly ONE primary keyword.
- Do not stuff multiple closely related phrases into the title.
- Use one of these logical formats:
  Format 1: [Entity/Placeholder] [Core Phrase] [Product Type]
  Format 2: [Core Phrase] [Product Type] for [Entity/Placeholder]
- Front-load the most important keyword.
- ⚠️ NEVER start the title with the entity "${entity}" — Amazon's system will interpret it as a brand name.

### Bullet Point Rules
- Focus on READABILITY and BUYER BENEFIT first.
- Only use a MAXIMUM of 1 SEO support phrase per bullet. Do not force keywords if they sound unnatural.
- Do not repeat the same phrases (like "funny coffee mug") across all bullets.
- Follow this exact 5-bucket structure:
  1. Use case (Workday relief, morning coffee, desk setup, etc.)
  2. Gift intent (Birthdays, office parties, thank you, for coworkers/friends)
  3. Product facts (Ceramic, everyday durability, comfortable handle)
  4. Humor/Design angle (Witty, bold office humor, stands out)
  5. Everyday appeal (Cheerful addition, simple useful gift)

### Description Rules
- Expand the product story naturally without simply repeating title or bullets.
- Focus on emotional benefits and a subtle call-to-action.

### Search Terms (Backend) Rules
- Search Terms are for the remaining valuable index terms.
- Strictly DO NOT copy words already in the title.
- Do not repeat variations of the same root word excessively.
- Only keep product terms if they add true index value.
- Use SINGLE SPACES to separate — NO commas.
- Total must be ≤${searchTermsMaxBytes} bytes.`;

      userPrompt = `## Product Context
- Marketplace: Amazon.com
- Category: Print-on-Demand / ${productType}
- Product: ${productType} (e.g., 11oz ceramic coffee mug, t-shirt, etc.)
- ${entityLabel}: "${entity}"
- Data Mode: ${modeDescription}
- Primary Angle: ${primaryAngle}
- Secondary Angle: ${secondaryAngle}
- Tone of Voice: Professional, warm, gift-oriented
- Language: English

## Important Keywords (from Amazon POE data analysis)

### Primary Keywords (MUST appear in title — sorted by search volume)
  - ${titleKwDetail}

### Secondary Keywords (distribute across bullet points)
${bulletKwDetail}

### Description Support Keywords (weave naturally into description)
${descKws.join(', ') || 'N/A'}

### Backend / Long-tail Candidates (for search terms field ONLY)
${backendKws.join(', ') || 'N/A'}

## Output Required

${quoteFamilySection}
### 1) Optimized Title
Write exactly 1 title (≤200 characters, aim 80-150 chars):
- Focus on exactly ONE highest-volume primary keyword. Do NOT stuff secondary phrases into the title.
- Strict Format: "[Core Phrase] [Product Type] for [Entity]" or "[Entity] [Core Phrase] [Product Type]".
- MANDATORY: You MUST include the exact literal text "${entity}" naturally within the title.
- Never start the title with "${entity}".

### 2) Bullet Points
Write exactly 5 bullet points. Each bullet:
- Start with a short CAPITALIZED benefit phrase (2-4 words)
- Maximum 1 SEO phrase per bullet. Do not overwhelm with keywords.
- Bucket structure: (1) Use case, (2) Gift intent, (3) Product facts, (4) Humor angle, (5) Everyday appeal.

### 3) Product Description
Write 1 engaging description (150-300 words):
- Naturally weave in description support keywords
- Expand the product story — do NOT repeat title or bullets verbatim
- Include use cases, emotional benefits, and a subtle call-to-action
- HTML formatting allowed (<b>, <br>, <ul>/<li>)
- Naturally mention the design's final_quote as part of the product story.

### 4) PromptImage — POD Print-Ready Design Prompt

Generate ONE single-line image prompt for a POD design.
- Use the final_quote you derived in section 0 as the text on the design.
- Style: auto-detect based on keyword vibe (typography / vintage / cartoon / minimalist)
- Max 8-10 words for text on design
- Describe: subject, style, centered composition, simple visual element, color hints, high contrast
- Print-ready, clean background, no mockup

**MANDATORY SUFFIX (append to every prompt):**
, vector style, centered composition, isolated design, no background elements, no shadow, no perspective, flat layout, clean edges, sharp lines, printable, print-ready design, clean background, no mockup, high contrast

Return promptImage as ONE single line of text.

## OUTPUT FORMAT (JSON only, no markdown code fences)
{
  "final_quote": "the unique derived quote for this bundle",
  "title": "single best title",
  "bullets": ["bullet 1", "bullet 2", "bullet 3", "bullet 4", "bullet 5"],
  "description": "full description with HTML",
  "promptImage": "single line image prompt with mandatory suffix appended"
}`;
    }

    // Append bundle-specific creative direction and anti-duplication instructions
    if (bundleSpecificSection) {
      userPrompt += bundleSpecificSection;
    }

    // Append trademark avoidance note if provided (injected on retry)
    if (trademarkAvoidNote) {
      userPrompt += trademarkAvoidNote;
    }

    return [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ];
  }

  // ── Generate all bundles sequentially ──────────────────────────

  async function _generateAllBundles(entities) {
    const state = AppState.getState();
    const { scoredKeywords, project, detectedAngles } = state;

    // Disable generate button during generation
    const genBtn = document.getElementById('btn-generate-bundles-gpt');
    if (genBtn) { genBtn.disabled = true; genBtn.innerHTML = '⏳ Đang tạo...'; }

    AppState.setState({
      bundleGenEntities: entities,
      bundleGenResults: [],
      bundleGenProgress: { done: 0, total: entities.length, running: true, error: null },
    });
    const progressEl = document.getElementById('bundlegen-progress');
    if (progressEl) progressEl.innerHTML = _renderProgress({ done: 0, total: entities.length, running: true });

    // ── §15 Template-first: 1 GPT call for quote templates ──
    let quoteTemplates = [];
    if (typeof QuoteEngine !== 'undefined' && GptClient.hasApiKey()) {
      try {
        const groupConfig = {
          mode: project.dataMode || 'job_title',
          productType: project.productType || 'mug',
          angle: detectedAngles?.primary?.label || 'funny',
          tone: 'playful',
          niche: project.selectedNiches?.[0] || '',
        };
        console.log('[BundleGen] Generating GPT quote templates...');
        quoteTemplates = await QuoteEngine.generateQuoteTemplatesGPT(groupConfig);
        console.log(`[BundleGen] Got ${quoteTemplates.length} quote templates:`, quoteTemplates);
      } catch (err) {
        console.warn('[BundleGen] Quote template GPT failed:', err.message);
      }
    }

    // ── §12.3 Build search terms from Analysis keywords (NOT GPT) ──
    // Note: keyword role assignment from Steps 1-3 is NOT modified here.
    // We only READ the already-assigned roles to build search terms.
    const backendKws = scoredKeywords.filter(k => k.role === 'backend');

    const results = [];
    const previousTitles = []; // Track titles for uniqueness enforcement
    const MAX_RETRIES = 2;
    const RETRY_DELAY_MS = 3000;

    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      let success = false;
      let trademarkAvoidNote = ''; // reset per entity

      // ── Per-bundle context for unique creative direction ──
      const bundleContext = _buildBundleContext(i, entities.length, project, detectedAngles);

      // Pick a quote family for this bundle (round-robin across families)
      let quoteFamily = '';
      if (quoteTemplates.length > 0) {
        const templateIdx = i % quoteTemplates.length;
        quoteFamily = quoteTemplates[templateIdx]; // raw template with {ENTITY}
      }

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          if (attempt > 0) {
            const retryProgress = document.getElementById('bundlegen-progress');
            if (retryProgress) {
              retryProgress.innerHTML = _renderProgress({
                done: i, total: entities.length, running: true,
                error: `🔄 Retry ${attempt}/${MAX_RETRIES} cho "${entity}"...`,
              });
            }
            await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
          }

          const messages = _buildPrompt(
            entity, scoredKeywords, project, detectedAngles,
            quoteFamily, bundleContext, previousTitles, trademarkAvoidNote
          );
          const maxTokensListing = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
            ? ConfigService.get('models.max_tokens_listing', 2500)
            : 2500;
          const parsed = await GptClient.callGpt(messages, maxTokensListing);

          // §12.0 Title: 1 version only
          const title = typeof parsed.title === 'string' ? parsed.title
            : (Array.isArray(parsed.titles) ? parsed.titles[0] : '');

          // Extract final_quote from GPT response
          const finalQuote = parsed.final_quote || '';

          // §12.3 Search terms: use Analysis backend keywords, NOT GPT
          // Build per-bundle search terms by excluding words already in this bundle's title/bullets
          const usedWords = new Set();
          title.toLowerCase().split(/\s+/).forEach(w => usedWords.add(w));
          (parsed.bullets || []).forEach(b => b.toLowerCase().split(/\s+/).forEach(w => usedWords.add(w)));

          // Shuffle backend keywords per bundle for variety
          // Start from a different offset so each bundle prioritizes different long-tail terms
          const shuffledBackendKws = [...backendKws];
          const offset = i * 3; // rotate start position
          if (offset > 0 && shuffledBackendKws.length > offset) {
            const rotated = shuffledBackendKws.splice(0, offset % shuffledBackendKws.length);
            shuffledBackendKws.push(...rotated);
          }

          let searchTerms = '';
          if (typeof TemplateSystem !== 'undefined' && shuffledBackendKws.length > 0) {
            searchTerms = TemplateSystem.buildBackendTerms(shuffledBackendKws, [...usedWords]);
          } else {
            searchTerms = parsed.searchTerms || '';
          }

          // ── Trademark Check ──────────────────────────────────────
          let tmViolations = null;
          if (TrademarkChecker.isLoaded()) {
            const tmCheck = TrademarkChecker.checkBundle({
              title,
              bullets: parsed.bullets || [],
              description: parsed.description || '',
              quote: finalQuote,
              searchTerms,
            });

            if (tmCheck.hasViolations) {
              const logMsg = TrademarkChecker.formatViolationLog(tmCheck);
              console.warn(`[TrademarkCheck] "${entity}" attempt ${attempt + 1}/${MAX_RETRIES + 1}: ${logMsg}`);

              const pElTm = document.getElementById('bundlegen-progress');
              if (pElTm) {
                pElTm.innerHTML = _renderProgress({
                  done: i, total: entities.length, running: true,
                  error: `🔍 Trademark vi phạm: [${tmCheck.violations.flatMap(v => v.terms).join(', ')}]${
                    attempt < MAX_RETRIES ? ' — đang retry...' : ' — vượt quá số lần thử'}`
                });
              }

              if (attempt < MAX_RETRIES) {
                trademarkAvoidNote = TrademarkChecker.buildAvoidanceNote(tmCheck);
                await new Promise(r => setTimeout(r, RETRY_DELAY_MS));
                continue; // retry với avoidance note
              }

              // Hết retry: giữ bundle nhưng đánh dấu vi phạm
              tmViolations = tmCheck.violations;
              console.warn(`[TrademarkCheck] "${entity}" vẫn còn vi phạm sau ${MAX_RETRIES + 1} lần thử.`);
            } else {
              trademarkAvoidNote = ''; // reset khi không còn vi phạm
            }
          }
          // ── End Trademark Check ─────────────────────────────────

          // Track this title for uniqueness in subsequent bundles
          if (title && !title.startsWith('[ERROR]')) {
            previousTitles.push(title);
          }

          results.push({
            entity,
            title: title || '',
            titles: [title],
            quote_family: quoteFamily,
            final_quote: finalQuote,
            quote: finalQuote, // backward compat
            bullets: parsed.bullets || [],
            description: parsed.description || '',
            searchTerms,
            promptImage: parsed.promptImage || '',
            // Store bundle context metadata for debugging/display
            _bundleContext: {
              angle: bundleContext.angle,
              tone: bundleContext.tone,
              giftIntent: bundleContext.giftIntent,
              useCase: bundleContext.useCase,
            },
            // Trademark check results
            trademarkViolations: tmViolations || [],
            hasTrademarkViolation: tmViolations !== null && tmViolations.length > 0,
          });

          success = true;
          break;

        } catch (err) {
          console.error(`Bundle gen attempt ${attempt + 1} failed for "${entity}":`, err);
          if (attempt === MAX_RETRIES) {
            results.push({
              entity,
              title: `[ERROR] Failed to generate for ${entity}`,
              quote_family: quoteFamily,
              final_quote: '',
              quote: '',
              bullets: [],
              description: `Error after ${MAX_RETRIES + 1} attempts: ${err.message}`,
              searchTerms: '',
              promptImage: '',
            });
          }
        }
      }

      AppState.setState({
        bundleGenResults: [...results],
        bundleGenProgress: { done: i + 1, total: entities.length, running: true, error: null },
      });

      const pEl = document.getElementById('bundlegen-progress');
      if (pEl) {
        pEl.innerHTML = _renderProgress({
          done: i + 1, total: entities.length, running: true,
          error: !success ? `⚠️ "${entity}" failed after ${MAX_RETRIES + 1} attempts. Continuing...` : null,
        });
      }
    }

    // ── Batch uniqueness validation ──
    const validResults = results.filter(r => !r.title.startsWith('[ERROR]'));
    const shouldCheckUniqueness = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
      ? ConfigService.get('listing.uniqueness_check', true)
      : true;
    const uniquenessWarnings = shouldCheckUniqueness ? _validateBatchUniqueness(validResults) : [];

    // Done
    AppState.setState({
      bundleGenResults: results,
      bundleGenProgress: { done: entities.length, total: entities.length, running: false, error: null },
    });

    if (genBtn) {
      genBtn.disabled = false;
      genBtn.innerHTML = '🤖 Generate Bundles with GPT';
    }

    render();

    const successCount = validResults.length;
    const failCount = results.length - successCount;
    if (failCount > 0) {
      _showToast(`⚠️ Hoàn tất: ${successCount} thành công, ${failCount} lỗi.`, 'warn');
    } else if (uniquenessWarnings.length > 0) {
      _showToast(`✅ Đã tạo ${results.length} bundles. ⚠️ ${uniquenessWarnings.length} cảnh báo trùng lặp (xem console).`, 'warn');
    } else {
      _showToast(`✅ Đã tạo ${results.length} bundles thành công!`, 'success');
    }
  }

  // ── ZIP Download ───────────────────────────────────────────────

  async function _downloadZip(results) {
    if (typeof JSZip === 'undefined') {
      _showToast('❌ JSZip chưa được tải. Kiểm tra kết nối mạng.', 'error');
      return;
    }

    const zip = new JSZip();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

    results.forEach((bundle, i) => {
      const folderName = `Bundle_${String(i + 1).padStart(2, '0')}_${_sanitizeFilename(bundle.entity)}`;
      const folder = zip.folder(folderName);

      // Title: single version
      folder.file('Title.txt', bundle.title || '');
      // Quote: final_quote (GPT-derived from family)
      const quoteContent = bundle.final_quote
        ? `Final Quote: ${bundle.final_quote}\n\nQuote Family: ${bundle.quote_family || 'N/A'}\nEntity: ${bundle.entity}\nMode: template-first`
        : (bundle.quote || '');
      if (quoteContent) folder.file('Quote.txt', quoteContent);
      folder.file('Bullet Points.txt', (bundle.bullets || []).join('\n\n'));
      folder.file('Description.txt', bundle.description || '');
      folder.file('Search Terms.txt', bundle.searchTerms || '');
      folder.file('PromptImage.txt', bundle.promptImage || '');
    });

    try {
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `POD_Bundles_${timestamp}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      _showToast(`✅ Đã tải ZIP với ${results.length} bundles!`, 'success');
    } catch (err) {
      _showToast('❌ Lỗi tạo ZIP: ' + err.message, 'error');
    }
  }

  function _sanitizeFilename(name) {
    return String(name || 'unknown')
      .replace(/[<>:"/\\|?*]/g, '_')
      .replace(/\s+/g, '_')
      .slice(0, 50);
  }

  // ── Event binding ──────────────────────────────────────────────

  function _bindEvents() {
    // Input count state sync
    const countInput = document.getElementById('bundlegen-count-input');
    countInput?.addEventListener('input', e => {
      let val = parseInt(e.target.value, 10);
      if (isNaN(val) || val < 1) val = 1;
      if (val > 50) val = 50;
      AppState.setState({ bundleGenCount: val });
    });

    // Go to Setup for API key
    document.getElementById('btn-go-setup-api')?.addEventListener('click', () => {
      App.navigateTo('setup');
    });

    // Generate bundles
    document.getElementById('btn-generate-bundles-gpt')?.addEventListener('click', async () => {
      const state = AppState.getState();
      const inputVal = document.getElementById('bundlegen-count-input')?.value;
      const count = parseInt(inputVal, 10) || state.bundleGenCount || 5;

      if (count < 1) {
        _showToast('⚠️ Số lượng bundle phải lớn hơn 0.', 'warn');
        return;
      }

      if (count > 50) {
        _showToast('⚠️ Tối đa 50 bundles mỗi lần. Vui lòng giảm số lượng.', 'warn');
        return;
      }

      // Generate an array of placeholder entities based on count
      const entities = Array(count).fill('{ENTITY}');

      if (!GptClient.hasApiKey()) {
        _showToast('⚠️ Chưa có API Key. Vào Setup → AI Settings để cấu hình.', 'warn');
        return;
      }

      // Trademark guard — block nếu database chưa sẵn sàng
      if (!TrademarkChecker.isLoaded()) {
        const state = AppState.getState();
        if (state.trademarkStatus === 'error') {
          _showToast(`❌ Trademark database lỗi: ${state.trademarkLoadError || 'Unknown'}. Nhấn Thử lại trước khi generate.`, 'error');
        } else {
          _showToast('⏳ Trademark database đang tải. Vui lòng chờ vài giây rồi thử lại.', 'warn');
        }
        return;
      }

      await _generateAllBundles(entities);
    });

    // Bundle row expand/collapse
    document.querySelectorAll('.bundle-result-row').forEach(row => {
      row.addEventListener('click', () => {
        const idx = row.dataset.idx;
        const detail = document.getElementById(`bundle-detail-${idx}`);
        if (detail) {
          detail.style.display = detail.style.display === 'none' ? '' : 'none';
        }
      });
    });

    // Download ZIP
    document.getElementById('btn-bundlegen-download')?.addEventListener('click', async () => {
      const state = AppState.getState();
      const results = state.bundleGenResults || [];
      if (results.length === 0) return;

      const btn = document.getElementById('btn-bundlegen-download');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '⏳ Đang tạo ZIP...';
      }
      await _downloadZip(results);
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = `📦 Download All Bundles (ZIP) — ${results.length} folder${results.length !== 1 ? 's' : ''}`;
      }
    });

    // Trademark retry button
    document.getElementById('btn-retry-trademark')?.addEventListener('click', async () => {
      AppState.setState({ trademarkStatus: 'loading', trademarkLoadError: null });
      render();
      try {
        const count = await TrademarkChecker.loadAsync();
        AppState.setState({ trademarkStatus: 'loaded', trademarkCount: count, trademarkLoadError: null });
        _showToast(`✅ Trademark database đã load: ${count} keywords`, 'success');
      } catch (err) {
        AppState.setState({ trademarkStatus: 'error', trademarkLoadError: err.message });
        _showToast(`❌ Vẫn lỗi: ${err.message}`, 'error');
      }
      render();
    });

    // Navigation
    document.getElementById('btn-bundlegen-back')?.addEventListener('click', () => App.navigateTo('analysis'));
  }

  // ── Toast helper ───────────────────────────────────────────────

  function _showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
      success: 'var(--color-success)',
      error: 'var(--color-error)',
      warn: 'var(--color-warning)',
      info: 'var(--color-primary)',
    };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
      background: ${colors[type] || colors.info};
      color: white; padding: 10px 18px; border-radius: var(--radius-md);
      font-size: var(--text-sm); font-weight: var(--weight-semibold);
      box-shadow: 0 4px 20px rgba(0,0,0,0.3); animation: fadeIn 0.2s ease;
      margin-bottom: 8px;
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }

  return { render };
})();
