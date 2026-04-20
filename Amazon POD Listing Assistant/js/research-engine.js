// ========================================
// Research Engine
// Spec: amazon-research-output-spy-queue
//       final-spec-nang-cap-pod-listing-assistant
// Biến kết quả phân tích thành gợi ý tìm
// mẫu trên Amazon (Amazon Research Output)
// ========================================

const ResearchEngine = (() => {

  // ── Angle keyword modifiers ─────────────────────────────────────────
  const ANGLE_MODIFIERS = {
    funny:           ['funny', 'hilarious', 'sarcastic'],
    sarcastic:       ['sarcastic', 'witty', 'deadpan'],
    cute:            ['cute', 'adorable', 'sweet'],
    appreciation:    ['best', 'thank you', 'appreciation', 'award'],
    profession_pride:['proud', 'professional', 'career', 'occupation'],
    office_humor:    ['office', 'coworker', 'work from home', 'desk'],
    motivational:    ['motivational', 'inspire', 'hustle', 'keep going'],
    gift:            ['gift', 'birthday gift', 'christmas gift', 'presents'],
    minimal:         ['minimal', 'clean', 'simple', 'classic'],
    family:          ['family', 'gift for', 'from daughter', 'from son'],
  };

  // ── Product suffix map ─────────────────────────────────────────────
  const PRODUCT_SUFFIX = {
    mug:     'mug',
    shirt:   'shirt',
    poster:  'poster',
    blanket: 'blanket',
  };

  // ── All product token variants (for dedup check) ───────────────────
  const PRODUCT_TOKENS = {
    mug:     ['mug', 'mugs', 'coffee mug', 'coffee mugs', 'coffee cup', 'coffee cups'],
    shirt:   ['shirt', 'shirts', 't-shirt', 't-shirts', 'tee', 'tees'],
    poster:  ['poster', 'posters', 'print', 'prints', 'wall art'],
    blanket: ['blanket', 'blankets', 'throw blanket', 'fleece blanket'],
  };

  // ── § Fix: normalizeSearchPhrase ────────────────────────────────────
  // Removes trailing/repeated product tokens so "mug mug" → "mug"
  // Spec §10: normalizeSearchPhrase, removeRepeatedProductToken
  function normalizeSearchPhrase(phrase, productType) {
    if (!phrase) return '';
    let p = phrase.trim().toLowerCase().replace(/\s+/g, ' ');

    const suffix = PRODUCT_SUFFIX[productType] || 'mug';
    const tokens = PRODUCT_TOKENS[productType] || [suffix];

    // Remove bigram repetition: "mug mug" → "mug", "shirt shirt" → "shirt"
    for (const tok of tokens) {
      // Escape for regex
      const escaped = tok.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      // Pattern: token followed (possibly with intervening words) by same token at end
      const bigram = new RegExp(`\\b(${escaped})\\s+(${escaped})\\b`, 'gi');
      p = p.replace(bigram, '$1');
    }

    // If phrase ALREADY ends with a product token, don't append suffix again
    // This is handled in buildPhrases — but normalize anyway for safety
    for (const tok of [suffix]) {
      // "retirement mug mug" → "retirement mug"
      const r = new RegExp(`\\s+${tok}\\s+${tok}(\\s|$)`, 'gi');
      p = p.replace(r, ` ${tok} `).trim();
    }

    return p.replace(/\s+/g, ' ').trim();
  }

  // ── §Fix: Check if phrase CONTAINS any product token (anywhere, word-boundary) ──
  // Handles: 'funny coffee mugs for women' → contains 'mug(s)' → don't append suffix
  function phraseEndsWithProductToken(phrase, productType) {
    if (!phrase) return false;
    const p = phrase.trim().toLowerCase();
    const tokens = PRODUCT_TOKENS[productType] || [PRODUCT_SUFFIX[productType] || 'mug'];
    return tokens.some(tok => {
      // Word boundary check with optional trailing 's' (mugs, shirts)
      const escaped = tok.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
      const re = new RegExp(`\\b${escaped}s?\\b`, 'i');
      return re.test(p);
    });
  }

  // ── §Fix: buildRawPhrase with duplicate-token guard ─────────────────
  // Spec §10: before appending suffix, check if seed already contains it
  function buildRawPhrase(parts, productType) {
    const suffix = PRODUCT_SUFFIX[productType] || 'mug';
    const joined = parts.filter(Boolean).join(' ').trim().toLowerCase();

    // If phrase already contains a product token anywhere, don't append suffix
    if (phraseEndsWithProductToken(joined, productType)) {
      return normalizeSearchPhrase(joined, productType);
    }

    return normalizeSearchPhrase(`${joined} ${suffix}`, productType);
  }

  // ── §Fix: dedupeSecondaryPhrases ────────────────────────────────────
  // Spec §10: dedupe phrases that are nearly identical after normalization
  function dedupeSecondaryPhrases(phrases, productType) {
    const seen = new Set();
    const result = [];
    for (const p of phrases) {
      const normalized = normalizeSearchPhrase(p, productType);
      if (!seen.has(normalized) && normalized.length > 0) {
        seen.add(normalized);
        result.push(normalized);
      }
    }
    return result;
  }

  // ── Priority label based on scores ────────────────────────────────
  function getPriorityLabel(kw) {
    const rel   = kw.relevance         || 0;
    const conv  = kw.search_conversion || 0;
    const click = kw.click_share       || 0;
    if (rel >= 0.7 && (conv >= 0.01 || click >= 0.05)) return 'Cao';
    if (rel >= 0.4 && (conv >= 0.005 || click >= 0.02)) return 'Trung bình';
    return 'Thấp';
  }

  // ── Why inspect text ──────────────────────────────────────────────
  function buildWhyInspect(kw) {
    const parts = [];
    if ((kw.relevance || 0) >= 0.7)          parts.push('Độ liên quan cao');
    if ((kw.search_conversion || 0) >= 0.01)  parts.push('tín hiệu chuyển đổi tốt');
    if ((kw.click_share || 0) >= 0.05)        parts.push('thu hút click mạnh');
    if ((kw.trend_score || 0) >= 0.6)         parts.push('đang tăng trưởng nhanh');
    if ((kw.search_volume || 0) >= 50000)     parts.push('lượng tìm kiếm lớn');
    if (parts.length === 0) return 'Tham khảo thêm — cần xác thực thêm ngoài thị trường';
    return parts.map((p, i) => i === 0 ? p.charAt(0).toUpperCase() + p.slice(1) : p).join(', ') + '.';
  }

  // ── Warning check ─────────────────────────────────────────────────
  function hasWarning(kw) {
    return (kw.search_volume || 0) >= 50000 && (kw.relevance || 0) < 0.4;
  }

  // ── Build secondary phrases (with mug-mug fix) ─────────────────────
  function buildPhrases(mode, seedTerm, productType, angles) {
    const seed = seedTerm.trim().toLowerCase();
    const rawPhrases = [];

    if (mode === 'job_title') {
      rawPhrases.push(buildRawPhrase([seed],                       productType));
      rawPhrases.push(buildRawPhrase(['best', seed],               productType));
      rawPhrases.push(buildRawPhrase(['funny', seed],              productType));
      rawPhrases.push(buildRawPhrase([seed, 'coffee'],             productType));
      rawPhrases.push(buildRawPhrase([seed, 'gift'],               productType));
      rawPhrases.push(buildRawPhrase([seed, 'appreciation'],       productType));
      rawPhrases.push(buildRawPhrase([seed, 'office'],             productType));
    } else {
      // name mode
      rawPhrases.push(buildRawPhrase([seed],                       productType));
      rawPhrases.push(buildRawPhrase(['personalized', seed],       productType));
      rawPhrases.push(buildRawPhrase([seed, 'coffee'],             productType));
      rawPhrases.push(buildRawPhrase([seed, 'gift'],               productType));
      rawPhrases.push(buildRawPhrase(['custom', seed],             productType));
      rawPhrases.push(buildRawPhrase(['cute', seed],               productType));
    }

    // Add angle-modified phrases
    for (const angle of (angles || [])) {
      const mods = ANGLE_MODIFIERS[angle] || [];
      for (const mod of mods.slice(0, 1)) {
        rawPhrases.push(buildRawPhrase([mod, seed], productType));
      }
    }

    // Dedupe and clean
    return dedupeSecondaryPhrases(rawPhrases, productType);
  }

  // ── Detect research angle label ────────────────────────────────────
  function detectAngleLabel(kw, preferredAngles) {
    const ANGLE_VI = {
      funny:           'Hài hước / Vui nhộn',
      sarcastic:       'Mỉa nhẹ / Châm biếm',
      cute:            'Dễ thương / Ngọt ngào',
      appreciation:    'Tri ân / Cảm ơn',
      profession_pride:'Tự hào nghề nghiệp',
      office_humor:    'Hài hước công sở',
      motivational:    'Truyền động lực',
      gift:            'Quà tặng',
      minimal:         'Tối giản / Gọn sạch',
      family:          'Gia đình / Mối quan hệ',
    };

    if (preferredAngles && preferredAngles.length > 0) {
      return ANGLE_VI[preferredAngles[0]] || 'Tự động phát hiện';
    }

    // Auto-detect from keyword
    const term = (kw.search_term || '').toLowerCase();
    if (/funny|sarcastic|humor|hilarious/.test(term))     return 'Hài hước / Vui nhộn';
    if (/cute|sweet|adorable/.test(term))                 return 'Dễ thương / Ngọt ngào';
    if (/gift|birthday|christmas|anniversary/.test(term)) return 'Quà tặng';
    if (/best|award|appreciation|thank/.test(term))       return 'Tri ân / Cảm ơn';
    if (/office|work|coworker|desk/.test(term))           return 'Hài hước công sở';
    if (/proud|professional|career/.test(term))           return 'Tự hào nghề nghiệp';
    if (/family|mom|dad|sister|brother/.test(term))       return 'Gia đình / Mối quan hệ';
    return 'Tổng hợp';
  }

  // ── Main: generate research items from scored keywords ──────────────
  function generateResearchItems(scoredKeywords, project) {
    const mode        = project.dataMode    || 'job_title';
    const productType = project.productType || 'mug';
    const angles      = project.preferredAngles || [];

    // Filter: only pass kws with relevance >= 0.3
    const candidates = scoredKeywords
      .filter(kw => (kw.relevance || 0) >= 0.3 && kw.role !== 'backend')
      .sort((a, b) => {
        // Priority order: relevance > conversion > click > volume (spec §9)
        const scoreA = (a.relevance || 0) * 40
          + (a.search_conversion || 0) * 1000 * 30
          + (a.click_share || 0) * 200 * 20
          + (a.search_volume || 0) / 100000 * 10;
        const scoreB = (b.relevance || 0) * 40
          + (b.search_conversion || 0) * 1000 * 30
          + (b.click_share || 0) * 200 * 20
          + (b.search_volume || 0) / 100000 * 10;
        return scoreB - scoreA;
      })
      .slice(0, 12); // max 12 items

    return candidates.map(kw => {
      const seed      = kw.search_term;
      const phrases   = buildPhrases(mode, seed, productType, angles);
      const primary   = phrases[0];
      const secondary = phrases.slice(1, 5);

      return {
        id:               `rq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        seedKeyword:      seed,
        mode,
        productType,
        primaryPhrase:    primary,
        secondaryPhrases: secondary,
        researchAngle:    detectAngleLabel(kw, angles),
        whyInspect:       buildWhyInspect(kw),
        priority:         getPriorityLabel(kw),
        warning:          hasWarning(kw),
        scores: {
          relevance:  kw.relevance,
          conversion: kw.search_conversion,
          click:      kw.click_share,
          volume:     kw.search_volume,
          trend:      kw.trend_score,
        },
      };
    });
  }

  // ── Amazon URL builder ─────────────────────────────────────────────
  function buildAmazonUrl(phrase) {
    return `https://www.amazon.com/s?k=${encodeURIComponent(phrase)}`;
  }

  return {
    generateResearchItems,
    buildAmazonUrl,
    getPriorityLabel,
    normalizeSearchPhrase,   // exposed for tests
    dedupeSecondaryPhrases,  // exposed for tests
  };
})();
