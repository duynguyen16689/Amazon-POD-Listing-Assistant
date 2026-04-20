// ============================================================
// Style Library — Quote + Image Prompt Generator
// Spec: §11 (style profiles), §12 (selection rules)
// Includes original builtin styles + 12 spec §11 profiles
// ============================================================

const StyleLibrary = (() => {

  // ── Original Builtin Styles (backward compat) ─────────────────
  const LEGACY_STYLES = [
    {
      id: 'retro-sunset',
      styleName: 'Retro Sunset',
      emoji: '🌅',
      visualDirection: 'Retro 70s-80s vintage aesthetic with warm sunset gradient overlay',
      layoutHints: 'Centered bold typography, decorative arched text, vintage badge shapes',
      colorHints: 'Warm oranges, deep reds, golden yellows, dusty rose — sunset palette',
      fontMood: 'Bold condensed serif or slab serif, slightly distressed texture',
      elementsToInclude: 'Sunburst rays, retro borders, vintage badge frame',
      elementsToAvoid: 'Modern sans-serif, neon colors, flat design, gradients in cool tones',
      bestFitNiches: ['funny', 'milestone', 'retirement', 'office humor', 'birthday'],
    },
    {
      id: 'vintage-distressed',
      styleName: 'Vintage Distressed',
      emoji: '🏚️',
      visualDirection: 'Aged, worn typography with distressed texture and weathered look',
      layoutHints: 'Stacked multi-line text, banner ribbons, worn stamp or seal elements',
      colorHints: 'Muted earth tones, sepia, cream, dark navy, forest green',
      fontMood: 'Distressed serif or inline font with worn texture overlay',
      elementsToInclude: 'Grain texture, rough edges, aged paper feel, small star or wreath accents',
      elementsToAvoid: 'Bright colors, clean lines, modern UI style, gradients',
      bestFitNiches: ['appreciation', 'job title pride', 'blue-collar', 'military', 'country'],
    },
    {
      id: 'minimal-clean',
      styleName: 'Minimal Clean',
      emoji: '✨',
      visualDirection: 'Clean modern minimalist design, lots of whitespace, strong typography hierarchy',
      layoutHints: 'Simple centered layout, single focal quote, thin divider lines',
      colorHints: 'Black & white, or monochromatic accent (navy, sage, terracotta)',
      fontMood: 'Elegant thin-weight or medium sans-serif, generous spacing',
      elementsToInclude: 'Thin horizontal lines, simple geometric accents, lowercase styling',
      elementsToAvoid: 'Complex illustrations, busy patterns, too many colors, heavy textures',
      bestFitNiches: ['modern', 'professional', 'name gift', 'wedding', 'anniversary', 'any'],
    },
    {
      id: 'cute-kawaii',
      styleName: 'Cute Kawaii',
      emoji: '🐱',
      visualDirection: 'Adorable, bubbly, playful design with cute character elements',
      layoutHints: 'Rounded fonts, cloud speech bubbles, tiny heart or star accents',
      colorHints: 'Pastel pink, lavender, mint, baby blue, lemon yellow',
      fontMood: 'Rounded bubbly font, bouncy letterforms, hand-drawn feel',
      elementsToInclude: 'Tiny animals, hearts, stars, sparkles, bow accents, chibi elements',
      elementsToAvoid: 'Sharp edges, dark colors, serious tone, complex textures',
      bestFitNiches: ['pets', 'family', 'baby', 'cute animals', 'kawaii', 'girls gift'],
    },
    {
      id: 'bold-office-humor',
      styleName: 'Bold Office Humor',
      emoji: '💼',
      visualDirection: 'Strong impactful typography with humorous visual punch, high contrast',
      layoutHints: 'Large bold title, punchy secondary line, clean white or dark background',
      colorHints: 'Dark navy or black background with white/yellow text, or high-contrast inversion',
      fontMood: 'Extra bold sans-serif, all-caps main text, tight letter-spacing',
      elementsToInclude: 'Bold geometric shapes, office iconography, exclamation, speech bubbles',
      elementsToAvoid: 'Delicate scripts, pastel tones, complex illustrations, vintage textures',
      bestFitNiches: ['boss', 'office humor', 'co-worker gifts', 'job title funny', 'retirement funny'],
    },
    {
      id: 'script-appreciation',
      styleName: 'Script Appreciation',
      emoji: '📜',
      visualDirection: 'Elegant script lettering, warm heartfelt aesthetic, gift-appropriate',
      layoutHints: 'Large flowing script main quote, smaller accent text in print font',
      colorHints: 'Warm white, gold, rose gold, soft blush, sage green',
      fontMood: 'Flowing calligraphy script with subtle watercolor or floral accents',
      elementsToInclude: 'Watercolor florals, delicate greenery, soft blush background wash',
      elementsToAvoid: 'Bold block fonts, dark backgrounds, humorous elements, neon',
      bestFitNiches: ['teacher', 'nurse', 'appreciation gift', 'birthday', 'retirement sentimental', 'name'],
    },
  ];

  // ── Spec §11 Style Profiles ──────────────────────────────────
  const SPEC_STYLES = [
    {
      id: 'typography-quote',
      styleName: 'Typography Quote',
      emoji: '🔤',
      visualDirection: 'clean text-focused design, strong font hierarchy',
      layoutHints: 'centered or stacked text, 2-4 lines',
      colorHints: 'black, white, high contrast colors',
      fontMood: 'modern sans-serif or bold serif',
      elementsToInclude: 'text emphasis, line breaks',
      elementsToAvoid: 'complex illustration, clutter',
      bestFitNiches: ['motivation', 'office humor', 'daily life'],
    },
    {
      id: 'funny-meme',
      styleName: 'Funny Meme',
      emoji: '😂',
      visualDirection: 'simple illustration with humorous text',
      layoutHints: 'top text + image + bottom text',
      colorHints: 'bright colors, high contrast',
      fontMood: 'playful, casual',
      elementsToInclude: 'meme face, cartoon icons',
      elementsToAvoid: 'too much detail, serious tone',
      bestFitNiches: ['office humor', 'introvert', 'relatable life'],
    },
    {
      id: 'minimalist-line-art',
      styleName: 'Minimalist Line Art',
      emoji: '〰️',
      visualDirection: 'clean line drawing with lots of whitespace',
      layoutHints: 'small centered icon or small clean composition',
      colorHints: 'black, white, neutral tones',
      fontMood: 'light sans-serif',
      elementsToInclude: 'line art, simple shapes',
      elementsToAvoid: 'heavy textures, complex gradients',
      bestFitNiches: ['aesthetic', 'coffee lovers', 'lifestyle'],
    },
    {
      id: 'vintage-retro',
      styleName: 'Vintage Retro',
      emoji: '🌅',
      visualDirection: 'faded colors, retro sunset, distressed textures',
      layoutHints: 'badge style or circular composition',
      colorHints: 'mustard yellow, burnt orange, faded red',
      fontMood: 'retro serif or script',
      elementsToInclude: 'grain texture, sunset stripes',
      elementsToAvoid: 'sharp modern edges, neon colors',
      bestFitNiches: ['travel', 'outdoor', 'nostalgia'],
    },
    {
      id: 'niche-hobby-graphic',
      styleName: 'Niche Hobby Graphic',
      emoji: '🎣',
      visualDirection: 'icon + text focused on specific hobby',
      layoutHints: 'icon above text or side-by-side',
      colorHints: 'theme-based depending on hobby',
      fontMood: 'bold and readable',
      elementsToInclude: 'tools, symbols of hobby',
      elementsToAvoid: 'generic imagery, overly abstract visuals',
      bestFitNiches: ['fishing', 'gaming', 'pet lovers'],
    },
    {
      id: 'personalized-name-design',
      styleName: 'Personalized Name Design',
      emoji: '✍️',
      visualDirection: 'name as focal point with supporting text',
      layoutHints: 'large name centered, small quote around',
      colorHints: 'customizable based on audience',
      fontMood: 'script + sans-serif combo',
      elementsToInclude: 'name placeholder, decorative icons',
      elementsToAvoid: 'fixed text only, non-editable layout',
      bestFitNiches: ['family gifts', 'couples', 'birthdays'],
    },
    {
      id: 'aesthetic-chill-art',
      styleName: 'Aesthetic Chill Art',
      emoji: '🌸',
      visualDirection: 'soft, dreamy visuals, lofi or nature inspired',
      layoutHints: 'full composition scene or centered art',
      colorHints: 'pastel tones, soft gradients',
      fontMood: 'light, modern',
      elementsToInclude: 'nature elements, sky, clouds',
      elementsToAvoid: 'harsh contrast, busy layout',
      bestFitNiches: ['lofi', 'japan aesthetic', 'relaxation'],
    },
    {
      id: 'dark-humor-sarcasm',
      styleName: 'Dark Humor Sarcasm',
      emoji: '🖤',
      visualDirection: 'simple text with ironic or deadpan tone',
      layoutHints: 'centered text, minimal decoration',
      colorHints: 'black, white, muted tones',
      fontMood: 'plain sans-serif',
      elementsToInclude: 'subtle icons',
      elementsToAvoid: 'colorful playful style, cute elements',
      bestFitNiches: ['millennials', 'gen z', 'office stress'],
    },
    {
      id: 'pop-culture-parody',
      styleName: 'Pop Culture Parody',
      emoji: '🎭',
      visualDirection: 'inspired by trends but modified creatively',
      layoutHints: 'bold central graphic',
      colorHints: 'depends on trend, often vibrant',
      fontMood: 'varies by reference',
      elementsToInclude: 'parody elements, symbolic visuals',
      elementsToAvoid: 'copyrighted logos, exact copies',
      bestFitNiches: ['trending topics', 'viral memes', 'youth culture'],
    },
    {
      id: 'illustration-cartoon',
      styleName: 'Illustration Cartoon',
      emoji: '🎨',
      visualDirection: 'hand-drawn or digital cartoon style',
      layoutHints: 'centered character illustration',
      colorHints: 'bright and fun colors',
      fontMood: 'rounded, playful',
      elementsToInclude: 'characters, expressive faces',
      elementsToAvoid: 'photo realism, flat boring design',
      bestFitNiches: ['kids', 'pet lovers', 'cute style'],
    },
    {
      id: 'profession-pride',
      styleName: 'Profession Pride',
      emoji: '🏅',
      visualDirection: 'badge or emblem style with profession icons',
      layoutHints: 'badge layout, circular or shield',
      colorHints: 'navy, gold, white',
      fontMood: 'strong serif or slab',
      elementsToInclude: 'tools of profession, badges',
      elementsToAvoid: 'abstract art, unclear meaning',
      bestFitNiches: ['teacher', 'nurse', 'engineer'],
    },
    {
      id: 'motivational-quote',
      styleName: 'Motivational Quote',
      emoji: '💪',
      visualDirection: 'uplifting message with clean layout',
      layoutHints: 'centered quote, emphasis on keywords',
      colorHints: 'black, white, gold accent',
      fontMood: 'modern serif or elegant sans-serif',
      elementsToInclude: 'underline accents, highlight words',
      elementsToAvoid: 'dark tone, messy typography',
      bestFitNiches: ['self development', 'fitness', 'entrepreneur'],
    },
  ];

  // ── Custom styles (user-uploaded or user-defined) ───────────
  let _customStyles = [];

  // ── §12 Niche→Style Mapping ──────────────────────────────────
  const NICHE_STYLE_MAP = {
    'office humor':      ['typography-quote', 'funny-meme', 'dark-humor-sarcasm', 'bold-office-humor'],
    'coffee lovers':     ['minimalist-line-art', 'typography-quote', 'aesthetic-chill-art'],
    'family gifts':      ['personalized-name-design', 'script-appreciation'],
    'profession gifts':  ['profession-pride', 'typography-quote', 'bold-office-humor'],
    'nostalgia':         ['vintage-retro', 'retro-sunset', 'vintage-distressed'],
    'hobby':             ['niche-hobby-graphic'],
    'cute':              ['illustration-cartoon', 'cute-kawaii'],
    'self development':  ['motivational-quote', 'typography-quote'],
    'chill aesthetic':   ['aesthetic-chill-art', 'minimalist-line-art'],
    'funny':             ['funny-meme', 'dark-humor-sarcasm', 'typography-quote'],
    'sarcastic':         ['dark-humor-sarcasm', 'typography-quote', 'bold-office-humor'],
    'appreciation':      ['script-appreciation', 'typography-quote', 'motivational-quote'],
    'retirement':        ['vintage-retro', 'profession-pride', 'script-appreciation'],
    'birthday':          ['personalized-name-design', 'illustration-cartoon', 'typography-quote'],
    'name':              ['personalized-name-design', 'script-appreciation', 'minimal-clean'],
    'job_title':         ['profession-pride', 'bold-office-humor', 'typography-quote'],
    'trending':          ['pop-culture-parody', 'funny-meme'],
    'motivational':      ['motivational-quote', 'typography-quote'],
  };

  // ── Public API ───────────────────────────────────────────────

  function getAllStyles() {
    return [...LEGACY_STYLES, ...SPEC_STYLES, ..._customStyles];
  }

  function getSpecStyles() {
    return [...SPEC_STYLES];
  }

  function getById(id) {
    return getAllStyles().find(s => s.id === id) || null;
  }

  function getByName(styleName) {
    const lower = (styleName || '').toLowerCase();
    return getAllStyles().find(s => s.styleName.toLowerCase() === lower) || null;
  }

  function getStylesForAngle(angle) {
    if (!angle) return getAllStyles();
    const lowerAngle = angle.toLowerCase();
    const all = getAllStyles();
    const scored = all.map(s => {
      const fits = s.bestFitNiches || [];
      const score = fits.some(n => lowerAngle.includes(n) || n.includes(lowerAngle)) ? 10 : 0;
      return { style: s, score };
    });
    return scored.sort((a, b) => b.score - a.score).map(x => x.style);
  }

  function getRandomStyle(angle) {
    const candidates = getStylesForAngle(angle);
    const goodFit = candidates.filter((_, i) => i < 3);
    const pool = goodFit.length > 0 ? goodFit : candidates;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * §12 Auto-select best style profile for given niche/intent/tone.
   * @param {string} niche — e.g. 'office humor', 'coffee lovers'
   * @param {string} mode — 'name' | 'job_title'
   * @param {string} tone — e.g. 'funny', 'warm', 'sarcastic'
   * @param {string} styleFamilyHint — user-specified style_family (§5.3)
   * @returns {Object} style profile
   */
  function autoSelectStyle(niche, mode, tone, styleFamilyHint) {
    // If user specified a style_family, try to match by name first
    if (styleFamilyHint) {
      const byName = getByName(styleFamilyHint);
      if (byName) return byName;
      const byId = getById(styleFamilyHint);
      if (byId) return byId;
    }

    // Build candidate list from niche mapping
    const candidates = [];
    const lowerNiche = (niche || '').toLowerCase();
    const lowerTone = (tone || '').toLowerCase();

    // Check niche map
    for (const [key, styleIds] of Object.entries(NICHE_STYLE_MAP)) {
      if (lowerNiche.includes(key) || lowerTone.includes(key) || key.includes(lowerNiche)) {
        for (const id of styleIds) {
          const style = getById(id);
          if (style && !candidates.find(c => c.id === style.id)) {
            candidates.push(style);
          }
        }
      }
    }

    // Mode fallback
    if (candidates.length === 0) {
      const modeKey = mode === 'name' ? 'name' : 'job_title';
      const modeStyleIds = NICHE_STYLE_MAP[modeKey] || [];
      for (const id of modeStyleIds) {
        const style = getById(id);
        if (style) candidates.push(style);
      }
    }

    // §12.2 Validate: reject style if toneconflicts
    const validated = candidates.filter(s => {
      if (lowerTone === 'funny' && s.id === 'motivational-quote') return false;
      if (lowerTone === 'warm' && s.id === 'dark-humor-sarcasm') return false;
      if (lowerTone === 'sarcastic' && s.id === 'script-appreciation') return false;
      return true;
    });

    // Return top candidate or fallback to Typography Quote
    return validated[0] || getById('typography-quote') || SPEC_STYLES[0];
  }

  function addCustomStyle(styleObj) {
    const required = ['id', 'styleName', 'visualDirection', 'layoutHints', 'colorHints', 'fontMood', 'elementsToInclude', 'elementsToAvoid', 'bestFitNiches'];
    for (const field of required) {
      if (!styleObj[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }
    if (getAllStyles().some(s => s.id === styleObj.id)) {
      throw new Error(`Style id "${styleObj.id}" already exists`);
    }
    _customStyles.push({
      ...styleObj,
      emoji: styleObj.emoji || '🎨',
      isCustom: true,
    });
    return true;
  }

  function removeCustomStyle(id) {
    _customStyles = _customStyles.filter(s => s.id !== id);
  }

  function clearCustomStyles() {
    _customStyles = [];
  }

  function parseAndAddFromJson(jsonString) {
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (e) {
      throw new Error('Invalid JSON: ' + e.message);
    }
    const styles = Array.isArray(parsed) ? parsed : [parsed];
    const added = [];
    for (const s of styles) {
      addCustomStyle(s);
      added.push(s.id);
    }
    return added;
  }

  return {
    getAll: getAllStyles,
    getSpecStyles,
    getById,
    getByName,
    getStylesForAngle,
    getRandomStyle,
    autoSelectStyle,
    addCustomStyle,
    removeCustomStyle,
    clearCustomStyles,
    parseAndAddFromJson,
  };
})();
