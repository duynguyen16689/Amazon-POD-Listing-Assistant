// ========================================
// Screen 5: Batch Scale Generator
// Scale Upgrade §11, §12, §15.2, §15.3
// ========================================

const ScreenBatch = (() => {

  // ── Render ────────────────────────────────────────────────────────────
  function render() {
    const state = AppState.getState();
    const { batchProgress, batchListings, batchConfig, scoredKeywords, detectedAngles, project } = state;

    const mode = batchConfig.mode || project.dataMode || 'job_title';
    const productType = batchConfig.productType || state.selectedProductType || project.productType || 'mug';
    const isJobTitle = mode === 'job_title';
    const PRODUCT_LABELS = { mug: '☕ Mug', shirt: '👕 Shirt', poster: '🖼️ Poster', blanket: '🛋️ Blanket' };

    // Get unique customer needs from keyword data
    const needs = getCustomerNeeds(scoredKeywords);

    const families = TemplateSystem.getFamiliesFor
      ? TemplateSystem.getFamiliesFor(mode, productType)
      : TemplateSystem.getFamiliesForMode(mode);
    const selectedFamily = batchConfig.templateFamilyId || families[0]?.id || '';

    const container = document.getElementById('screen-batch');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">⚡ Bảng điều khiển Batch</h2>
          <p class="section-description">
            Cấu hình thiết lập bên trái, dán danh sách định danh và nhấn <strong>Tạo Batch</strong>.
          </p>
        </div>
        <div style="display:flex; gap:var(--space-2); align-items:center;">
          <span class="mode-badge ${isJobTitle ? 'badge-job' : 'badge-name'}">
            ${isJobTitle ? '💼 Chế độ Job Title' : '👤 Chế độ Name'}
          </span>
          <span class="mode-badge" style="background:rgba(124,92,252,0.12);color:var(--accent-primary);border:1px solid rgba(124,92,252,0.25);">
            ${PRODUCT_LABELS[productType] || '☕ Mug'}
          </span>
        </div>
      </div>

      <div class="batch-layout">
        <!-- ── Left: Config panel ─────────────────────────────────── -->
        <div class="batch-config-panel">

          <!-- Customer Need -->
          <div class="card" style="margin-bottom:var(--space-4);">
            <h4 style="margin-bottom:var(--space-4);">🎯 Bước 1 — Chọn ngách</h4>
            <div class="form-group">
              <label class="form-label">Nhu cầu khách hàng / Ngách</label>
              <select class="form-select" id="batch-customer-need">
                <option value="">— Tất cả ngách —</option>
                ${needs.map(n => `<option value="${n}" ${batchConfig.customerNeed === n ? 'selected' : ''}>${n}</option>`).join('')}
              </select>
              <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px;">
                Lấy từ kết quả phân tích. Lọc ngữ cảnh từ khóa cho batch này.
              </div>
            </div>
          </div>

          <!-- Template Family -->
          <div class="card" style="margin-bottom:var(--space-4);">
            <h4 style="margin-bottom:var(--space-4);">📐 Bước 2 — Chọn Template Family</h4>
            <div class="template-family-grid" id="template-family-grid">
              ${families.map(f => `
                <div class="template-family-card ${selectedFamily === f.id ? 'selected' : ''}" data-family="${f.id}">
                  <div class="template-family-emoji">${f.emoji}</div>
                  <div class="template-family-name">${f.label}</div>
                  <div class="template-family-desc">${f.description}</div>
                  <div class="template-family-pattern">${f.patterns[0]}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Entity List — mode-aware (spec §3) -->
          <div class="card" style="margin-bottom:var(--space-4);">
            <h4 style="margin-bottom:var(--space-4);">
              📋 Bước 3 — ${isJobTitle ? 'Danh sách Job Title' : 'Danh sách Tên'}
            </h4>
            <p style="font-size:var(--text-sm); color:var(--text-muted); margin-bottom:var(--space-3);">
              ${isJobTitle
                ? 'Dán mỗi chức danh trên một dòng. Hệ thống sẽ tự xóa dòng trùng.'
                : 'Dán mỗi tên trên một dòng. Hệ thống sẽ tự xóa dòng trùng.'}
            </p>
            <textarea class="form-textarea batch-entity-input" id="batch-entity-input" rows="10"
              placeholder="${isJobTitle
                ? 'Boss\nTeacher\nNurse\nManager\nAnalyst'
                : 'Emma\nOlivia\nLiam\nNoah\nSophia'}"
            >${(state.batchEntities || []).join('\n')}</textarea>
            <div class="entity-counter-badge" id="entity-counter">
              ${(state.batchEntities || []).length} mục
            </div>
          </div>

          <!-- Options -->
          <div class="card" style="margin-bottom:var(--space-4);">
            <h4 style="margin-bottom:var(--space-4);">⚙️ Bước 4 — Tùy chọn</h4>
            <div class="form-group">
              <label class="form-label">Biến thể trên mỗi mục: <strong id="variations-display">${batchConfig.numVariations || 1}</strong></label>
              <input type="range" class="form-range" id="batch-variations"
                min="1" max="3" value="${batchConfig.numVariations || 1}" step="1">
              <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px;">
                Mỗi biến thể dùng một mẫu tiêu đề khác nhau.
              </div>
            </div>
            <div class="form-group" style="margin-top:var(--space-4);">
              <label class="toggle-wrapper">
                <input type="checkbox" class="toggle-input" id="batch-use-ai"
                  ${(project.useAI && typeof GptClient !== 'undefined' && GptClient.hasApiKey()) ? 'checked' : ''}
                  ${!GptClient?.hasApiKey() ? 'disabled' : ''}>
                <span class="toggle-track"></span>
                <span class="toggle-label">🤖 AI Rewrite
                  ${!GptClient?.hasApiKey() ? '<span style="color:var(--color-warning);font-size:var(--text-xs);"> (chưa có API key)</span>' : ''}
                </span>
              </label>
              <div style="font-size:var(--text-xs); color:var(--text-muted); margin-top:4px;">
                AI sẽ cải thiện đầu ra từ template mà không rời khỏi ràng buộc từ khóa.
              </div>
            </div>
          </div>

          <!-- Generate Button -->
          <button class="btn btn-primary btn-lg w-full" id="btn-generate-batch" style="width:100%;">
            ⚡ Tạo Batch
          </button>
        </div>

        <!-- ── Right: Output Review panel ─────────────────────────── -->
        <div class="batch-output-panel">
          ${batchProgress.running ? renderProgress(batchProgress) : ''}
          ${batchListings.length > 0 ? renderOutputTable(batchListings) : renderOutputEmpty()}
        </div>
      </div>

      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-batch-back">← Quay lại Listing</button>
        <button class="btn btn-primary btn-lg" id="btn-batch-export"
          ${batchListings.length === 0 ? 'disabled' : ''}>
          Xuất Batch (${batchListings.length}) →
        </button>
      </div>
    `;

    bindEvents();
  }

  // ── Render: Progress bar with live log ────────────────────────────────
  function renderProgress(progress) {
    const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
    return `
      <div class="batch-progress-container">
        <div class="batch-progress-header">
          <span>⚡ Đang tạo batch listing...</span>
          <span>${progress.done} / ${progress.total} mục</span>
        </div>
        <div class="batch-progress-bar">
          <div class="batch-progress-fill" style="width:${pct}%"></div>
        </div>
        ${progress.error ? `<div class="batch-progress-error">⚠️ ${escHtml(progress.error)}</div>` : ''}
        <div class="batch-live-log" id="batch-live-log" style="
          max-height:180px; overflow-y:auto; margin-top:var(--space-3);
          background:rgba(0,0,0,0.3); border-radius:var(--radius-md);
          padding:var(--space-3); font-size:var(--text-xs);
          font-family:var(--font-mono,'Consolas',monospace); color:var(--text-muted);
          border:1px solid rgba(255,255,255,0.06);
        "></div>
      </div>
    `;
  }

  // ── Live log helper ───────────────────────────────────────────────────
  function appendLog(msg, type = 'info') {
    const log = document.getElementById('batch-live-log');
    if (!log) return;
    const colors = { info: '#8b8fa3', success: '#4ade80', warn: '#f59e0b', error: '#ef4444', retry: '#60a5fa' };
    const icons = { info: '›', success: '✓', warn: '⚠', error: '✗', retry: '↻' };
    const line = document.createElement('div');
    line.style.color = colors[type] || colors.info;
    line.style.marginBottom = '2px';
    line.textContent = `${icons[type] || '›'} ${msg}`;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
  }

  // ── Render: Empty state ───────────────────────────────────────────────
  function renderOutputEmpty() {
    const isJobTitle = AppState.getState()?.project?.dataMode !== 'name';
    return `
      <div class="batch-output-empty card">
        <div class="batch-empty-icon">⚡</div>
        <h4>Chưa tạo listing nào</h4>
        <p style="color:var(--text-muted);">
          Cấu hình bên trái, dán ${isJobTitle ? 'danh sách chức danh' : 'danh sách tên'}, sau đó nhấn <strong>Tạo Batch</strong>.
        </p>
        <div class="batch-empty-hints">
          <div class="batch-hint">📋 1 mục mỗi dòng</div>
          <div class="batch-hint">📐 Template kiểm soát cấu trúc</div>
          <div class="batch-hint">🔑 Từ khóa giữ nguyên</div>
          <div class="batch-hint">🔄 Mode kiểm soát loại định danh</div>
        </div>
      </div>
    `;
  }

  // ── Render: Output review table ───────────────────────────────────────
  function renderOutputTable(units) {
    const dupCount = units.filter(u => u._isDuplicate).length;
    const aiCount  = units.filter(u => u.aiGenerated).length;

    return `
      <div class="batch-output-header">
        <div class="batch-output-stats">
          <div class="batch-stat">
            <span class="batch-stat-value">${units.length}</span>
            <span class="batch-stat-label">Total Units</span>
          </div>
          <div class="batch-stat">
            <span class="batch-stat-value ${dupCount > 0 ? 'text-warning' : 'text-success'}">${dupCount}</span>
            <span class="batch-stat-label">Duplicates</span>
          </div>
          <div class="batch-stat">
            <span class="batch-stat-value ${aiCount > 0 ? 'text-accent' : ''}">${aiCount}</span>
            <span class="batch-stat-label">AI Rewritten</span>
          </div>
          <div class="batch-stat">
            <span class="batch-stat-value">${units[0]?.template_family_label || '—'}</span>
            <span class="batch-stat-label">Template</span>
          </div>
        </div>
        <div style="display:flex; gap:var(--space-2);">
          <button class="btn btn-secondary btn-sm" id="btn-batch-export-csv">⬇️ CSV</button>
          <button class="btn btn-secondary btn-sm" id="btn-batch-export-xlsx">⬇️ XLSX</button>
          <button class="btn btn-secondary btn-sm" id="btn-batch-export-json">⬇️ JSON</button>
        </div>
      </div>

      <div class="listing-units-table">
        ${units.map((unit, idx) => renderUnitRow(unit, idx)).join('')}
      </div>
    `;
  }

  // ── Render: Single listing unit row ──────────────────────────────────
  function renderUnitRow(unit, idx) {
    const titlePreview = unit.titles?.[0] || '—';
    const bulletPreview = unit.bullets?.[0] || '';
    const isDup = unit._isDuplicate;
    const isAI = unit.aiGenerated;

    return `
      <div class="listing-unit-row ${isDup ? 'duplicate' : ''}" data-unit-idx="${idx}">
        <div class="unit-row-header">
          <div class="unit-entity-name">
            <span class="unit-idx">#${idx + 1}</span>
            <span class="unit-entity-value">${escHtml(unit.entity_value)}</span>
            ${isAI ? '<span class="badge badge-ai">🤖 AI</span>' : '<span class="badge badge-template">📐</span>'}
            ${isDup ? '<span class="dedup-badge">⚠️ Duplicate</span>' : ''}
          </div>
          <div class="unit-meta">
            <span class="unit-family-badge">${escHtml(unit.template_family_label || unit.template_family)}</span>
            <button class="btn btn-ghost btn-xs unit-expand-btn" data-idx="${idx}">▼ Expand</button>
          </div>
        </div>

        <div class="unit-title-preview">${escHtml(titlePreview)}</div>

        <div class="unit-expanded" id="unit-expanded-${idx}" style="display:none;">
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">📌 All Titles</div>
            ${(unit.titles || []).map((t, i) => `<div class="unit-title-item"><span class="unit-title-num">T${i+1}</span> ${escHtml(t)}</div>`).join('')}
          </div>
          ${unit.quote ? `
          <div class="unit-expanded-section" style="background:rgba(124,92,252,0.06); border-radius:var(--radius-md); padding:var(--space-3); margin-top:var(--space-2);">
            <div class="unit-expanded-label">💬 Design Quote</div>
            <div style="font-size:var(--text-lg); font-weight:600; color:var(--accent-primary); margin:var(--space-2) 0;">"${escHtml(unit.quote)}"</div>
          </div>` : ''}
          ${unit.image_prompt ? `
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">🎨 Image Prompt</div>
            <div class="unit-desc-text" style="font-size:var(--text-xs); color:var(--text-muted); max-height:80px; overflow-y:auto;">${escHtml(unit.image_prompt)}</div>
          </div>` : ''}
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">📝 Bullets</div>
            ${(unit.bullets || []).map(b => `<div class="unit-bullet-item">• ${escHtml(b)}</div>`).join('')}
          </div>
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">📖 Description</div>
            <div class="unit-desc-text">${escHtml(unit.description || '—')}</div>
          </div>
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">🔧 Backend Terms</div>
            <div class="unit-backend-text">${escHtml(unit.backend_terms || '—')}</div>
          </div>
          <div class="unit-expanded-section">
            <div class="unit-expanded-label">🔑 Trace Info</div>
            <div class="unit-trace">
              <span class="trace-item">entity type: <strong>${unit.mode === 'job_title' ? 'Job Title' : 'Name'}</strong></span>
              <span class="trace-item">mode: <strong>${unit.mode}</strong></span>
              <span class="trace-item">product: <strong>${unit.product_type || 'mug'}</strong></span>
              <span class="trace-item">template: <strong>${unit.template_family}</strong></span>
              <span class="trace-item">angle: <strong>${unit.primary_angle}</strong></span>
              <span class="trace-item">pk: <strong>${unit.primary_title_keyword || '—'}</strong></span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ── Get unique customer needs ─────────────────────────────────────────
  function getCustomerNeeds(scoredKeywords) {
    const needs = new Set();
    scoredKeywords.forEach(k => {
      if (k.customer_need) needs.add(k.customer_need);
    });
    return [...needs].sort();
  }

  // ── Bind Events ───────────────────────────────────────────────────────
  function bindEvents() {
    // Template family cards
    document.querySelectorAll('.template-family-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.template-family-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        const state = AppState.getState();
        AppState.setState({
          batchConfig: { ...state.batchConfig, templateFamilyId: card.dataset.family }
        });
      });
    });

    // Customer need
    const needSelect = document.getElementById('batch-customer-need');
    needSelect?.addEventListener('change', () => {
      const state = AppState.getState();
      AppState.setState({ batchConfig: { ...state.batchConfig, customerNeed: needSelect.value } });
    });

    // Entity textarea counter
    const entityInput = document.getElementById('batch-entity-input');
    entityInput?.addEventListener('input', () => {
      const parsed = BatchGenerator.parseEntityList(entityInput.value);
      const counter = document.getElementById('entity-counter');
      if (counter) counter.textContent = `${parsed.length} entities`;
    });

    // Variations slider
    const variationsSlider = document.getElementById('batch-variations');
    variationsSlider?.addEventListener('input', () => {
      const v = parseInt(variationsSlider.value);
      const display = document.getElementById('variations-display');
      if (display) display.textContent = v;
      const state = AppState.getState();
      AppState.setState({ batchConfig: { ...state.batchConfig, numVariations: v } });
    });

    // Generate batch
    document.getElementById('btn-generate-batch')?.addEventListener('click', async () => {
      const entityInput = document.getElementById('batch-entity-input');
      const rawText = entityInput?.value || '';
      const entityList = BatchGenerator.parseEntityList(rawText);

      if (entityList.length === 0) {
        showToast('Please paste at least one entity (job title or name).', 'warning');
        return;
      }

      const state = AppState.getState();
      const useAI = document.getElementById('batch-use-ai')?.checked && state.project.useAI;
      const config = {
        ...state.batchConfig,
        mode:        state.project.dataMode || 'job_title',
        productType: state.selectedProductType || state.project.productType || 'mug',
        useAI,
      };

      // Ensure templateFamilyId
      if (!config.templateFamilyId) {
        const fams = TemplateSystem.getFamiliesFor
          ? TemplateSystem.getFamiliesFor(config.mode, config.productType)
          : TemplateSystem.getFamiliesForMode(config.mode);
        config.templateFamilyId = fams[0]?.id || 'mug_jobtitle_office_humor_v1';
      }

      AppState.setState({
        batchEntities: entityList,
        batchListings: [],
        batchProgress: { done: 0, total: entityList.length * (config.numVariations || 1), running: true, error: null },
        batchConfig: config,
      });

      render(); // Show progress

      // Log start info
      appendLog(`Bắt đầu batch: ${entityList.length} entities, AI=${useAI ? 'ON' : 'OFF'}, model=${GptClient?.getConfig?.()?.model || '?'}`, 'info');
      if (useAI) {
        const reasoning = ['gpt-5', 'o1', 'o3', 'o4-mini'].some(p => (GptClient?.getConfig?.()?.model || '').toLowerCase().includes(p));
        appendLog(`Model type: ${reasoning ? 'Reasoning (max_completion_tokens)' : 'Standard (max_tokens)'}`, 'info');
        appendLog(`§15 Quote templates: GPT sẽ generate quote templates trước khi chạy entities...`, 'info');
      }

      try {
        const units = await BatchGenerator.generateBatch(
          entityList,
          config,
          state.scoredKeywords,
          state.detectedAngles,
          (done, total, entityName, status) => {
            AppState.setState({ batchProgress: { done, total, running: true, error: null } });
            updateProgressInPlace(done, total);
            if (status === 'ai_success') {
              appendLog(`[${done}/${total}] "${entityName}" — AI rewrite ✓`, 'success');
            } else if (status === 'ai_fallback') {
              appendLog(`[${done}/${total}] "${entityName}" — AI failed, dùng template`, 'warn');
            } else if (status === 'template') {
              appendLog(`[${done}/${total}] "${entityName}" — template`, 'info');
            } else {
              appendLog(`[${done}/${total}] "${entityName || ''}" — done`, 'info');
            }
          }
        );

        const aiCount = units.filter(u => u.aiGenerated).length;
        appendLog(`Hoàn thành: ${units.length} units (${aiCount} AI, ${units.length - aiCount} template)`, 'success');

        AppState.setState({
          batchListings: units,
          batchProgress: { done: units.length, total: units.length, running: false, error: null },
        });

        render(); // Show output table
        showToast(`✅ Generated ${units.length} listing units!`, 'success');
      } catch (err) {
        appendLog(`BATCH ERROR: ${err.message}`, 'error');
        AppState.setState({
          batchProgress: { ...AppState.getState().batchProgress, running: false, error: err.message },
        });
        render();
        showToast(`Batch generation failed: ${err.message}`, 'error');
      }
    });

    // Expand/collapse unit rows
    document.querySelectorAll('.unit-expand-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = btn.dataset.idx;
        const expanded = document.getElementById(`unit-expanded-${idx}`);
        if (!expanded) return;
        const isHidden = expanded.style.display === 'none';
        expanded.style.display = isHidden ? 'block' : 'none';
        btn.textContent = isHidden ? '▲ Collapse' : '▼ Expand';
      });
    });

    // Quick export buttons
    document.getElementById('btn-batch-export-csv')?.addEventListener('click', () => doExport('csv'));
    document.getElementById('btn-batch-export-xlsx')?.addEventListener('click', () => doExport('xlsx'));
    document.getElementById('btn-batch-export-json')?.addEventListener('click', () => doExport('json'));

    // Navigation
    document.getElementById('btn-batch-back')?.addEventListener('click', () => App.navigateTo('listing'));
    document.getElementById('btn-batch-export')?.addEventListener('click', () => App.navigateTo('export'));
  }

  // ── In-place progress update (avoid full re-render) ───────────────────
  function updateProgressInPlace(done, total) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const fill = document.querySelector('.batch-progress-fill');
    if (fill) fill.style.width = `${pct}%`;
    const header = document.querySelector('.batch-progress-header span:last-child');
    if (header) header.textContent = `${done} / ${total} units`;
  }

  // ── Export from batch screen ──────────────────────────────────────────
  function doExport(format) {
    const state = AppState.getState();
    if (state.batchListings.length === 0) return;
    Exporter.exportBatch(format, state.batchListings, state.project);
    showToast(`✅ Batch ${format.toUpperCase()} downloaded!`, 'success');
  }

  // ── Utilities ─────────────────────────────────────────────────────────
  function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type} animate-fade-in-up`;
    toast.innerHTML = `
      <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
      <span class="toast-message">${msg}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
  }

  return { render };
})();
