// ============================================================
// Quote-Prompt Module — Orchestrator
// Spec: §7 (modules), §8 (workflow), §6 (outputs), §14 (review)
// Wires: InputNormalizer → QuoteEngine → PromptBuilder → Export
// This module ONLY handles quote + image prompt generation.
// It does NOT generate title, bullets, description, or search terms.
// ============================================================

const QuotePromptModule = (() => {

  // ── State: active bundles for review ──────────────────────────
  const _bundles = new Map();

  // ── §7.1 Input Normalizer ────────────────────────────────────

  function normalizeInput(keywordContext, personalization, designControls) {
    // Clean & validate keyword context
    const kc = {
      product_type:       (keywordContext.product_type || 'Ceramic Coffee Mug').trim(),
      main_keyword:       (keywordContext.main_keyword || '').trim().toLowerCase(),
      secondary_keywords: (keywordContext.secondary_keywords || []).map(k => k.trim().toLowerCase()).filter(Boolean),
      customer_need:      (keywordContext.customer_need || '').trim(),
      niche:              (keywordContext.niche || '').trim(),
      target_customer:    (keywordContext.target_customer || '').trim(),
      tone:               (keywordContext.tone || 'funny').trim().toLowerCase(),
      language:           (keywordContext.language || 'en').trim().toLowerCase(),
    };

    // Clean & validate personalization
    const rawMode = (personalization.mode || 'jobtitle').toLowerCase();
    const p = {
      mode:           rawMode === 'name' ? 'name' : 'job_title',
      value:          (personalization.value || '').trim(),
      gender_hint:    (personalization.gender_hint || '').trim().toLowerCase(),
      recipient_type: (personalization.recipient_type || '').trim().toLowerCase(),
      occasion:       (personalization.occasion || '').trim().toLowerCase(),
    };

    // Validate required
    if (!p.value) throw new Error('personalization.value is required (name or job title)');

    // Clean & validate design controls
    const validDesignTypes = ['typography', 'typography_plus_graphic'];
    const validBgs = ['white', 'transparent-look'];
    const validLayouts = ['centered', 'stacked', 'badge', 'retro', 'minimal'];

    const dc = {
      design_type:         validDesignTypes.includes(designControls.design_type) ? designControls.design_type : 'typography',
      background:          validBgs.includes(designControls.background) ? designControls.background : 'white',
      layout_preference:   validLayouts.includes(designControls.layout_preference) ? designControls.layout_preference : 'centered',
      style_family:        (designControls.style_family || '').trim(),
      graphic_subject:     (designControls.graphic_subject || '').trim(),
      max_color_count:     Math.max(1, Math.min(8, designControls.max_color_count || 4)),
      mockup_allowed:      designControls.mockup_allowed === true ? true : false,
      text_render_priority: designControls.text_render_priority !== false,
      product_type:        _normalizeProductType(kc.product_type),
    };

    // Deduplicate secondary keywords
    const kwSet = new Set();
    kwSet.add(kc.main_keyword);
    kc.secondary_keywords = kc.secondary_keywords.filter(k => {
      if (kwSet.has(k)) return false;
      kwSet.add(k);
      return true;
    });

    return { keywordContext: kc, personalization: p, designControls: dc };
  }

  function _normalizeProductType(raw) {
    const lower = (raw || '').toLowerCase();
    if (lower.includes('mug') || lower.includes('cup') || lower.includes('drinkware')) return 'mug';
    if (lower.includes('shirt') || lower.includes('tee') || lower.includes('apparel')) return 'shirt';
    if (lower.includes('poster') || lower.includes('wall art') || lower.includes('print')) return 'poster';
    if (lower.includes('blanket') || lower.includes('throw') || lower.includes('fleece')) return 'blanket';
    return 'mug'; // default Phase 1
  }

  // ── §8 Workflow: Steps 1-7 ────────────────────────────────────

  /**
   * Main generate function.
   * §15.1 Request → §8 Steps 1-7 → §15.2 Response
   *
   * @param {Object} keywordContext — §5.1
   * @param {Object} personalization — §5.2
   * @param {Object} designControls — §5.3
   * @returns {Object} bundle per §15.2 response format
   */
  function generate(keywordContext, personalization, designControls) {
    // Step 1-2: Normalize
    const input = normalizeInput(keywordContext, personalization, designControls);
    const { keywordContext: kc, personalization: p, designControls: dc } = input;

    // Step 3: Select style profile (§12)
    const styleProfile = StyleLibrary.autoSelectStyle(
      kc.niche,
      p.mode,
      kc.tone,
      dc.style_family
    );

    // Step 4-5: Generate + Score quotes (§9, §13.1)
    const quoteResults = QuoteEngine.generateQuotes({
      mode:         p.mode,
      value:        p.value,
      niche:        kc.niche || kc.customer_need,
      tone:         kc.tone,
      angle:        '', // derived from tone
      mainKeyword:  kc.main_keyword,
      customerNeed: kc.customer_need,
      styleProfile: styleProfile,
    });

    // Step 6: Select top quotes
    const topQuotes = quoteResults.topCandidates;
    const selectedQuote = topQuotes.length > 0 ? topQuotes[0].quote : '';

    // Step 7: Generate image prompts (§10)
    let promptResult = { main: '', negative: '', variants: [] };
    let promptScore = { score: 0, breakdown: {}, passed: false };

    if (selectedQuote) {
      promptResult = PromptBuilder.buildForQuote(selectedQuote, styleProfile, dc);
      promptScore = PromptBuilder.scorePrompt(promptResult.main, promptResult.negative, styleProfile);
    }

    // Build bundle (§6.2)
    const bundleId = `QP-MUG-${Date.now().toString().slice(-6)}`;
    const bundle = {
      bundle_id:           bundleId,
      status:              'review_required',
      product_type:        kc.product_type,
      mode:                p.mode,
      input_value:         p.value,
      main_keyword:        kc.main_keyword,
      customer_need:       kc.customer_need,
      style_profile_used:  styleProfile.styleName,

      // Quotes
      quote_candidates:    quoteResults.candidates.map(c => ({
        quote:     c.quote,
        score:     c.score,
        family:    c.family,
        breakdown: c.breakdown,
        flags:     c.flags,
      })),
      quote_rejected:      quoteResults.rejected.map(r => ({
        quote:  r.quote,
        score:  r.score,
        reason: r.flags.map(f => f.msg).join('; '),
      })),
      selected_quote:      selectedQuote,
      selected_quote_score: topQuotes.length > 0 ? topQuotes[0].score : 0,

      // Prompts
      image_prompt:        promptResult.main,
      negative_prompt:     promptResult.negative,
      prompt_variants:     promptResult.variants,
      prompt_score:        promptScore,

      // Review
      review_status:       'pending',
      review_actions:      [],

      // Meta
      _input:              input,
      _styleProfile:       styleProfile,
      generated_at:        new Date().toISOString(),
    };

    // Store for review
    _bundles.set(bundleId, bundle);

    return bundle;
  }

  // ── §7.4 Review Support Layer ─────────────────────────────────

  function getBundle(bundleId) {
    return _bundles.get(bundleId) || null;
  }

  function approveQuote(bundleId, quoteText) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    bundle.selected_quote = quoteText || bundle.selected_quote;
    bundle.review_actions.push({
      action: 'approve_quote',
      quote: bundle.selected_quote,
      timestamp: new Date().toISOString(),
    });

    // Regenerate prompts for approved quote
    const dc = bundle._input.designControls;
    const style = bundle._styleProfile;
    const promptResult = PromptBuilder.buildForQuote(bundle.selected_quote, style, dc);
    bundle.image_prompt = promptResult.main;
    bundle.negative_prompt = promptResult.negative;
    bundle.prompt_variants = promptResult.variants;
    bundle.prompt_score = PromptBuilder.scorePrompt(promptResult.main, promptResult.negative, style);

    return bundle;
  }

  function rejectQuote(bundleId, quoteText, reason) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    bundle.review_actions.push({
      action: 'reject_quote',
      quote: quoteText,
      reason: reason || 'no reason given',
      timestamp: new Date().toISOString(),
    });

    // Remove from candidates, select next best
    bundle.quote_candidates = bundle.quote_candidates.filter(c => c.quote !== quoteText);
    if (bundle.quote_candidates.length > 0) {
      bundle.selected_quote = bundle.quote_candidates[0].quote;
    }

    return bundle;
  }

  function editQuote(bundleId, originalQuote, editedQuote) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    // Re-score the edited quote
    const qa = QuoteEngine.scoreQuote(editedQuote, {
      entity: bundle.input_value,
      niche: bundle.customer_need,
      tone: bundle._input.keywordContext.tone,
      mode: bundle.mode,
      styleProfile: bundle._styleProfile,
    });

    bundle.selected_quote = editedQuote;
    bundle.selected_quote_score = qa.score;

    bundle.review_actions.push({
      action: 'edit_quote',
      original: originalQuote,
      edited: editedQuote,
      newScore: qa.score,
      timestamp: new Date().toISOString(),
    });

    // Regenerate prompts
    return approveQuote(bundleId, editedQuote);
  }

  function approvePrompt(bundleId) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    bundle.review_status = 'approved';
    bundle.status = 'approved';
    bundle.review_actions.push({
      action: 'approve_prompt',
      timestamp: new Date().toISOString(),
    });

    return bundle;
  }

  function rejectPrompt(bundleId, reason) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    bundle.review_actions.push({
      action: 'reject_prompt',
      reason: reason || 'no reason given',
      timestamp: new Date().toISOString(),
    });
    bundle.review_status = 'prompt_rejected';

    return bundle;
  }

  // ── §6 / §16 Export Bundle ────────────────────────────────────

  /**
   * Export bundle as structured output per §6.2.
   * Returns only quote + prompt assets (no listing fields).
   */
  function exportBundle(bundleId) {
    const bundle = _bundles.get(bundleId);
    if (!bundle) throw new Error(`Bundle ${bundleId} not found`);

    const modePath = bundle.mode === 'name' ? 'name' : 'jobtitle';
    const kwSlug = (bundle.main_keyword || 'pod').replace(/\s+/g, '-').toLowerCase().slice(0, 40);

    return {
      folderPath: `CeramicCoffeeMug/${modePath}/${kwSlug}/${bundle.bundle_id}`,
      files: {
        'quote_candidates.txt':     bundle.quote_candidates.map(c => `[${c.score}] ${c.quote}`).join('\n'),
        'quote_final.txt':          bundle.selected_quote,
        'image_prompt.txt':         bundle.image_prompt,
        'negative_prompt.txt':      bundle.negative_prompt,
        'prompt_variants.txt':      bundle.prompt_variants.join('\n\n---\n\n'),
        'quote_prompt_bundle.json': JSON.stringify({
          bundle_id:        bundle.bundle_id,
          product_type:     bundle.product_type,
          mode:             bundle.mode,
          input_value:      bundle.input_value,
          main_keyword:     bundle.main_keyword,
          customer_need:    bundle.customer_need,
          quote_candidates: bundle.quote_candidates.map(c => c.quote),
          quote_final:      bundle.selected_quote,
          image_prompt:     bundle.image_prompt,
          negative_prompt:  bundle.negative_prompt,
          style_family:     bundle.style_profile_used,
          review_status:    bundle.review_status,
        }, null, 2),
      },
    };
  }

  // ── Public API ────────────────────────────────────────────────

  return {
    // Workflow
    generate,
    normalizeInput,
    exportBundle,

    // Review support
    getBundle,
    approveQuote,
    rejectQuote,
    editQuote,
    approvePrompt,
    rejectPrompt,
  };
})();
