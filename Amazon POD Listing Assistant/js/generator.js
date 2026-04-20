// ========================================
// Listing Generator — Rule-Based Fallback
// Spec: §8.2, §15 (role assignment already done)
// ========================================
// This is the FALLBACK when AI is disabled or fails.
// Output must be usable Amazon listing format — NOT keyword dumps.

const Generator = (() => {

  function cap(str) {
    return String(str || '').replace(/\b\w/g, c => c.toUpperCase());
  }

  // ── Main entry ───────────────────────────────────────────────────────
  function generateListings(scoredKeywords, project, angles) {
    const mode       = project.dataMode || 'job_title';
    const numDrafts  = project.numDrafts || 3;
    const maxLen     = project.maxTitleLength || 200;

    const titleKws   = scoredKeywords.filter(k => k.role === 'title')
                                     .sort((a, b) => b.title_score - a.title_score);
    const bulletKws  = scoredKeywords.filter(k => k.role === 'bullet')
                                     .sort((a, b) => b.bullet_score - a.bullet_score);
    const descKws    = scoredKeywords.filter(k => k.role === 'description')
                                     .sort((a, b) => b.general_score - a.general_score);
    const backendKws = scoredKeywords.filter(k => k.role === 'backend');

    const primary   = titleKws[0]?.search_term || '';
    const secondary = titleKws[1]?.search_term || '';
    const angle     = angles?.primary?.label || '';

    const titles = [];
    for (let i = 0; i < numDrafts; i++) {
      titles.push(buildTitle(primary, secondary, angle, mode, maxLen, i));
    }

    const bullets = project.generateBullets
      ? buildBullets(titleKws, bulletKws, mode, angle)
      : [];

    const description = project.generateDescription
      ? buildDescription(titleKws, bulletKws, descKws, mode, angle)
      : '';

    const backend = buildBackend(backendKws, titleKws, bulletKws, descKws);

    const explanations = buildExplanations(titleKws, bulletKws, descKws, backendKws, angles);

    return {
      titles,
      bullets,
      description,
      backend,
      explanations,
      keywordsUsed: {
        title:       titleKws.map(k => k.search_term),
        bullet:      bulletKws.map(k => k.search_term),
        description: descKws.map(k => k.search_term),
        backend:     backendKws.map(k => k.search_term),
      },
      aiGenerated: false,
    };
  }

  // ── Title builder ────────────────────────────────────────────────────
  // Amazon best practices: KW front-loaded, no keyword dump, natural phrase
  function buildTitle(primary, secondary, angle, mode, maxLen, variant) {
    if (!primary) return `Coffee Mug - ${angle || 'Unique Design'} Gift`;

    const primaryCap   = cap(primary);
    const secondaryCap = secondary ? cap(secondary) : '';

    // §16.1 Job Title mode: "[profession] Coffee Mug - [angle] Gift for [role]"
    // §16.2 Name mode: "Personalized [recipient] Coffee Mug - [angle] Gift"
    const templates = [
      // T0: Primary keyword leads
      () => {
        const parts = [primaryCap];
        if (secondaryCap && !secondaryCap.includes(primary.split(' ')[0])) {
          parts.push(secondaryCap);
        }
        return parts.join(', ') + ' - Funny Coffee Mug Gift';
      },
      // T1: Angle leads, primary follows
      () => {
        const prefix = angle || (mode === 'job_title' ? 'Funny' : 'Personalized');
        return `${prefix} ${primaryCap} - Coffee Mug${secondaryCap ? ', ' + secondaryCap : ''}`;
      },
      // T2: Gift framing
      () => {
        return `${primaryCap} Coffee Mug - ${angle || 'Unique'} Gift${secondaryCap ? ', ' + secondaryCap : ''}`;
      },
    ];

    let title = templates[variant % templates.length]();
    if (title.length > maxLen) title = title.substring(0, maxLen - 3) + '...';
    return title;
  }

  // ── Bullet builder ───────────────────────────────────────────────────
  // Format: CAPS PHRASE: benefit statement. Each bullet = different keyword cluster.
  function buildBullets(titleKws, bulletKws, mode, angle) {
    const bullets = [];
    const allKws = [...titleKws, ...bulletKws];

    // B1: Who it's for (audience/recipient)
    const audienceKws = bulletKws.filter(k =>
      k.intent_types?.some(t => ['audience_query', 'role_query'].includes(t))
    );
    const audiencePhrase = audienceKws[0]?.search_term || (mode === 'job_title' ? 'professionals' : 'anyone special');
    bullets.push(`PERFECT GIFT FOR ${audiencePhrase.toUpperCase()}: This thoughtful coffee mug is designed for ${audiencePhrase}. Whether for a birthday, holiday, or just because — it's a gift they'll actually use every day.`);

    // B2: Occasion / gift context
    const occasionKws = bulletKws.filter(k => k.intent_types?.includes('gift_query'));
    const occasion = occasionKws[0]?.search_term || 'any occasion';
    bullets.push(`GREAT FOR ${occasion.toUpperCase()}: Makes a memorable gift for birthdays, holidays, appreciation events, and special milestones. Arrives ready to give — no wrapping needed.`);

    // B3: Design angle / style
    const angleLabel = angle || (mode === 'job_title' ? 'Funny & Relatable' : 'Personalized');
    const primaryTerm = titleKws[0]?.search_term || '';
    bullets.push(`${angleLabel.toUpperCase()} DESIGN: ${primaryTerm ? `Features the "${cap(primaryTerm)}" theme — ` : ''}a design that speaks directly to their identity, sense of humor, and personal style. Guaranteed to make them smile.`);

    // B4: Product quality (mug-specific)
    bullets.push(`HIGH-QUALITY CERAMIC MUG: Premium 11oz ceramic construction with vibrant, fade-resistant print. Microwave safe and dishwasher safe. Comfortable C-handle for easy grip.`);

    // B5: Emotional hook / niche identity
    const identityKws = bulletKws.filter(k =>
      k.intent_types?.some(t => ['style_query', 'role_query', 'personalization_query'].includes(t))
    );
    const identityTerm = identityKws[0]?.search_term || titleKws[1]?.search_term || '';
    bullets.push(`SPEAKS TO THEIR IDENTITY: ${identityTerm ? `For people who search for "${identityTerm}" — this mug ` : 'This mug '}captures exactly what makes them unique. A design that resonates, not just a generic gift.`);

    return bullets;
  }

  // ── Description builder ──────────────────────────────────────────────
  function buildDescription(titleKws, bulletKws, descKws, mode, angle) {
    const primary     = titleKws[0]?.search_term || 'coffee mug';
    const secondary   = titleKws[1]?.search_term || '';
    const angleLabel  = angle || (mode === 'job_title' ? 'funny' : 'personalized');
    const giftKws     = [...bulletKws, ...descKws].filter(k => k.intent_types?.includes('gift_query'));
    const topKws      = [...titleKws, ...bulletKws].slice(0, 5).map(k => k.search_term);

    let desc = `Looking for the perfect ${angleLabel} ${primary}? You've found it.\n\n`;

    desc += `This ${angleLabel} coffee mug is designed for people who appreciate `;
    desc += secondary ? `${primary} and ${secondary}` : primary;
    desc += `. Whether you're shopping for `;
    desc += giftKws.length > 0
      ? giftKws.slice(0, 2).map(k => k.search_term).join(' or ')
      : 'a birthday, holiday, or special occasion';
    desc += ` — this mug delivers a thoughtful, meaningful gift they'll reach for every morning.\n\n`;

    if (topKws.length > 0) {
      desc += `Customers searching for ${topKws.slice(0, 3).map(t => `"${t}"`).join(', ')} love this design `;
      desc += `because it speaks directly to their identity and humor.\n\n`;
    }

    desc += `Made from high-quality ceramic with a vibrant, long-lasting print. `;
    desc += `Microwave and dishwasher safe. 11oz standard size fits comfortably in most car cup holders.\n\n`;
    desc += `Order yours today — or grab a few for the whole team. Ships fast. Makes an impression.`;

    return desc;
  }

  // ── Backend builder ──────────────────────────────────────────────────
  // Spec §15.4: synonyms, alt phrasing — no repeats from title/bullet/desc
  function buildBackend(backendKws, titleKws, bulletKws, descKws) {
    const usedWords = new Set();

    // Build set of individual words already used in visible content
    for (const kw of [...titleKws, ...bulletKws, ...descKws]) {
      kw.search_term.toLowerCase().split(/\s+/).forEach(w => usedWords.add(w));
    }

    // Backend: prefer unique words not already used
    const backendTerms = backendKws
      .sort((a, b) => b.backend_score - a.backend_score)
      .map(k => k.search_term.toLowerCase())
      .filter(term => {
        // Include if at least one word is unique
        return term.split(/\s+/).some(w => w.length > 2 && !usedWords.has(w));
      });

    // Build string staying under 249 bytes
    let result = '';
    for (const term of backendTerms) {
      const candidate = result ? `${result} ${term}` : term;
      if (new TextEncoder().encode(candidate).length <= 249) {
        result = candidate;
        // Mark words as used
        term.split(/\s+/).forEach(w => usedWords.add(w));
      }
    }

    return result;
  }

  // ── Explanations ─────────────────────────────────────────────────────
  function buildExplanations(titleKws, bulletKws, descKws, backendKws, angles) {
    const topTitle = titleKws[0];
    return {
      title: {
        label: '📌 Title Keywords',
        text: titleKws.length > 0
          ? `${titleKws.length} keyword(s) selected for title. Top pick: "${topTitle?.search_term}" — ${topTitle?.reason || 'high product + mode fit'}.`
          : 'No high-scoring title keywords found. Try loading more niche data.',
      },
      bullets: {
        label: '📝 Bullet Keywords',
        text: bulletKws.length > 0
          ? `${bulletKws.length} keywords supporting audience intent, occasion, and identity signals.`
          : 'No bullet keywords found.',
      },
      description: {
        label: '📖 Description Keywords',
        text: `${descKws.length} semantic support keywords for natural description flow.`,
      },
      backend: {
        label: '🔧 Backend Terms',
        text: `${backendKws.length} synonym/alternate phrasing terms reserved for backend (not in visible listing).`,
      },
      angle: {
        label: '🎯 Detected Angle',
        text: angles?.primary
          ? `Primary: ${angles.primary.label}${angles.secondary ? ` · Secondary: ${angles.secondary.label}` : ''}. Determined by keyword pattern frequency across all niches.`
          : 'No dominant angle detected. Consider selecting a preferred angle in Setup.',
      },
    };
  }

  return { generateListings };
})();
