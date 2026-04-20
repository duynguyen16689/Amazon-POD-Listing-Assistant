// ========================================
// State Management
// Spec: §18 workflow, §10.4 mode binding
// ========================================

const AppState = (() => {
  let state = {
    currentScreen: 'upload',
    isAuthenticated: false,


    // ── Project config (spec §21.2) ─────────────────────────────────
    project: {
      productType: 'mug',             // 'mug' | 'shirt' | 'poster' | 'blanket'
      dataMode: 'job_title',          // §10.4: auto-set from sheet type
      selectedNiches: [],             // §18 Step 2: selected tabs/niches
      analyzeAllNiches: true,         // §18 Step 2: all vs specific
      tone: 'balanced',               // §17.2: tone/style preference
      preferredAngles: [],            // §21.2: optional angle hints
      numDrafts: 3,                   // §8.2: 3 title drafts
      maxTitleLength: 200,
      generateBullets: true,
      generateDescription: true,
      useAI: true,
    },


    // ── Product Type (multi-product upgrade) ────────────────────────
    selectedProductType: 'mug',    // 'mug' | 'shirt' | 'poster' | 'blanket'
    productProfileId: 'mug',       // alias

    // ── Data layer ──────────────────────────────────────────────────
    files: [],                        // loaded sheet metadata
    searchTermData: [],               // all parsed rows (spec §5)
    loadedTabs: [],                   // tab list from sheet discovery
    activeSheetId: null,              // which sheet is being analyzed

    // ── Analysis results ────────────────────────────────────────────
    scoredKeywords: [],               // §14 scored terms
    rejectedKeywords: [],             // §15.5 rejected terms
    detectedAngles: {
      primary: null,
      secondary: null,
      allRanked: [],
      signals: {},
      termsByAngle: {},
    },
    nicheRanking: [],                 // §19 niche opportunity ranking
    competitiveCues: null,            // §20.3 top clicked analysis

    // ── Generation results ──────────────────────────────────────────
    generatedListings: [],            // §8.2 output: titles/bullets/desc/backend

    // ── Batch Scale results (scale upgrade §11–§12) ─────────────────
    batchConfig: {
      mode: 'job_title',             // inherit from project.dataMode
      customerNeed: '',              // selected niche/customer need
      templateFamilyId: '',          // selected template family
      numVariations: 1,              // variations per entity
      productType: 'mug',            // product dimension (multi-product §17)
    },
    batchEntities: [],               // parsed entity list (job titles / names)
    batchListings: [],               // array of listing units generated

    // ── Research Output (amazon-research-output spec) ────────────────
    researchItems: [],               // generated research suggestions
    spyQueue: [],                    // items user added for deep research

    // ── Bundle Generator (bulk-pod-bundle-generator spec) ────────────
    bundleConfig: {
      selectedStyleId: null,         // id from StyleLibrary
      randomStyle: false,
      selectedQuote: '',             // selected quote string
      numConceptVariants: 1,         // 1-3 variants per entity
      selectedNiche: '',             // selected niche from analysis
      angle: 'sentimental',         // quote angle
      entityPreview: '',             // preview entity for quote gen
      templateFamilyId: 'general',
    },
    generatedQuotes: [],             // quote options from QuoteEngine
    generatedBundles: [],            // final bundle objects
    bundleProgress: {
      done: 0,
      total: 0,
      running: false,
      error: null,
    },
    customStyleLibrary: [],          // user-uploaded custom styles

    // ── Batch progress ──────────────────────────────────────────────
    batchProgress: {
      done: 0,
      total: 0,
      running: false,
      error: null,
    },

    // ── Bundle Generator (NEW — GPT-powered) ────────────────────────
    bundleGenEntities: [],             // entity list (job titles or names)
    bundleGenResults: [],              // generated bundle objects
    bundleGenProgress: {
      done: 0,
      total: 0,
      running: false,
      error: null,
    },

    // ── UI state ────────────────────────────────────────────────────
    aiGenerating: false,
    aiError: null,
    nicheInsights: null,
    isAnalyzingNiche: false,
  };

  const listeners = new Set();

  function getState() { return state; }

  function setState(partial) {
    state = { ...state, ...partial };
    notify();
  }

  function updateProject(partial) {
    state.project = { ...state.project, ...partial };
    notify();
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function notify() {
    listeners.forEach(fn => fn(state));
  }

  function reset() {
    state.searchTermData = [];
    state.scoredKeywords = [];
    state.rejectedKeywords = [];
    state.detectedAngles = { primary: null, secondary: null, allRanked: [], signals: {}, termsByAngle: {} };
    state.nicheRanking = [];
    state.generatedListings = [];
    state.nicheInsights = null;
    state.isAnalyzingNiche = false;
    state.competitiveCues = null;
    // Batch reset
    state.batchListings = [];
    state.batchEntities = [];
    state.batchProgress = { done: 0, total: 0, running: false, error: null };
    state.batchConfig = { mode: 'job_title', customerNeed: '', templateFamilyId: '', numVariations: 1, productType: 'mug' };
    // Research output reset
    state.researchItems = [];
    state.spyQueue = [];
    // Bundle Generator reset
    state.generatedBundles = [];
    state.generatedQuotes = [];
    state.bundleProgress = { done: 0, total: 0, running: false, error: null };
    state.bundleConfig = {
      selectedStyleId: null,
      randomStyle: false,
      selectedQuote: '',
      numConceptVariants: 1,
      selectedNiche: '',
      angle: 'sentimental',
      entityPreview: '',
      templateFamilyId: 'general',
    };
    state.customStyleLibrary = [];
    // Bundle Gen (NEW) reset
    state.bundleGenEntities = [];
    state.bundleGenResults = [];
    state.bundleGenProgress = { done: 0, total: 0, running: false, error: null };
    // Product reset
    state.selectedProductType = 'mug';
    state.productProfileId = 'mug';
    notify();
  }

  return { getState, setState, updateProject, subscribe, reset };
})();
