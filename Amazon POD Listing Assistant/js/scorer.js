// ========================================
// Keyword Scoring Engine
// Spec: §14 (scoring), §15 (role assignment)
// ========================================

const Scorer = (() => {

  // ── Intent role signals (§14.2c) ────────────────────────────────────
  // Maps each intent type to keyword patterns
  const INTENT_PATTERNS = {
    // Primary product query — term directly names the product
    product_query: ['mug', 'coffee mug', 'coffee cup', 'tea mug', 'cup'],
    // Audience query — term specifies who it's for
    audience_query: [
      'for men', 'for women', 'for him', 'for her',
      'for dad', 'for mom', 'for boss', 'for nurse', 'for teacher',
      'for friend', 'for coworker', 'for wife', 'for husband',
      'for sister', 'for brother', 'for grandma', 'for grandpa',
    ],
    // Gift query — term signals purchase intent as gift
    gift_query: [
      'gift', 'gifts', 'present', 'idea', 'ideas',
      'christmas gift', 'birthday gift', 'mothers day', 'fathers day',
      'baby shower', 'graduation', 'retirement', 'wedding',
    ],
    // Role query — job identity (JobTitle mode core)
    role_query: [
      'boss', 'manager', 'nurse', 'teacher', 'doctor', 'engineer',
      'lawyer', 'chef', 'barista', 'firefighter', 'officer', 'police',
      'therapist', 'accountant', 'analyst', 'developer', 'designer',
      'director', 'supervisor', 'coordinator', 'specialist', 'assistant',
      'retired', 'veteran', 'soldier', 'professor', 'pharmacist',
    ],
    // Personalization query — Name mode core
    personalization_query: [
      'personalized', 'custom', 'initial', 'monogram', 'name',
      'custom name', 'with name', 'customized',
    ],
    // Style/humor/occasion query
    style_query: [
      'funny', 'humor', 'humorous', 'sarcastic', 'witty', 'cute',
      'novelty', 'unique', 'appreciation', 'thank you', 'best ever',
      'worlds best', 'proud', 'pride', 'motivational',
      'birthday', 'christmas', 'holiday', 'graduation', 'anniversary',
    ],
  };

  // ── Normalization ────────────────────────────────────────────────────
  function normalize(values) {
    const nums = values.filter(v => v != null && !isNaN(v));
    if (nums.length === 0) return values.map(() => 0);
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const range = max - min || 1;
    return values.map(v => {
      if (v == null || isNaN(v)) return 0;
      return (v - min) / range;
    });
  }

  // ── Trend Score (§14.2b) ────────────────────────────────────────────
  function getTrendRaw(term) {
    const g90  = term.growth_90  || 0;
    const g180 = term.growth_180 || 0;
    // Average of both periods; cap at ±100 to avoid outliers skewing
    return (Math.min(g90, 100) + Math.min(g180, 100)) / 2;
  }

  // ── Intent Score (§14.2c) — mode-aware ─────────────────────────────
  function scoreIntent(termStr, mode) {
    const t = termStr.toLowerCase();
    const matched = [];
    let score = 0;

    for (const [intentType, patterns] of Object.entries(INTENT_PATTERNS)) {
      const hit = patterns.some(p => t.includes(p));
      if (hit) {
        matched.push(intentType);
        // Weight intent types by importance to score
        const weights = {
          product_query:         0.30,
          role_query:            0.25,
          personalization_query: 0.25,
          audience_query:        0.20,
          gift_query:            0.15,
          style_query:           0.10,
        };
        score += weights[intentType] || 0.10;
      }
    }

    // Mode-aware: amplify role/personalization signals
    if (mode === 'job_title' && matched.includes('role_query'))           score += 0.10;
    if (mode === 'name'      && matched.includes('personalization_query')) score += 0.10;

    return { score: Math.min(1.0, score), types: matched };
  }

  // ── Build reason string (§22.1) ─────────────────────────────────────
  function buildReason(term, rel, vol, clk, conv, trend, intentTypes, mode, role) {
    const parts = [];

    // Relevance drivers
    if (rel >= 0.9) parts.push('excellent product fit');
    else if (rel >= 0.7) parts.push('good product fit');
    else if (rel >= 0.5) parts.push('moderate product fit');
    else parts.push('low product fit');

    // Mode fit
    if (mode === 'job_title' && (intentTypes.includes('role_query') || term.includes('office') || term.includes('work'))) {
      parts.push('strong job-title mode fit');
    } else if (mode === 'name' && intentTypes.includes('personalization_query')) {
      parts.push('strong name/personalization mode fit');
    }

    // Volume
    if (vol >= 0.7) parts.push('high search volume');
    else if (vol >= 0.4) parts.push('moderate search volume');

    // Conversion
    if (conv >= 0.7) parts.push('high conversion signal');
    else if (conv >= 0.4) parts.push('moderate conversion');

    // Click share
    if (clk >= 0.7) parts.push('high click share');

    // Trend
    if (trend >= 0.7) parts.push('strong growth trend');
    else if (trend <= 0.2) parts.push('declining trend');

    // Intent types
    if (intentTypes.length > 0) {
      parts.push(`intent: ${intentTypes.slice(0, 2).join(', ')}`);
    }

    // Role assignment reason
    const roleReasonMap = {
      title:       'front-loads key query — title eligible',
      bullet:      'good for audience/occasion expansion in bullets',
      description: 'semantic support for natural description flow',
      backend:     'synonym/alternate phrasing — reserved for backend',
    };
    if (roleReasonMap[role]) parts.push(roleReasonMap[role]);

    return parts.join(' · ');
  }

  // ── Synonym coverage (for backend scoring) ──────────────────────────
  function scoreSynonymValue(term, allTermStrings) {
    const words = term.split(/\s+/);
    const otherText = allTermStrings.filter(t => t !== term).join(' ');
    let uniqueWords = 0;
    for (const w of words) {
      if (w.length >= 3 && !otherText.includes(w)) uniqueWords++;
    }
    return Math.min(1.0, uniqueWords / Math.max(1, words.length));
  }

  // ── Main scoring function ────────────────────────────────────────────
  function scoreKeywords(searchTerms, productType, mode) {
    if (!searchTerms || searchTerms.length === 0) return { scored: [], rejected: [] };

    mode = mode || 'mixed';

    // Step 1: Compute relevance for each term (mode-aware via Relevance module)
    const withRelevance = searchTerms.map(st => ({
      ...st,
      relevance: Relevance.scoreRelevance(
        st.search_term,
        productType || 'mug',
        mode,
        st.niche_name || st.customer_need || ''
      ),
    }));

    // Step 2: Separate rejected vs valid (§15.5 + §6: reject filter)
    const rejected = [];
    const valid = [];

    for (const st of withRelevance) {
      const rejectReason = Relevance.getRejectReason(st.search_term, productType || 'mug');
      if (rejectReason) {
        rejected.push({ ...st, role: 'rejected', reason: rejectReason });
      } else if (Relevance.shouldReject(st.search_term, productType || 'mug', st.relevance)) {
        rejected.push({
          ...st,
          role: 'rejected',
          reason: `Low relevance (${st.relevance}) — not relevant for ${productType} in ${mode} mode`,
        });
      } else {
        valid.push(st);
      }
    }

    if (valid.length === 0) return { scored: [], rejected };

    // Step 3: Normalize metrics across valid set
    const volumes     = normalize(valid.map(v => v.search_volume        || 0));
    const clicks      = normalize(valid.map(v => v.click_share          || 0));
    const conversions = normalize(valid.map(v => v.search_conversion    || 0));
    const trendNorm   = normalize(valid.map(v => getTrendRaw(v)));

    const allTermStrings = valid.map(v => v.search_term.toLowerCase());

    // Step 4: Compute scores
    const scored = valid.map((st, i) => {
      const rel   = st.relevance;
      const vol   = volumes[i];
      const clk   = clicks[i];
      const conv  = conversions[i];
      const trend = trendNorm[i];

      const intentResult = scoreIntent(st.search_term, mode);
      const intent       = intentResult.score;
      const intentTypes  = intentResult.types;
      const synonym      = scoreSynonymValue(st.search_term, allTermStrings);

      // §14.3 Unified Keyword Score
      const keyword_score = rel * 0.40 + vol * 0.20 + clk * 0.15 + conv * 0.20 + trend * 0.05;

      // §15 Role-specific scores
      const title_score   = rel * 0.45 + vol * 0.20 + conv * 0.25 + clk * 0.10;
      const bullet_score  = rel * 0.30 + vol * 0.20 + clk * 0.20 + intent * 0.25 + trend * 0.05;
      const backend_score = rel * 0.35 + synonym * 0.25 + vol * 0.15 + trend * 0.05 + clk * 0.10 + conv * 0.10;
      const general_score = rel * 0.40 + vol * 0.25 + clk * 0.15 + conv * 0.20;

      return {
        ...st,
        // Raw metrics (display as-is per spec §14.1)
        // search_volume, growth_90, growth_180, click_share, search_conversion preserved from row

        // Normalized metrics for UI display (§23)
        normalized_volume:      round2(vol),
        normalized_click_share: round2(clk),
        normalized_conversion:  round2(conv),
        trend_score:            round2(trend),

        // Application-derived scores (§14.2)
        relevance:      round2(rel),
        trend_score:    round2(trend),
        intent_score:   round2(intent),
        intent_types:   intentTypes,      // e.g. ['role_query', 'gift_query']
        synonym_value:  round2(synonym),

        // §14.3
        keyword_score:  round2(keyword_score),

        // Role-specific
        title_score:    round2(title_score),
        bullet_score:   round2(bullet_score),
        backend_score:  round2(backend_score),
        general_score:  round2(general_score),

        role: null,   // assigned below
        reason: '',   // built below after role assignment
      };
    });

    // Step 5: Assign roles (§15)
    assignRoles(scored, mode);

    // Step 6: Build reason string per term (§22.1)
    for (const st of scored) {
      const i = scored.indexOf(st);
      st.reason = buildReason(
        st.search_term,
        st.relevance,
        volumes[i],
        clicks[i],
        conversions[i],
        trendNorm[i],
        st.intent_types,
        mode,
        st.role
      );
    }

    return { scored, rejected };
  }

  // ── Role Assignment (patch-scoring-field-assignment-final §6) ────────
  function assignRoles(scored, mode) {
    const count = scored.length;
    const assigned = new Set();

    // Collect tokens used in title/bullet for backend dedup (§8)
    const usedTokens = new Set();
    function addTokens(term) {
      (term || '').toLowerCase().split(/\s+/).forEach(w => {
        if (w.length >= 3) usedTokens.add(w);
      });
    }

    // §6.1 TITLE: 1 primary + max 2 support phrases
    // Điều kiện: relevance >= 0.70, title_score >= 0.40, word count <= 6
    const titleCandidates = [...scored]
      .filter(s => s.relevance >= 0.70 && s.title_score >= 0.40 && s.search_term.split(' ').length <= 6)
      .sort((a, b) => b.title_score - a.title_score);

    // Max 3 title keywords: 1 primary + 2 support (§6.1 rule)
    const titleMax = Math.min(3, titleCandidates.length);
    for (const tc of titleCandidates.slice(0, titleMax)) {
      const orig = scored.find(s => s.search_term === tc.search_term);
      if (orig) {
        orig.role = 'title';
        assigned.add(tc.search_term);
        addTokens(tc.search_term);
      }
    }

    // §6.2 BULLET: intent-bearing phrases (audience/occasion/gift/role)
    // Điều kiện: relevance >= 0.50, bullet_score >= 0.30
    const bulletCandidates = [...scored]
      .filter(s => !assigned.has(s.search_term))
      .filter(s => s.relevance >= 0.50 && s.bullet_score >= 0.30)
      .sort((a, b) => b.bullet_score - a.bullet_score);

    // Cap theo percentile tham khảo, không máy móc (§7)
    const bulletMax = Math.min(10, Math.max(3, Math.ceil(count * 0.25)));
    for (const bc of bulletCandidates.slice(0, bulletMax)) {
      bc.role = 'bullet';
      assigned.add(bc.search_term);
      addTokens(bc.search_term);
    }

    // §6.3 DESCRIPTION: semantic support, relevance >= 0.40
    const descMax = Math.min(10, Math.ceil(count * 0.25));
    const descCandidates = [...scored]
      .filter(s => !assigned.has(s.search_term))
      .filter(s => s.relevance >= 0.40)
      .sort((a, b) => b.general_score - a.general_score);

    for (const dc of descCandidates.slice(0, descMax)) {
      dc.role = 'description';
      assigned.add(dc.search_term);
    }

    // §6.4 BACKEND: remainder with relevance >= 0.40 + token dedup (§8)
    // Backend is NOT a dump for all leftovers — only terms with novelty value
    for (const s of scored) {
      if (assigned.has(s.search_term)) continue;

      // Must still meet minimum relevance gate
      if (s.relevance < 0.40) {
        s.role = 'excluded';
        continue;
      }

      // §8: Check token overlap — skip if ALL tokens already used in title/bullet
      const words = s.search_term.toLowerCase().split(/\s+/).filter(w => w.length >= 3);
      const novelWords = words.filter(w => !usedTokens.has(w));
      if (words.length > 0 && novelWords.length === 0) {
        s.role = 'excluded';  // pure duplicate tokens — no index value
        continue;
      }

      s.role = 'backend';
    }
  }

  // ── Niche Opportunity Score (§19) ───────────────────────────────────
  function rankNiches(scored) {
    const groups = {};
    for (const kw of scored) {
      const niche = kw.niche_name || kw.customer_need || 'Unknown';
      if (!groups[niche]) groups[niche] = [];
      groups[niche].push(kw);
    }

    const niches = Object.entries(groups).map(([name, terms]) => {
      const avg = key => terms.reduce((s, k) => s + (k[key] || 0), 0) / terms.length;

      const avgRelevance  = avg('relevance');
      const avgVolume     = avg('normalized_volume');
      const avgConversion = avg('normalized_conversion');
      const avgClick      = avg('normalized_click_share');
      const avgTrend      = avg('trend_score');
      const totalVolume   = terms.reduce((s, k) => s + (k.search_volume || 0), 0);

      // §19 formula
      const opportunityScore =
        avgRelevance  * 0.30 +
        avgVolume     * 0.25 +
        avgConversion * 0.20 +
        avgClick      * 0.15 +
        avgTrend      * 0.10;

      return {
        name,
        termCount: terms.length,
        totalVolume,
        avgRelevance:     round2(avgRelevance),
        avgVolume:        round2(avgVolume),
        avgConversion:    round2(avgConversion),
        avgClick:         round2(avgClick),
        avgTrend:         round2(avgTrend),
        opportunityScore: round2(opportunityScore),
        topTerms: terms
          .sort((a, b) => b.keyword_score - a.keyword_score)
          .slice(0, 5)
          .map(t => t.search_term),
      };
    });

    return niches.sort((a, b) => b.opportunityScore - a.opportunityScore);
  }

  function round2(v) { return Math.round(v * 100) / 100; }

  return { scoreKeywords, scoreIntent, rankNiches };
})();
