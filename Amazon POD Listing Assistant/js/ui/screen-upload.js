// ========================================
// Screen 1: Data Source
// Spec §18 Step 1+2, §21.1
// ========================================
// Flow:
//   1) User picks ONE sheet (Job Title OR Name) — mode auto-set
//   2) App discovers all tabs/niches in that sheet
//   3) User selects which niches to analyze (all or specific)
//   4) Continue to Setup →

const ScreenUpload = (() => {

  // ── render ───────────────────────────────────────────────────────────
  function render() {
    const state = AppState.getState();
    const sheets = SheetRegistry.getSheets();
    const activeSheet = sheets.find(s => s.id === state.activeSheetId) || null;

    const container = document.getElementById('screen-upload');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Data Source</h2>
          <p class="section-description">
            Connect your Google Sheets POE report. Choose <strong>Job Title</strong> or <strong>Name</strong> data —
            one mode per analysis run (spec §6).
          </p>
        </div>
      </div>

      <!-- Step 1: Choose sheet ──────────────────────────────────────── -->
      <div class="card" style="margin-bottom: var(--space-5);">
        <h4 style="margin-bottom: var(--space-4);">Step 1 — Select Data Sheet</h4>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4);">
          ${sheets.map(sheet => renderSheetCard(sheet, state.activeSheetId)).join('')}
        </div>
      </div>

      <!-- Step 2: Niche selection (only if a sheet is active) ────────── -->
      ${activeSheet ? renderNicheSection(state) : renderNichePrompt()}

      <!-- Navigation ─────────────────────────────────────────────────── -->
      <div class="screen-nav" style="margin-top: var(--space-6);">
        <div></div>
        <button class="btn btn-primary btn-lg" id="btn-continue-setup"
          ${canContinue(state) ? '' : 'disabled'}>
          Continue to Setup →
        </button>
      </div>
    `;

    bindEvents();
  }

  // ── renderSheetCard ──────────────────────────────────────────────────
  function renderSheetCard(sheet, activeSheetId) {
    const isActive = sheet.id === activeSheetId;
    const modeLabel = sheet.type === 'job'
      ? '💼 Job Title Mode'
      : sheet.type === 'name'
        ? '👤 Name Mode'
        : '📊 Other';
    const modeDesc = sheet.type === 'job'
      ? 'profession · workplace · office humor'
      : sheet.type === 'name'
        ? 'personalization · family · recipient gift'
        : 'custom data';

    return `
      <div class="sheet-select-card ${isActive ? 'sheet-select-card--active' : ''}"
           data-select-sheet="${sheet.id}">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:var(--space-2);">
          <div>
            <div style="font-weight:var(--weight-semibold); color:var(--text-primary); margin-bottom:4px;">
              ${sheet.label}
            </div>
            <div class="tag tag-${sheet.type === 'job' ? 'info' : 'primary'}" style="font-size:11px; margin-bottom:var(--space-2);">
              ${modeLabel}
            </div>
            <div style="font-size:var(--text-xs); color:var(--text-tertiary);">${modeDesc}</div>
          </div>
          ${isActive ? '<span style="color:var(--color-success); font-size:18px;">✓</span>' : ''}
        </div>

        <div style="margin-top:var(--space-3); font-size:var(--text-xs); color:var(--text-muted); word-break:break-all;">
          ${sheet.url ? sheet.url.slice(0, 60) + '…' : 'No URL set'}
        </div>

        <div style="margin-top:var(--space-3); display:flex; gap:var(--space-2); align-items:center;">
          ${isActive
            ? `<button class="btn btn-primary btn-sm" id="btn-load-${sheet.id}">🔄 Reload Tabs</button>`
            : `<button class="btn btn-secondary btn-sm" data-select-sheet="${sheet.id}">Select</button>`
          }
          <button class="btn btn-ghost btn-sm btn-xs" data-edit-sheet="${sheet.id}">Edit URL</button>
          <button class="btn btn-ghost btn-sm btn-xs" style="color:var(--color-error);" data-remove-sheet="${sheet.id}">✕</button>
        </div>
      </div>
    `;
  }


  // ── renderNichePrompt ────────────────────────────────────────────────
  function renderNichePrompt() {
    return `
      <div class="card" style="text-align:center; padding: var(--space-8); color:var(--text-muted);">
        <div style="font-size:32px; margin-bottom:var(--space-3);">☝️</div>
        <p>Select a sheet above, then click <strong>Load Tabs</strong> to discover niches.</p>
      </div>
    `;
  }

  // ── renderNicheSection ───────────────────────────────────────────────
  function renderNicheSection(state) {
    const tabs = state.loadedTabs || [];
    const isLoading = state._tabsLoading;
    const activeSheet = SheetRegistry.getSheets().find(s => s.id === state.activeSheetId);
    const mode = activeSheet?.type === 'job' ? 'job_title' : 'name';
    const selectedNiches = state.project.selectedNiches || [];
    const analyzeAll = state.project.analyzeAllNiches !== false;

    return `
      <div class="card" style="margin-bottom: var(--space-5);">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--space-4);">
          <h4>Step 2 — Select Niches to Analyze</h4>
          <button class="btn btn-secondary btn-sm" id="btn-load-tabs">
            ${isLoading ? '⏳ Loading…' : '🔍 Load Tabs'}
          </button>
        </div>

        ${isLoading ? `
          <div style="text-align:center; padding:var(--space-6); color:var(--text-muted);">
            <div class="spinner" style="margin:0 auto var(--space-3);"></div>
            Discovering niches from Google Sheets…
          </div>
        ` : tabs.length === 0 ? `
          <div style="text-align:center; padding:var(--space-6); color:var(--text-muted);">
            Click "Load Tabs" to discover niches in this sheet.
          </div>
        ` : `
          <!-- Analyze all vs specific ────────────────────────────── -->
          <div style="display:flex; gap:var(--space-4); margin-bottom:var(--space-4);">
            <label style="display:flex; align-items:center; gap:var(--space-2); cursor:pointer;">
              <input type="radio" name="niche-scope" value="all"
                ${analyzeAll ? 'checked' : ''}
                id="scope-all">
              <span>Analyze all niches (Niche Ranking mode)</span>
            </label>
            <label style="display:flex; align-items:center; gap:var(--space-2); cursor:pointer;">
              <input type="radio" name="niche-scope" value="specific"
                ${!analyzeAll ? 'checked' : ''}
                id="scope-specific">
              <span>Select specific niches</span>
            </label>
          </div>

          <!-- Tab list ──────────────────────────────────────────── -->
          <div class="niche-tab-list">
            ${tabs.map(tab => {
              const isChecked = analyzeAll || selectedNiches.includes(tab.gid);
              return `
                <label class="niche-tab-item ${isChecked ? 'niche-tab-item--selected' : ''}
                               ${analyzeAll ? 'niche-tab-item--disabled' : ''}">
                  <input type="checkbox"
                    data-tab-gid="${tab.gid}"
                    data-tab-name="${escapeAttr(tab.name)}"
                    ${isChecked ? 'checked' : ''}
                    ${analyzeAll ? 'disabled' : ''}
                    class="niche-tab-checkbox">
                  <span class="niche-tab-name">${escapeHtml(tab.name)}</span>
                  ${tab.rowCount ? `<span class="niche-tab-count">${tab.rowCount} terms</span>` : ''}
                </label>
              `;
            }).join('')}
          </div>

          <div style="margin-top:var(--space-3); font-size:var(--text-xs); color:var(--text-muted);">
            ${tabs.length} niches found · Mode auto-set to
            <strong>${mode === 'job_title' ? '💼 Job Title' : '👤 Name'}</strong>
          </div>
        `}
      </div>
    `;
  }

  // ── canContinue ──────────────────────────────────────────────────────
  function canContinue(state) {
    if (!state.activeSheetId) return false;
    const tabs = state.loadedTabs || [];
    if (tabs.length === 0) return false;
    if (!state.project.analyzeAllNiches) {
      return (state.project.selectedNiches || []).length > 0;
    }
    return true;
  }

  // ── bindEvents ───────────────────────────────────────────────────────
  function bindEvents() {
    const state = AppState.getState();
    const sheets = SheetRegistry.getSheets();

    // Select sheet card or "Select" button
    document.querySelectorAll('[data-select-sheet]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = el.dataset.selectSheet;
        const sheet = sheets.find(s => s.id === id);
        if (!sheet) return;

        // Set active sheet + auto-set mode from sheet type (spec §10.4)
        const mode = sheet.type === 'job' ? 'job_title' : sheet.type === 'name' ? 'name' : 'mixed';
        AppState.setState({ activeSheetId: id, loadedTabs: [], _tabsLoading: false });
        AppState.updateProject({ dataMode: mode, selectedNiches: [], analyzeAllNiches: true });
        render();
      });
    });

    // Reload tabs for active sheet
    const activeBtns = document.querySelectorAll(`[id^="btn-load-"]`);
    activeBtns.forEach(btn => {
      btn.addEventListener('click', () => handleLoadTabs());
    });
    document.getElementById('btn-load-tabs')?.addEventListener('click', () => handleLoadTabs());



    // Edit sheet URL
    document.querySelectorAll('[data-edit-sheet]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.editSheet;
        const sheet = sheets.find(s => s.id === id);
        if (!sheet) return;
        const newUrl = prompt('Enter new Google Sheets URL:', sheet.url);
        if (newUrl !== null) {
          SheetRegistry.updateSheet(id, { url: newUrl.trim() });
          if (id === state.activeSheetId) {
            AppState.setState({ loadedTabs: [] });
          }
          render();
        }
      });
    });

    // Remove sheet
    document.querySelectorAll('[data-remove-sheet]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.removeSheet;
        if (!confirm('Remove this sheet?')) return;
        SheetRegistry.removeSheet(id);
        if (id === state.activeSheetId) {
          AppState.setState({ activeSheetId: null, loadedTabs: [] });
        }
        render();
      });
    });

    // Scope radio: all vs specific
    document.querySelectorAll('input[name="niche-scope"]').forEach(radio => {
      radio.addEventListener('change', () => {
        const analyzeAll = document.getElementById('scope-all')?.checked;
        AppState.updateProject({ analyzeAllNiches: analyzeAll, selectedNiches: [] });
        render();
      });
    });

    // Niche checkbox selection
    document.querySelectorAll('.niche-tab-checkbox').forEach(cb => {
      cb.addEventListener('change', () => {
        const checked = [...document.querySelectorAll('.niche-tab-checkbox:checked')]
          .map(el => el.dataset.tabGid);
        AppState.updateProject({ selectedNiches: checked });
        // Re-render just the checkbox states (lightweight)
        document.querySelectorAll('.niche-tab-item').forEach(item => {
          const checkbox = item.querySelector('.niche-tab-checkbox');
          item.classList.toggle('niche-tab-item--selected', checkbox?.checked || false);
        });
        // Update continue button
        const btn = document.getElementById('btn-continue-setup');
        if (btn) btn.disabled = !canContinue(AppState.getState());
      });
    });

    // Continue to setup
    document.getElementById('btn-continue-setup')?.addEventListener('click', () => {
      App.navigateTo('setup');
    });
  }

  // ── handleLoadTabs ───────────────────────────────────────────────────
  async function handleLoadTabs() {
    const state = AppState.getState();
    if (!state.activeSheetId) return;

    const sheet = SheetRegistry.getSheets().find(s => s.id === state.activeSheetId);
    if (!sheet) return;

    AppState.setState({ _tabsLoading: true });
    render();

    try {
      const { spreadsheetId, tabs } = await SheetRegistry.discoverSheetTabs(sheet);

      // Store spreadsheetId for later fetching
      SheetRegistry.updateSheet(sheet.id, { spreadsheetId });

      AppState.setState({
        loadedTabs: tabs.map(t => ({ ...t, spreadsheetId })),
        _tabsLoading: false,
      });
    } catch (err) {
      AppState.setState({ _tabsLoading: false });
      alert(`Failed to load tabs: ${err.message}\n\nMake sure the sheet is publicly accessible (Anyone with link can view).`);
    }

    render();
  }

  // ── helpers ──────────────────────────────────────────────────────────
  function escapeHtml(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  return { render };
})();
