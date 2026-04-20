// ========================================
// App — Main Controller & Router
// ========================================

const App = (() => {
  const SCREENS = ['upload', 'setup', 'analysis', 'bundle-gen', 'export'];
  const ALL_SCREENS = [...SCREENS, 'settings', 'login']; // includes non-workflow screens
  const SCREEN_LABELS = {
    upload: 'Data Sources',
    setup: 'Setup',
    analysis: 'Analysis',
    'bundle-gen': 'Bundle Generator',
    export: 'Export',
  };

  const SCREEN_RENDERERS = {
    upload: () => ScreenUpload.render(),
    setup: () => ScreenSetup.render(),
    analysis: () => ScreenAnalysis.render(),
    'bundle-gen': () => ScreenBundleGen.render(),
    export: () => ScreenExport.render(),
    settings: () => ScreenSettings.render(),
    login: () => ScreenLogin.render(),
  };

  function init() {
    const token = localStorage.getItem('pod_auth_token');
    if (token === 'login_ok') {
      AppState.setState({ isAuthenticated: true });
    }

    renderStepper();
    _bindSettingsButton();

    if (AppState.getState().isAuthenticated) {
      navigateTo('upload');
    } else {
      navigateTo('login');
    }
  }

  function navigateTo(screen) {
    // Allow settings/login as special non-workflow screens
    if (!SCREENS.includes(screen) && screen !== 'settings' && screen !== 'login') return;

    const state = AppState.getState();
    
    // Auth Guard
    if (!state.isAuthenticated && screen !== 'login') {
      screen = 'login';
    }

    // Guard: don't skip to analysis without data
    if (screen === 'analysis' && state.scoredKeywords.length === 0 && !state._analysisLoading && !state.activeSheetId) {
      screen = 'upload';
    }

    // Save previous screen for back navigation
    if (screen === 'settings' || screen === 'login') {
      AppState.setState({ _prevScreen: state.currentScreen || 'upload' });
    }

    AppState.setState({ currentScreen: screen });

    // Hide ALL screens (including settings), show target
    ALL_SCREENS.forEach(s => {
      const el = document.getElementById(`screen-${s}`);
      if (el) {
        el.classList.toggle('active', s === screen);
      }
    });

    // Update stepper (hide active indicator when on settings/login)
    const stepperEl = document.getElementById('app-stepper');
    const headerEl = document.querySelector('.app-header');
    
    if (stepperEl) stepperEl.style.display = (screen === 'login') ? 'none' : 'flex';
    if (headerEl) headerEl.style.display = (screen === 'login') ? 'none' : 'flex';

    if (screen !== 'settings' && screen !== 'login') {
      updateStepper(screen);
    } else {
      // Deactivate all stepper steps
      SCREENS.forEach((s) => {
        const step = document.getElementById(`step-${s}`);
        if (step) step.classList.remove('active');
      });
    }

    // Toggle header settings button active state
    const settingsBtn = document.getElementById('btn-open-settings');
    if (settingsBtn) settingsBtn.classList.toggle('active', screen === 'settings');

    // Render screen
    if (SCREEN_RENDERERS[screen]) {
      SCREEN_RENDERERS[screen]();
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderStepper() {
    const stepper = document.getElementById('app-stepper');
    if (!stepper) return;

    let html = '';

    SCREENS.forEach((s, i) => {
      html += `
        <div class="stepper-step" data-step="${s}" id="step-${s}">
          <div class="stepper-number">${i + 1}</div>
          <span class="stepper-label">${SCREEN_LABELS[s]}</span>
        </div>
      `;
      if (i < SCREENS.length - 1) {
        html += `<div class="stepper-connector" id="connector-${i}"></div>`;
      }
    });

    stepper.innerHTML = html;

    // Bind click events
    stepper.querySelectorAll('.stepper-step').forEach(step => {
      step.addEventListener('click', () => {
        const target = step.dataset.step;
        const state = AppState.getState();
        const currentIdx = SCREENS.indexOf(state.currentScreen);
        const targetIdx = SCREENS.indexOf(target);

        // Allow going back or to completed steps
        if (targetIdx <= currentIdx || canNavigateTo(target)) {
          navigateTo(target);
        }
      });
    });
  }

  function updateStepper(currentScreen) {
    const currentIdx = SCREENS.indexOf(currentScreen);

    SCREENS.forEach((s, i) => {
      const step = document.getElementById(`step-${s}`);
      if (!step) return;

      step.classList.remove('active', 'completed', 'disabled');

      if (i < currentIdx) {
        step.classList.add('completed');
      } else if (i === currentIdx) {
        step.classList.add('active');
      }
    });

    // Update connectors
    for (let i = 0; i < SCREENS.length - 1; i++) {
      const connector = document.getElementById(`connector-${i}`);
      if (connector) {
        connector.classList.toggle('completed', i < currentIdx);
      }
    }
  }

  function canNavigateTo(screen) {
    const state = AppState.getState();
    switch (screen) {
      case 'upload': return true;
      case 'setup': return !!state.activeSheetId || state.searchTermData.length > 0;
      case 'analysis': return state.scoredKeywords.length > 0 || state._analysisLoading;
      case 'bundle-gen': return state.scoredKeywords.length > 0;
      case 'export': return state.bundleGenResults.length > 0;
      default: return false;
    }
  }

  function _bindSettingsButton() {
    const btn = document.getElementById('btn-open-settings');
    if (btn) {
      btn.addEventListener('click', () => navigateTo('settings'));
    }
  }

  return { init, navigateTo };
})();

// Boot — load config first, then initialize
document.addEventListener('DOMContentLoaded', async () => {
  try {
    await ConfigService.load();
    console.log('[App] Config loaded, starting app...');
  } catch (err) {
    console.warn('[App] Config load failed, using defaults:', err.message);
  }

  // ── Load Trademark Database (non-blocking, tracks status in AppState) ──
  AppState.setState({ trademarkStatus: 'loading', trademarkCount: 0, trademarkLoadError: null });
  TrademarkChecker.loadAsync()
    .then(count => {
      AppState.setState({ trademarkStatus: 'loaded', trademarkCount: count, trademarkLoadError: null });
      console.log(`[App] ✅ Trademark database: ${count} keywords loaded`);
    })
    .catch(err => {
      AppState.setState({ trademarkStatus: 'error', trademarkCount: 0, trademarkLoadError: err.message });
      console.error('[App] ❌ Trademark database failed:', err.message);
    });

  App.init();
});

