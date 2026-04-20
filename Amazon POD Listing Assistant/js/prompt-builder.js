// ============================================================
// Prompt Builder — Quote + Image Prompt Generator
// Spec: §10 (prompt rules), §13.2 (prompt scoring)
// Generates structured image prompts for POD designs
// ============================================================

const PromptBuilder = (() => {

  // ── Product context map ──────────────────────────────────────
  const PRODUCT_CONTEXT = {
    mug: {
      surface: 'Ceramic Coffee Mug',
      printNotes: 'wrap-around mug design, high contrast for ceramic printing',
      ratio: '1:1',
    },
    shirt: {
      surface: 'T-Shirt',
      printNotes: 'chest print design, suitable for DTG printing on fabric',
      ratio: '1:1',
    },
    poster: {
      surface: 'Poster',
      printNotes: 'print-ready poster design, high DPI for large format printing',
      ratio: '2:3',
    },
    blanket: {
      surface: 'Throw Blanket',
      printNotes: 'blanket print design, repeating or centered motif, suitable for fabric printing',
      ratio: '3:4',
    },
  };

  // ── §10.4 Main Prompt Template ────────────────────────────────

  /**
   * Build the main image prompt per spec §10.4.
   * @param {string} quote - the exact quote text
   * @param {Object} style - style profile from StyleLibrary
   * @param {Object} designControls - §5.3 design control input
   * @returns {string} structured prompt
   */
  function buildMainPrompt(quote, style, designControls = {}) {
    if (!quote) throw new Error('Quote is required');
    if (!style) throw new Error('Style profile is required');

    const {
      design_type = 'typography',
      background = 'white',
      layout_preference = 'centered',
      graphic_subject = '',
      max_color_count = 4,
    } = designControls;

    const productType = designControls.product_type || 'mug';
    const ctx = PRODUCT_CONTEXT[productType] || PRODUCT_CONTEXT.mug;

    const visualDirection = style.visualDirection || '';
    const fontMood = style.fontMood || '';
    const colorHints = style.colorHints || '';
    const elementsInclude = style.elementsToInclude || '';
    const elementsAvoid = style.elementsToAvoid || '';

    const bgInstruction = background === 'transparent-look'
      ? 'transparent-look background'
      : 'clean white background';

    // §10.6 Design type logic
    const designTypeNote = design_type === 'typography_plus_graphic'
      ? `Add ${graphic_subject || 'a small supporting icon'} only if it supports the quote and does not overpower the text.`
      : 'This is a pure typography design — no illustrations or graphic elements unless part of the text styling.';

    const parts = [
      `Create a standalone print-ready artwork for a ${ctx.surface} on a ${bgInstruction}, not a mug mockup and not a product photo.`,
      `Use the exact text: "${quote}".`,
      `Create a highly readable ${layout_preference} typography composition in a ${style.styleName} style.`,
    ];

    if (visualDirection) parts.push(`Visual direction: ${visualDirection}.`);
    if (fontMood)        parts.push(`Font mood: ${fontMood}.`);
    if (colorHints)      parts.push(`Color hints: ${colorHints}.`);
    if (elementsInclude) parts.push(`Include: ${elementsInclude}.`);
    if (elementsAvoid)   parts.push(`Avoid: ${elementsAvoid}.`);

    parts.push(`Keep the design clean, balanced, and suitable for POD printing.`);
    parts.push(`Use no more than ${max_color_count} colors.`);
    parts.push(designTypeNote);
    parts.push(`No background scene, no realistic environment, no extra text, and no spelling errors.`);

    return parts.join(' ');
  }

  // ── §10.5 Negative Prompt ─────────────────────────────────────

  /**
   * Build negative prompt per spec §10.5.
   * @param {Object} style - style profile (used for forbidden elements)
   * @returns {string} negative prompt
   */
  function buildNegativePrompt(style = {}) {
    const baseForbidden = [
      'No mockup', 'no mug photo', 'no hands', 'no kitchen scene',
      'no table', 'no countertop', 'no realistic environment',
      'no extra text', 'no misspelled words', 'no blurry text',
      'no watermark', 'no packaging', 'no duplicated letters',
      'no random symbols', 'no cluttered background',
    ];

    // Add style-specific forbidden elements
    const styleAvoid = style.elementsToAvoid || '';
    if (styleAvoid) {
      baseForbidden.push(`no ${styleAvoid.toLowerCase()}`);
    }

    return baseForbidden.join(', ') + '.';
  }

  // ── Prompt Variants ──────────────────────────────────────────

  /**
   * Build prompt variant — concise version.
   */
  function _buildVariantConcise(quote, style, designControls) {
    const productType = designControls.product_type || 'mug';
    const ctx = PRODUCT_CONTEXT[productType] || PRODUCT_CONTEXT.mug;
    const bg = (designControls.background || 'white') === 'transparent-look'
      ? 'transparent background' : 'white background';

    return [
      `POD ${ctx.surface} design.`,
      `Text: "${quote}".`,
      `${style.styleName} style.`,
      `${style.colorHints}.`,
      `${style.fontMood}.`,
      `${bg}.`,
      `No mockup. Print-ready.`,
      `Max ${designControls.max_color_count || 4} colors.`,
    ].join(' ');
  }

  /**
   * Build prompt variant — descriptive/creative version.
   */
  function _buildVariantCreative(quote, style, designControls) {
    const productType = designControls.product_type || 'mug';
    const ctx = PRODUCT_CONTEXT[productType] || PRODUCT_CONTEXT.mug;
    const layout = designControls.layout_preference || 'centered';

    return [
      `A beautifully designed standalone artwork for a ${ctx.surface} featuring the quote "${quote}".`,
      `${style.visualDirection}.`,
      `The typography is ${style.fontMood} with ${(style.layoutHints || layout).toLowerCase()}.`,
      `Color scheme: ${style.colorHints}.`,
      `Decorative elements: ${style.elementsToInclude}.`,
      `Clean, professional POD artwork on a white background.`,
      `No background scene, no text other than the quote.`,
      `Suitable for commercial print-on-demand production.`,
    ].join(' ');
  }

  /**
   * Build prompt variant — badge/emblem style.
   */
  function _buildVariantBadge(quote, style, designControls) {
    const productType = designControls.product_type || 'mug';
    const ctx = PRODUCT_CONTEXT[productType] || PRODUCT_CONTEXT.mug;

    return [
      `Create a badge or emblem-style artwork for a ${ctx.surface}.`,
      `Center the text "${quote}" inside a ${style.layoutHints || 'circular'} composition.`,
      `Use ${style.colorHints} color scheme with ${style.fontMood} typography.`,
      `Style: ${style.visualDirection}.`,
      `Include: ${style.elementsToInclude}.`,
      `White background, standalone artwork, no mockup, no scene.`,
      `Print-ready POD quality.`,
    ].join(' ');
  }

  /**
   * §10.3 Build 1 main prompt + up to 3 variants.
   * @returns {{ main: string, negative: string, variants: string[] }}
   */
  function buildForQuote(quote, style, designControls = {}) {
    if (!quote || !style) return { main: '', negative: '', variants: [] };

    const main = buildMainPrompt(quote, style, designControls);
    const negative = buildNegativePrompt(style);
    const variants = [
      _buildVariantConcise(quote, style, designControls),
      _buildVariantCreative(quote, style, designControls),
      _buildVariantBadge(quote, style, designControls),
    ];

    return { main, negative, variants };
  }

  // ── §13.2 Prompt Scoring ─────────────────────────────────────

  /**
   * Score a prompt for quality (0-100). Pass >= 75.
   */
  function scorePrompt(prompt, negative, style = {}) {
    let total = 0;
    const breakdown = {};
    const lowerP = (prompt || '').toLowerCase();

    // 1. Text clarity likelihood (20)
    let textClarity = 12;
    if (lowerP.includes('exact text') || lowerP.includes('quote')) textClarity += 4;
    if (lowerP.includes('readable') || lowerP.includes('readability')) textClarity += 4;
    breakdown.textClarity = Math.min(20, textClarity);
    total += breakdown.textClarity;

    // 2. Layout suitability (20)
    let layout = 10;
    if (/centered|stacked|badge|composition/i.test(lowerP)) layout += 5;
    if (/typography|font|serif|sans-serif/i.test(lowerP)) layout += 5;
    breakdown.layout = Math.min(20, layout);
    total += breakdown.layout;

    // 3. POD readiness (15)
    let podReady = 5;
    if (lowerP.includes('print-ready') || lowerP.includes('pod')) podReady += 5;
    if (lowerP.includes('no mockup') || lowerP.includes('not a mug mockup')) podReady += 5;
    breakdown.podReadiness = Math.min(15, podReady);
    total += breakdown.podReadiness;

    // 4. Style match (20)
    let styleMatch = 10;
    if (style.styleName && lowerP.includes(style.styleName.toLowerCase())) styleMatch += 5;
    if (style.visualDirection && lowerP.includes('visual direction')) styleMatch += 5;
    breakdown.styleMatch = Math.min(20, styleMatch);
    total += breakdown.styleMatch;

    // 5. Background compliance (10)
    let bgCompliance = 0;
    if (lowerP.includes('white background') || lowerP.includes('transparent')) bgCompliance = 10;
    else if (lowerP.includes('background')) bgCompliance = 5;
    breakdown.bgCompliance = Math.min(10, bgCompliance);
    total += breakdown.bgCompliance;

    // 6. Negative prompt completeness (10)
    let negComplete = 0;
    const lowerN = (negative || '').toLowerCase();
    const requiredNeg = ['mockup', 'hands', 'kitchen', 'table', 'watermark', 'misspelled'];
    const matched = requiredNeg.filter(n => lowerN.includes(n)).length;
    negComplete = Math.round((matched / requiredNeg.length) * 10);
    breakdown.negativeCompleteness = negComplete;
    total += negComplete;

    // 7. Style rule compliance (5)
    let ruleCompliance = 3;
    if (lowerP.includes('avoid') || lowerP.includes('no background scene')) ruleCompliance += 2;
    breakdown.ruleCompliance = Math.min(5, ruleCompliance);
    total += breakdown.ruleCompliance;

    return {
      score: Math.min(100, total),
      breakdown,
      passed: total >= 75,
    };
  }

  // ── Legacy compat: buildImagePrompt / buildVariants ────────────

  function buildImagePrompt(quote, style, productType = 'mug', angle = '', entity = '') {
    return buildMainPrompt(quote, style, { product_type: productType });
  }

  function buildVariants(quote, style, productType = 'mug', entity = '') {
    const result = buildForQuote(quote, style, { product_type: productType });
    return [result.main, ...result.variants];
  }

  function getRecommendedRatio(productType) {
    const ctx = PRODUCT_CONTEXT[productType] || PRODUCT_CONTEXT.mug;
    return ctx.ratio;
  }

  return {
    // New API (spec §10)
    buildMainPrompt,
    buildNegativePrompt,
    buildForQuote,
    scorePrompt,
    // Legacy compat
    buildImagePrompt,
    buildVariants,
    getRecommendedRatio,
  };
})();
