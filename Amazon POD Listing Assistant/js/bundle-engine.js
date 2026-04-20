// ============================================================
// Bundle Engine — Bulk POD Bundle Generator
// Orchestrator: keyword map + quote + prompt + template → bundle
// Includes QA: duplicate detection, keyword stuffing, title length
// ============================================================

const BundleEngine = (() => {

  // ── Utility ──────────────────────────────────────────────────
  function _uuid() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  }

  function _slugify(str) {
    return str.toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 60)
      .replace(/^-+|-+$/g, '');
  }

  function _jaccard(a, b) {
    const wordsA = new Set(a.toLowerCase().split(/\s+/));
    const wordsB = new Set(b.toLowerCase().split(/\s+/));
    if (wordsA.size === 0 || wordsB.size === 0) return 0;
    const intersection = new Set([...wordsA].filter(w => wordsB.has(w)));
    const union = new Set([...wordsA, ...wordsB]);
    return intersection.size / union.size;
  }

  // ── Listing field generators ──────────────────────────────────

  function _buildTitle(entity, primaryKeyword, productType, angle, mode) {
    const productLabels = { mug: 'Mug', shirt: 'T-Shirt', poster: 'Poster', blanket: 'Blanket' };
    const productLabel = productLabels[productType] || 'Mug';

    // Remove entity words from primaryKeyword to avoid duplication
    const entityLower = entity.toLowerCase();
    const kwWords = (primaryKeyword || '').toLowerCase().split(/\s+/);
    const entityWords = entityLower.split(/\s+/);

    // Build a deduplicated keyword snippet (exclude entity words + product word)
    const productWord = productLabel.toLowerCase();
    const filteredKw = kwWords
      .filter(w => !entityWords.includes(w) && w !== productWord && w.length > 2)
      .slice(0, 3)
      .join(' ');

    // Angle-based suffix
    const angleSuffixes = {
      sentimental: 'Gift for',
      funny: 'Funny Gift for',
      pride: 'Pride Gift for',
      milestone: 'Retirement Gift for',
      gift: 'Perfect Gift for',
    };
    const giftSuffix = angleSuffixes[angle] || 'Gift for';

    if (mode === 'name') {
      // Name mode: "Emma [keyword] Mug - Personalized Gift"
      const base = `${entity} ${filteredKw} ${productLabel}`.replace(/\s+/g, ' ').trim();
      return `${base} - Personalized ${giftSuffix} ${entity}`.substring(0, 200);
    } else {
      // Job title mode: "[Entity] [keyword] Mug [suffix]"
      const nicheLabel = filteredKw || '';
      const base = [entity, nicheLabel, productLabel].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
      return base.substring(0, 200);
    }
  }

  function _buildBullets(entity, angle, quote, mode, productType) {
    const isName = mode === 'name';
    const entityRef = isName ? entity : `every ${entity}`;
    const productLabels = { mug: 'mug', shirt: 'shirt', poster: 'poster', blanket: 'blanket' };
    const product = productLabels[productType] || 'mug';

    return [
      `PERFECT GIFT: This ${product} features the quote "${quote.substring(0, 50)}${quote.length > 50 ? '...' : ''}" — ideal for ${entityRef} in your life`,
      `PREMIUM QUALITY: High-quality ${product} with durable print-ready design that stays vibrant wash after wash`,
      `MEANINGFUL MESSAGE: The design captures the ${angle || 'special'} spirit of being a ${entity} — a gift they'll truly treasure`,
      `VERSATILE OCCASION: Perfect for birthdays, holidays, Christmas, retirement parties, appreciation events, and everyday gifting`,
      `UNIQUE & THOUGHTFUL: This isn't just a ${product} — it's a statement that shows how much you appreciate ${entityRef}`,
    ];
  }

  function _buildDescription(entity, quote, niche, style, angle, mode, productType) {
    const isName = mode === 'name';
    const productLabels = { mug: 'mug', shirt: 'shirt', poster: 'poster', blanket: 'blanket' };
    const product = productLabels[productType] || 'mug';
    const entityRef = isName ? entity : `the special ${entity} in your life`;

    return [
      `Looking for the perfect gift for ${entityRef}? This unique ${product} is designed with them in mind.`,
      ``,
      `Featuring the quote "${quote}", crafted in a ${style.styleName} aesthetic — ${style.visualDirection.toLowerCase()}. It's more than just a ${product}; it's a meaningful way to say "I see you, I appreciate you."`,
      ``,
      `Whether it's for a birthday, retirement, appreciation week, or just because, this ${product} will make ${entityRef} smile every time they use it.`,
      ``,
      `Makes a wonderful, thoughtful gift from colleagues, family, or friends. Order yours today and make someone's day!`,
    ].join('\n');
  }

  function _buildSearchTerms(primaryKeyword, entity, niche, productType, angle) {
    const productLabels = { mug: 'mug coffee mug cup', shirt: 'shirt tshirt tee', poster: 'poster wall art print', blanket: 'blanket throw fleece' };
    const productTerms = productLabels[productType] || 'mug';

    // Build terms not in title
    const terms = [
      `${entity.toLowerCase()} gift`,
      `${niche} ${productType} gift`,
      `gift for ${entity.toLowerCase()}`,
      `${entity.toLowerCase()} appreciation gift`,
      `${angle ? angle.toLowerCase() + ' gift' : (niche + ' gift')}`,
      `${productTerms} for ${entity.toLowerCase()}`,
      `${entity.toLowerCase()} birthday gift`,
    ];

    // Dedupe + flatten
    const unique = [...new Set(terms.map(t => t.trim().toLowerCase()))];
    return unique.slice(0, 5).join(', ');
  }

  // ── QA ───────────────────────────────────────────────────────

  function _runBundleQA(bundle) {
    const warnings = [];

    // Title length check
    if (bundle.title.length > 200) {
      warnings.push('Title vượt giới hạn 200 ký tự');
    }

    // Keyword stuffing in title
    const titleWords = bundle.title.toLowerCase().split(/\s+/);
    const freq = {};
    titleWords.forEach(w => { if (w.length > 3) freq[w] = (freq[w] || 0) + 1; });
    const stuffed = Object.entries(freq).filter(([_, c]) => c > 3);
    if (stuffed.length > 0) {
      warnings.push(`Title nhồi keyword: "${stuffed[0][0]}" xuất hiện ${stuffed[0][1]} lần`);
    }

    // Quote length
    if (bundle.quote && bundle.quote.length > 70) {
      warnings.push(`Quote quá dài (${bundle.quote.length} ký tự, max 70)`);
    }

    // Search terms không nên copy title
    if (bundle.searchTerms && bundle.title) {
      const overlap = _jaccard(bundle.searchTerms, bundle.title);
      if (overlap > 0.6) {
        warnings.push('Search terms quá giống title — nên dùng synonym');
      }
    }

    return {
      passed: warnings.length === 0,
      warnings,
    };
  }

  function _detectDuplicates(bundles) {
    const duplicates = [];
    for (let i = 0; i < bundles.length; i++) {
      for (let j = i + 1; j < bundles.length; j++) {
        const sim = _jaccard(bundles[i].title || '', bundles[j].title || '');
        if (sim > 0.85) {
          duplicates.push({ a: i, b: j, similarity: Math.round(sim * 100) });
        }
      }
    }
    return duplicates;
  }

  // ── Bundle generator ──────────────────────────────────────────

  /**
   * Generate 1 bundle for a given entity + config.
   * @param {string} entity — job title or name
   * @param {Object} config — { quote, style, niche, angle, tone, mode, productType, primaryKeyword, templateFamily }
   * @param {Object} kwMap — optional keyword map from POE analysis
   * @returns {Object} bundle
   */
  function generateBundle(entity, config, kwMap = null) {
    const {
      quote = '',
      style = {},
      niche = '',
      angle = '',
      tone = 'balanced',
      mode = 'job_title',
      productType = 'mug',
      templateFamily = 'general',
    } = config;

    // Determine primary keyword from kwMap or fallback
    let primaryKeyword = niche;
    if (kwMap) {
      const topKw = kwMap.find && kwMap.find(k => k.role === 'title');
      if (topKw) primaryKeyword = topKw.search_term;
    }

    // Build all listing fields
    const title = _buildTitle(entity, primaryKeyword, productType, angle, mode);
    const bullets = _buildBullets(entity, angle, quote, mode, productType);
    const description = _buildDescription(entity, quote, niche, style, angle, mode, productType);
    const searchTerms = _buildSearchTerms(primaryKeyword, entity, niche, productType, angle);

    // Build prompt
    let prompt = '';
    try {
      prompt = PromptBuilder.buildImagePrompt(quote, style, productType, angle, entity);
    } catch (e) {
      prompt = `POD design for ${productType}. Quote: "${quote}". ${style.styleName || 'Clean'} style.`;
    }

    // Build slug for folder name
    const styleSlug = _slugify(style.styleName || 'design');
    const nicheSlug = _slugify(niche || 'pod');
    const entitySlug = _slugify(entity || 'item');

    const bundle = {
      id: _uuid(),
      entity,
      mode,
      productType,
      niche,
      angle,
      tone,
      quote,
      style: { id: style.id, styleName: style.styleName, emoji: style.emoji },
      prompt,
      title,
      bullets,
      description,
      searchTerms,
      folderName: `${entitySlug}-${nicheSlug}-${styleSlug}`.slice(0, 80),
      meta: {
        generatedAt: new Date().toISOString(),
        primaryKeyword,
        templateFamily,
        styleId: style.id || '',
        sourceModeLabel: mode === 'name' ? 'Name Mode' : 'Job Title Mode',
      },
      qa: null, // filled after
    };

    // Run QA
    bundle.qa = _runBundleQA(bundle);

    // ── Trademark Check ─────────────────────────────────
    if (typeof TrademarkChecker !== 'undefined' && TrademarkChecker.isLoaded()) {
      const tmCheck = TrademarkChecker.checkBundle({
        title:       bundle.title,
        bullets:     bundle.bullets,
        description: bundle.description,
        quote:       bundle.quote,
        searchTerms: bundle.searchTerms,
      });
      bundle.qa.trademarkViolations = tmCheck.violations;
      bundle.qa.hasTrademarkViolation = tmCheck.hasViolations;
      if (tmCheck.hasViolations) {
        const logMsg = TrademarkChecker.formatViolationLog(tmCheck);
        console.warn(`[BundleEngine] Trademark vi phạm: ${logMsg}`);
        tmCheck.violations.forEach(v => {
          bundle.qa.warnings.push(`Trademark vi phạm trong ${v.field}: [${v.terms.join(', ')}]`);
        });
        bundle.qa.passed = false;
      }
    }
    // ── End Trademark Check ────────────────────────────

    return bundle;
  }

  /**
   * Generate N bundles for a list of entities.
   * @param {string[]} entityList
   * @param {Object} config — shared config (quote, style, niche, etc.)
   * @param {Object} kwMap
   * @param {number} numVariants — 1-3 variations per entity (uses different quote variants)
   * @param {string[]} quoteOptions — list of quotes to cycle through
   * @returns {Object[]} bundles
   */
  function generateBulkBundles(entityList, config, kwMap = null, numVariants = 1, quoteOptions = []) {
    const bundles = [];

    const quotes = quoteOptions.length > 0 ? quoteOptions : [config.quote].filter(Boolean);
    if (quotes.length === 0) {
      throw new Error('Không có quote để tạo bundle. Hãy tạo và chọn quote trước.');
    }

    for (const entity of entityList) {
      for (let v = 0; v < numVariants; v++) {
        const quote = quotes[v % quotes.length];
        const bundleConfig = { ...config, quote };
        const bundle = generateBundle(entity, bundleConfig, kwMap);

        // Disambiguate folder name if variant > 0
        if (numVariants > 1) {
          bundle.folderName = `${bundle.folderName}-v${v + 1}`;
          bundle.meta.variantIndex = v + 1;
        }

        bundles.push(bundle);
      }
    }

    return bundles;
  }

  /**
   * Run QA across all bundles: per-bundle + cross-bundle duplicate detection.
   * @param {Object[]} bundles
   * @returns {{ passed: number, warnings: number, duplicates: Array }}
   */
  function runQA(bundles) {
    const duplicates = _detectDuplicates(bundles);

    // Mark duplicates on bundles
    duplicates.forEach(({ a, b }) => {
      if (bundles[a]) bundles[a].qa = { ...bundles[a].qa, hasDuplicate: true };
      if (bundles[b]) bundles[b].qa = { ...bundles[b].qa, hasDuplicate: true };
    });

    const passed = bundles.filter(b => b.qa && b.qa.passed && !b.qa.hasDuplicate).length;
    const warnings = bundles.filter(b => b.qa && (!b.qa.passed || (b.qa.warnings && b.qa.warnings.length > 0))).length;

    return {
      total: bundles.length,
      passed,
      warnings,
      duplicateGroups: duplicates.length,
      duplicates,
    };
  }

  return {
    generateBundle,
    generateBulkBundles,
    runQA,
  };
})();
