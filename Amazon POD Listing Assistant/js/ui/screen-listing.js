// ========================================
// Screen 4: Listing Generator
// ========================================

const ScreenListing = (() => {
  function render() {
    const state = AppState.getState();

    // Show loading state if AI is generating
    if (state.aiGenerating) {
      renderLoading();
      return;
    }

    // Show error state if AI failed
    if (state.aiError) {
      renderError(state.aiError);
      return;
    }

    const listings = state.generatedListings[0] || { titles: [], bullets: [], description: '', backend: '', explanations: {} };
    const project = state.project;
    const isAI = listings.aiGenerated || false;

    const container = document.getElementById('screen-listing');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Listing Generator</h2>
          <p class="section-description">Review and edit your generated listing. All fields are editable.</p>
        </div>
        <div style="display: flex; gap: var(--space-2); align-items: center;">
          ${isAI ? '<span class="ai-gen-badge">🤖 AI Generated</span>' : '<span class="template-gen-badge">📐 Template</span>'}
          <button class="btn btn-secondary btn-sm" id="btn-regenerate-all">🔄 Regenerate</button>
          ${project.useAI && GptClient.hasApiKey() ? '<button class="btn btn-accent btn-sm" id="btn-regenerate-ai">🤖 Regenerate with AI</button>' : ''}
        </div>
      </div>

      <div class="listing-layout">
        <div class="listing-main">
          <!-- Title Drafts -->
          <div class="card listing-block">
            <div class="listing-block-header">
              <span class="listing-block-title">📌 Title Drafts</span>
              <div style="display: flex; gap: var(--space-2);">
                ${listings.titles.map((_, i) => `
                  <button class="tab listing-title-tab ${i === 0 ? 'active' : ''}" data-title-tab="${i}">Draft ${i + 1}</button>
                `).join('')}
              </div>
            </div>
            ${listings.titles.map((t, i) => `
              <div class="listing-title-panel" data-title-panel="${i}" style="${i > 0 ? 'display:none' : ''}">
                <textarea class="listing-editable" id="listing-title-${i}" rows="2" style="font-size: var(--text-lg); font-weight: var(--weight-semibold);">${escapeHtml(t)}</textarea>
                <div class="char-counter" id="title-counter-${i}">${t.length} / ${project.maxTitleLength} characters</div>
              </div>
            `).join('')}
            <div style="display: flex; gap: var(--space-2); margin-top: var(--space-3);">
              <button class="copy-btn" data-copy="title">📋 Copy Title</button>
            </div>
          </div>

          <!-- Bullet Points -->
          ${project.generateBullets ? `
          <div class="card listing-block">
            <div class="listing-block-header">
              <span class="listing-block-title">📝 Bullet Points</span>
              <button class="copy-btn" data-copy="bullets">📋 Copy All</button>
            </div>
            ${listings.bullets.map((b, i) => `
              <div style="margin-bottom: var(--space-3);">
                <textarea class="listing-editable" id="listing-bullet-${i}" rows="2">${escapeHtml(b)}</textarea>
              </div>
            `).join('')}
          </div>
          ` : ''}

          <!-- Description -->
          ${project.generateDescription ? `
          <div class="card listing-block">
            <div class="listing-block-header">
              <span class="listing-block-title">📖 Description</span>
              <button class="copy-btn" data-copy="description">📋 Copy</button>
            </div>
            <textarea class="listing-editable" id="listing-description" rows="6">${escapeHtml(listings.description)}</textarea>
          </div>
          ` : ''}

          <!-- Backend Search Terms -->
          <div class="card listing-block">
            <div class="listing-block-header">
              <span class="listing-block-title">🔧 Backend Search Terms</span>
              <button class="copy-btn" data-copy="backend">📋 Copy</button>
            </div>
            <textarea class="listing-editable" id="listing-backend" rows="3">${escapeHtml(listings.backend)}</textarea>
            <div class="char-counter" id="backend-counter">${new TextEncoder().encode(listings.backend).length} / 249 bytes</div>
          </div>
        </div>

        <!-- Sidebar: Explanations -->
        <div class="listing-sidebar">
          <div class="card explanation-panel">
            <h4 style="margin-bottom: var(--space-4);">💡 ${isAI ? 'AI Keyword Strategy' : 'Why These Keywords?'}</h4>
            ${Object.values(listings.explanations || {}).map(exp => `
              <div class="explanation-item">
                <div class="explanation-label">${exp.label}</div>
                <div class="explanation-text">${exp.text}</div>
              </div>
            `).join('')}
          </div>

          <div class="card">
            <h4 style="margin-bottom: var(--space-4);">🏷️ Keywords Used</h4>
            <div style="margin-bottom: var(--space-3);">
              <div class="form-label" style="margin-bottom: var(--space-2);">Title</div>
              <div style="display: flex; flex-wrap: wrap; gap: var(--space-1);">
                ${(listings.keywordsUsed?.title || []).map(t => `<span class="tag tag-primary">${t}</span>`).join('')}
              </div>
            </div>
            <div style="margin-bottom: var(--space-3);">
              <div class="form-label" style="margin-bottom: var(--space-2);">Bullet</div>
              <div style="display: flex; flex-wrap: wrap; gap: var(--space-1);">
                ${(listings.keywordsUsed?.bullet || []).slice(0, 8).map(t => `<span class="tag tag-info">${t}</span>`).join('')}
                ${(listings.keywordsUsed?.bullet || []).length > 8 ? `<span class="tag">+${listings.keywordsUsed.bullet.length - 8} more</span>` : ''}
              </div>
            </div>
            <div>
              <div class="form-label" style="margin-bottom: var(--space-2);">Backend</div>
              <div style="display: flex; flex-wrap: wrap; gap: var(--space-1);">
                ${(listings.keywordsUsed?.backend || []).slice(0, 6).map(t => `<span class="tag tag-warning">${t}</span>`).join('')}
                ${(listings.keywordsUsed?.backend || []).length > 6 ? `<span class="tag">+${listings.keywordsUsed.backend.length - 6} more</span>` : ''}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Batch Scale CTA -->
      <div class="batch-scale-cta card" style="margin-top:var(--space-6); background:linear-gradient(135deg,var(--bg-glass) 0%,rgba(139,92,246,0.1) 100%); border:1px solid rgba(139,92,246,0.3);">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:var(--space-4);">
          <div>
            <div style="font-size:var(--text-lg); font-weight:var(--weight-semibold); margin-bottom:var(--space-1);">
              ⚡ Scale This to a Full Batch
            </div>
            <div style="font-size:var(--text-sm); color:var(--text-muted);">
              Use the template system to generate listings for dozens of job titles or names at once.
            </div>
          </div>
          <button class="btn btn-accent" id="btn-go-batch" style="white-space:nowrap;">
            ⚡ Batch Scale Generator →
          </button>
        </div>
      </div>

      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-listing-back">← Back to Analysis</button>
        <button class="btn btn-primary btn-lg" id="btn-listing-next">Export Results →</button>
      </div>
    `;

    bindEvents();
  }

  function renderLoading() {
    const container = document.getElementById('screen-listing');
    container.innerHTML = `
      <div class="ai-loading-container">
        <div class="ai-loading-card card">
          <div class="ai-loading-icon">
            <div class="ai-loading-spinner"></div>
            <span class="ai-loading-emoji">🤖</span>
          </div>
          <h3 class="ai-loading-title">AI đang phân tích và tạo listing...</h3>
          <p class="ai-loading-desc">GPT-5 mini đang phân tích keyword data từ report của bạn để tạo listing tối ưu nhất. Quá trình này có thể mất 15-30 giây.</p>
          <div class="ai-loading-steps">
            <div class="ai-step active">📊 Phân tích keyword data</div>
            <div class="ai-step">🎯 Xác định keyword strategy</div>
            <div class="ai-step">📝 Tạo listing content</div>
            <div class="ai-step">✅ Hoàn thành</div>
          </div>
        </div>
      </div>
    `;

    // Animate steps infinitely for slow reasoning models
    const steps = container.querySelectorAll('.ai-step');
    let current = 0;
    const stepInterval = setInterval(() => {
      // Clear all active/done states
      steps.forEach(s => { s.classList.remove('active'); s.classList.remove('done'); });
      
      // Set previous to done
      for(let i=0; i<current; i++) {
        steps[i].classList.add('done');
      }
      
      // Set current to active
      steps[current].classList.add('active');
      
      current++;
      if (current >= steps.length) {
        current = 0; // restart loop for reasoning models
      }
    }, 8000); // 8 seconds per step, looping
  }

  function renderError(error) {
    const container = document.getElementById('screen-listing');
    container.innerHTML = `
      <div class="ai-error-container">
        <div class="card ai-error-card">
          <div class="ai-error-icon">⚠️</div>
          <h3 class="ai-error-title">AI Generation Failed</h3>
          <p class="ai-error-message">${escapeHtml(error)}</p>
          <div class="ai-error-actions">
            <button class="btn btn-primary" id="btn-retry-ai">🔄 Retry with AI</button>
            <button class="btn btn-secondary" id="btn-fallback-template">📐 Use Template Instead</button>
            <button class="btn btn-ghost" id="btn-error-back">← Back to Analysis</button>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-retry-ai')?.addEventListener('click', async () => {
      const st = AppState.getState();
      AppState.setState({ aiError: null, aiGenerating: true });
      render();
      try {
        const listings = await AiGenerator.generateListings(st.scoredKeywords, st.project, st.detectedAngles);
        AppState.setState({ generatedListings: [listings], aiGenerating: false, aiError: null });
        render();
      } catch (err) {
        AppState.setState({ aiGenerating: false, aiError: err.message });
        render();
      }
    });

    document.getElementById('btn-fallback-template')?.addEventListener('click', () => {
      const st = AppState.getState();
      const listings = Generator.generateListings(st.scoredKeywords, st.project, st.detectedAngles);
      AppState.setState({ generatedListings: [listings], aiError: null });
      render();
    });

    document.getElementById('btn-error-back')?.addEventListener('click', () => App.navigateTo('analysis'));
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }

  // Sync edited textarea values back to AppState so Export uses the latest edits
  function syncEditsToState() {
    const state = AppState.getState();
    const listings = state.generatedListings[0];
    if (!listings) return;

    // Read titles from textareas
    const editedTitles = listings.titles.map((original, i) => {
      const ta = document.getElementById(`listing-title-${i}`);
      return ta ? ta.value : original;
    });

    // Read bullets
    const editedBullets = listings.bullets.map((original, i) => {
      const ta = document.getElementById(`listing-bullet-${i}`);
      return ta ? ta.value : original;
    });

    // Read description
    const descTa = document.getElementById('listing-description');
    const editedDesc = descTa ? descTa.value : listings.description;

    // Read backend
    const backendTa = document.getElementById('listing-backend');
    const editedBackend = backendTa ? backendTa.value : listings.backend;

    // Update state with edited values
    const updatedListings = {
      ...listings,
      titles: editedTitles,
      bullets: editedBullets,
      description: editedDesc,
      backend: editedBackend,
    };
    AppState.setState({ generatedListings: [updatedListings] });
  }

  function bindEvents() {
    // Title tabs
    document.querySelectorAll('.listing-title-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const idx = tab.dataset.titleTab;
        document.querySelectorAll('.listing-title-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.listing-title-panel').forEach(p => p.style.display = 'none');
        tab.classList.add('active');
        document.querySelector(`[data-title-panel="${idx}"]`).style.display = 'block';
      });
    });

    // Title char counter
    const state = AppState.getState();
    const maxTitleLen = state.project.maxTitleLength;
    document.querySelectorAll('[id^="listing-title-"]').forEach((ta, i) => {
      ta.addEventListener('input', () => {
        const counter = document.getElementById(`title-counter-${i}`);
        const len = ta.value.length;
        counter.textContent = `${len} / ${maxTitleLen} characters`;
        counter.classList.toggle('over-limit', len > maxTitleLen);
      });
    });

    // Backend byte counter
    const backendTa = document.getElementById('listing-backend');
    if (backendTa) {
      backendTa.addEventListener('input', () => {
        const bytes = new TextEncoder().encode(backendTa.value).length;
        const counter = document.getElementById('backend-counter');
        counter.textContent = `${bytes} / 249 bytes`;
        counter.classList.toggle('over-limit', bytes > 249);
      });
    }

    // Copy buttons
    document.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.copy;
        let text = '';
        if (field === 'title') {
          const activePanel = document.querySelector('.listing-title-panel:not([style*="display: none"]), .listing-title-panel:not([style*="display:none"])') || document.querySelector('.listing-title-panel');
          const ta = activePanel?.querySelector('textarea');
          text = ta?.value || '';
        } else if (field === 'bullets') {
          text = [...document.querySelectorAll('[id^="listing-bullet-"]')].map(ta => ta.value).join('\n');
        } else if (field === 'description') {
          text = document.getElementById('listing-description')?.value || '';
        } else if (field === 'backend') {
          text = document.getElementById('listing-backend')?.value || '';
        }

        navigator.clipboard.writeText(text).then(() => {
          btn.classList.add('copied');
          const orig = btn.innerHTML;
          btn.innerHTML = '✅ Copied!';
          setTimeout(() => { btn.classList.remove('copied'); btn.innerHTML = orig; }, 2000);
        });
      });
    });

    // Regenerate (template)
    document.getElementById('btn-regenerate-all')?.addEventListener('click', () => {
      const st = AppState.getState();
      const listings = Generator.generateListings(st.scoredKeywords, st.project, st.detectedAngles);
      AppState.setState({ generatedListings: [listings] });
      render();
    });

    // Regenerate with AI
    document.getElementById('btn-regenerate-ai')?.addEventListener('click', async () => {
      const st = AppState.getState();
      AppState.setState({ aiGenerating: true, aiError: null });
      render();
      try {
        const listings = await AiGenerator.generateListings(st.scoredKeywords, st.project, st.detectedAngles);
        AppState.setState({ generatedListings: [listings], aiGenerating: false });
        render();
      } catch (err) {
        AppState.setState({ aiGenerating: false, aiError: err.message });
        render();
      }
    });

    // Navigation
    document.getElementById('btn-listing-back')?.addEventListener('click', () => App.navigateTo('analysis'));
    document.getElementById('btn-listing-next')?.addEventListener('click', () => {
      syncEditsToState();
      App.navigateTo('export');
    });
    document.getElementById('btn-go-batch')?.addEventListener('click', () => {
      syncEditsToState();
      App.navigateTo('batch');
    });
  }

  return { render };
})();
