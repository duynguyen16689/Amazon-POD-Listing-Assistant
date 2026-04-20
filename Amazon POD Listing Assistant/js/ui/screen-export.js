// ========================================
// Screen 5: Export
// ========================================

const ScreenExport = (() => {
  function render() {
    const state = AppState.getState();
    const listings = state.generatedListings[0] || {};
    const project = state.project;
    const exportFormat = state.exportFormat || 'csv';
    const hasBatch = state.batchListings.length > 0;
    const exportTab = state.exportTab || (hasBatch ? 'batch' : 'single');

    const container = document.getElementById('screen-export');
    container.innerHTML = `
      <div class="export-layout">
        <div class="section-header">
          <div>
            <h2 class="section-title">Export Results</h2>
            <p class="section-description">Download your listing data in your preferred format.</p>
          </div>
        </div>

        <!-- Tab switcher -->
        ${hasBatch ? `
        <div class="export-tabs" style="display:flex; gap:var(--space-2); margin-bottom:var(--space-5);">
          <button class="tab ${exportTab === 'single' ? 'active' : ''}" id="tab-single">📋 Single Listing</button>
          <button class="tab ${exportTab === 'batch' ? 'active' : ''}" id="tab-batch">
            ⚡ Batch Export <span class="badge badge-count">${state.batchListings.length}</span>
          </button>
        </div>
        ` : ''}

        <!-- Single Listing Tab -->
        <div id="export-single-panel" style="${hasBatch && exportTab !== 'single' ? 'display:none' : ''}">
          <!-- Preview -->
          <div class="export-preview">
            <div class="card">
              <h4 style="margin-bottom: var(--space-4);">📋 Listing Summary</h4>
              <div class="export-preview-section">
                <div class="export-preview-label">Title</div>
                <div class="export-preview-content" style="font-weight: var(--weight-semibold);">${listings.titles?.[0] || '—'}</div>
              </div>
              ${listings.bullets?.length > 0 ? `
              <div class="export-preview-section">
                <div class="export-preview-label">Bullet Points</div>
                <div class="export-preview-content">${listings.bullets.map(b => `• ${b}`).join('\n')}</div>
              </div>
              ` : ''}
              ${listings.description ? `
              <div class="export-preview-section">
                <div class="export-preview-label">Description</div>
                <div class="export-preview-content">${listings.description}</div>
              </div>
              ` : ''}
              <div class="export-preview-section">
                <div class="export-preview-label">Backend Search Terms</div>
                <div class="export-preview-content" style="font-family: var(--font-mono); font-size: var(--text-xs);">${listings.backend || '—'}</div>
              </div>
              <div class="export-preview-section" style="display: flex; gap: var(--space-6);">
                <div>
                  <div class="export-preview-label">Keywords Scored</div>
                  <div style="font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--accent-primary);">${state.scoredKeywords.length}</div>
                </div>
                <div>
                  <div class="export-preview-label">Rejected</div>
                  <div style="font-size: var(--text-2xl); font-weight: var(--weight-bold); color: var(--color-error);">${state.rejectedKeywords.length}</div>
                </div>
                <div>
                  <div class="export-preview-label">Primary Angle</div>
                  <div style="font-size: var(--text-lg); font-weight: var(--weight-bold);">${state.detectedAngles.primary ? `${state.detectedAngles.primary.emoji} ${state.detectedAngles.primary.label}` : '—'}</div>
                </div>
              </div>
            </div>
          </div>

          <h4 style="margin-bottom: var(--space-4);">Choose Export Format</h4>
          <div class="export-options">
            <div class="export-option ${exportFormat === 'csv' ? 'selected' : ''}" data-format="csv" data-tab="single">
              <div class="export-option-icon">📄</div>
              <div class="export-option-label">CSV</div>
              <div class="export-option-desc">Spreadsheet compatible</div>
            </div>
            <div class="export-option ${exportFormat === 'xlsx' ? 'selected' : ''}" data-format="xlsx" data-tab="single">
              <div class="export-option-icon">📊</div>
              <div class="export-option-label">XLSX</div>
              <div class="export-option-desc">Excel with multiple sheets</div>
            </div>
            <div class="export-option ${exportFormat === 'json' ? 'selected' : ''}" data-format="json" data-tab="single">
              <div class="export-option-icon">🔧</div>
              <div class="export-option-label">JSON</div>
              <div class="export-option-desc">Structured data format</div>
            </div>
            <div class="export-option ${exportFormat === 'markdown' ? 'selected' : ''}" data-format="markdown" data-tab="single">
              <div class="export-option-icon">📝</div>
              <div class="export-option-label">Markdown</div>
              <div class="export-option-desc">Readable summary report</div>
            </div>
          </div>
          <div style="text-align: center; padding: var(--space-6) 0;">
            <button class="btn btn-primary btn-lg" id="btn-download" style="min-width: 280px;">
              ⬇️ Download ${exportFormat.toUpperCase()} Export
            </button>
          </div>
        </div>

        <!-- Batch Export Tab -->
        ${hasBatch ? `
        <div id="export-batch-panel" style="${exportTab !== 'batch' ? 'display:none' : ''}">
          <div class="card" style="margin-bottom:var(--space-5);">
            <h4 style="margin-bottom:var(--space-4);">⚡ Batch Listing Units</h4>
            <div style="display:flex; gap:var(--space-6); margin-bottom:var(--space-4);">
              <div>
                <div class="export-preview-label">Total Units</div>
                <div style="font-size:var(--text-2xl); font-weight:var(--weight-bold); color:var(--accent-primary);">${state.batchListings.length}</div>
              </div>
              <div>
                <div class="export-preview-label">Duplicates</div>
                <div style="font-size:var(--text-2xl); font-weight:var(--weight-bold); color:var(--color-warning);">${state.batchListings.filter(u => u._isDuplicate).length}</div>
              </div>
              <div>
                <div class="export-preview-label">AI Rewritten</div>
                <div style="font-size:var(--text-2xl); font-weight:var(--weight-bold); color:var(--accent-secondary);">${state.batchListings.filter(u => u.aiGenerated).length}</div>
              </div>
              <div>
                <div class="export-preview-label">Template Family</div>
                <div style="font-size:var(--text-base); font-weight:var(--weight-semibold);">${state.batchListings[0]?.template_family_label || '—'}</div>
              </div>
            </div>
            <div style="font-size:var(--text-sm); color:var(--text-muted);">
              Format: flat rows per §16.1 — one listing unit per row with 20 columns (IDs, mode, titles, bullets, description, backend)
            </div>
          </div>

          <h4 style="margin-bottom: var(--space-4);">Choose Batch Export Format</h4>
          <div class="export-options">
            <div class="export-option ${exportFormat === 'csv' ? 'selected' : ''}" data-format="csv" data-tab="batch">
              <div class="export-option-icon">📄</div>
              <div class="export-option-label">CSV</div>
              <div class="export-option-desc">Flat listing table</div>
            </div>
            <div class="export-option ${exportFormat === 'xlsx' ? 'selected' : ''}" data-format="xlsx" data-tab="batch">
              <div class="export-option-icon">📊</div>
              <div class="export-option-label">XLSX</div>
              <div class="export-option-desc">Batch + Summary sheets</div>
            </div>
            <div class="export-option ${exportFormat === 'json' ? 'selected' : ''}" data-format="json" data-tab="batch">
              <div class="export-option-icon">🔧</div>
              <div class="export-option-label">JSON</div>
              <div class="export-option-desc">Full listing unit objects</div>
            </div>
            <div class="export-option ${exportFormat === 'markdown' ? 'selected' : ''}" data-format="markdown" data-tab="batch">
              <div class="export-option-icon">📝</div>
              <div class="export-option-label">Markdown</div>
              <div class="export-option-desc">Human-readable summary</div>
            </div>
          </div>
          <div style="text-align: center; padding: var(--space-6) 0;">
            <button class="btn btn-accent btn-lg" id="btn-download-batch" style="min-width: 280px;">
              ⬇️ Download Batch ${exportFormat.toUpperCase()}
            </button>
          </div>
        </div>
        ` : ''}
      </div>

      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-export-back">← Back to Bundle Generator</button>
        <button class="btn btn-ghost" id="btn-start-new">🔄 Start New Project</button>
      </div>
    `;

    bindEvents();
  }

  function bindEvents() {
    // Tab switching
    document.getElementById('tab-single')?.addEventListener('click', () => {
      AppState.setState({ exportTab: 'single' });
      render();
    });
    document.getElementById('tab-batch')?.addEventListener('click', () => {
      AppState.setState({ exportTab: 'batch' });
      render();
    });

    // Format selection — respect which tab it belongs to
    document.querySelectorAll('.export-option').forEach(opt => {
      opt.addEventListener('click', () => {
        const tab = opt.dataset.tab || 'single';
        document.querySelectorAll(`.export-option[data-tab="${tab}"]`).forEach(o => o.classList.remove('selected'));
        opt.classList.add('selected');
        AppState.setState({ exportFormat: opt.dataset.format });
        // Update download button label in place
        const btn = tab === 'batch'
          ? document.getElementById('btn-download-batch')
          : document.getElementById('btn-download');
        if (btn) btn.innerHTML = tab === 'batch'
          ? `⬇️ Download Batch ${opt.dataset.format.toUpperCase()}`
          : `⬇️ Download ${opt.dataset.format.toUpperCase()} Export`;
      });
    });

    // Single listing download
    document.getElementById('btn-download')?.addEventListener('click', () => {
      const state = AppState.getState();
      const listings = state.generatedListings[0] || {};
      Exporter.exportData(state.exportFormat, {
        listings,
        scoredKeywords: state.scoredKeywords,
        rejectedKeywords: state.rejectedKeywords,
        angles: state.detectedAngles,
        project: state.project,
      });
      showToast('Export downloaded successfully!', 'success');
    });

    // Batch download
    document.getElementById('btn-download-batch')?.addEventListener('click', () => {
      const state = AppState.getState();
      if (state.batchListings.length === 0) return;
      Exporter.exportBatch(state.exportFormat, state.batchListings, state.project);
      showToast(`Batch ${state.exportFormat.toUpperCase()} downloaded!`, 'success');
    });

    // Navigation — back goes to bundle-gen screen
    document.getElementById('btn-export-back')?.addEventListener('click', () => App.navigateTo('bundle-gen'));
    document.getElementById('btn-start-new')?.addEventListener('click', () => {
      AppState.reset();
      App.navigateTo('upload');
    });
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
