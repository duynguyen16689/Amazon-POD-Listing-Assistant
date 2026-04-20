// ============================================================
// Quote Engine — Quote + Image Prompt Generator
// Spec: §9 (quote rules), §13.1 (scoring)
// Generates 10-30 deterministic quote candidates,
// scores them 0-100, and returns ranked results.
// ============================================================

const QuoteEngine = (() => {

  // ── §9.3 Name Mode Templates ────────────────────────────────
  const NAME_TEMPLATES = {
    funny: [
      '[Name] Needs Coffee Before People',
      'Coffee First, [Name] Later',
      'Fueled by Coffee and [Name] Energy',
      '[Name] Runs on Coffee and Sarcasm',
      "Don't Talk to [Name] Before Coffee",
      '[Name]: Powered by Caffeine',
      "Step Aside, [Name] Hasn't Had Coffee Yet",
      "I'm [Name] and I Need More Coffee",
      '[Name] Mode: Do Not Disturb Until Caffeinated',
      '[Name] + Coffee = Functioning Human',
    ],
    personalized: [
      'This Mug Belongs to [Name]',
      "It's a [Name] Thing",
      "[Name]'s Mug — Hands Off",
      '[Name] — One of a Kind',
      "Officially [Name]'s Favorite Mug",
      "Made for [Name]",
      "[Name]'s Daily Dose",
      "Reserved for [Name]",
    ],
    cute: [
      '[Name] Is Kind of a Big Deal',
      'Have a Great Day, [Name]',
      '[Name] Makes the World Better',
      'Be Yourself, [Name] — Everyone Else Is Taken',
      '[Name] — Cute but Caffeinated',
      'Smile, [Name]!',
      '[Name] Sparkles Before Noon',
    ],
    gift: [
      'For the One and Only [Name]',
      '[Name] Deserves the Best',
      'To [Name], with Love',
      'A Little Something for [Name]',
      'Cheers to [Name]!',
      'You Are Amazing, [Name]',
      "[Name]'s Happy Place Starts Here",
    ],
    appreciation: [
      'Thank You, [Name] — You Are Awesome',
      '[Name], You Make a Difference',
      'The World Needs More People Like [Name]',
      '[Name] — Appreciated More Than Words Can Say',
      '[Name], You Are Valued',
    ],
    motivational: [
      '[Name] Can and [Name] Will',
      'Be Fearless, [Name]',
      '[Name] Is Unstoppable',
      'Dream Big, [Name]',
      '[Name] — Born to Shine',
    ],
    sarcastic: [
      '[Name] Tolerates You',
      '[Name] Is Silently Judging You',
      "[Name]'s Patience Is Running Low",
      "Careful, [Name] Hasn't Had Coffee",
      "[Name] Didn't Sign Up for This",
      '[Name] Pretends to Like Mornings',
    ],
  };

  // ── §9.4 JobTitle Mode Templates ────────────────────────────
  const JOB_TEMPLATES = {
    funny: [
      'Part [JobTitle], Part Badass',
      'Coffee Powered [JobTitle]',
      "[JobTitle]: Because Badass Isn't a Job Title",
      "World's Okayest [JobTitle]",
      '[JobTitle] by Day, Superhero by Night',
      'I Survived Another Day as a [JobTitle]',
      "[JobTitle] — I Can't Fix Stupid, But I Can Sedate It",
      'Keep Calm, the [JobTitle] Is Here',
      'Official [JobTitle] — Warning: May Talk About Work',
      'Being a [JobTitle] Is Easy — Said No One Ever',
    ],
    pride: [
      'Proud [JobTitle]',
      'Born to Be a [JobTitle]',
      "It's a [JobTitle] Thing — You Wouldn't Understand",
      '[JobTitle] Life Chose Me',
      'Everything I Am Started with Being a [JobTitle]',
      '[JobTitle] and Loving Every Minute',
      'Trust Me, I\'m a [JobTitle]',
      'Best [JobTitle] in the Game',
    ],
    appreciation: [
      'Thank You for Being an Amazing [JobTitle]',
      'The Best [JobTitle]s Inspire Us to Be Better',
      'A [JobTitle] Who Truly Cares — That\'s Rare',
      '[JobTitle]s Plant Seeds That Grow Forever',
      'To the World You Are a [JobTitle] — To Us You Are the World',
      'Making a Difference One Day at a Time',
    ],
    retirement: [
      'Retired [JobTitle] — I Earned This',
      'Retired [JobTitle]: Chapter Two Begins Now',
      'Officially Retired [JobTitle] — Adventure Awaits',
      'Cheers to the Best [JobTitle] Retiring This Year',
      '[JobTitle] — Est. [Year] — Retired with Honor',
      'Finally Free — Retired [JobTitle]',
    ],
    gift: [
      '[JobTitle] Fuel',
      'Best [JobTitle] Ever',
      "World's Greatest [JobTitle]",
      'This Is My [JobTitle] Mug',
      'For the [JobTitle] Who Has Everything — Almost',
      'This [JobTitle] Deserves a Great Mug',
    ],
    sarcastic: [
      'Being a [JobTitle] Is My Cardio',
      "[JobTitle]'s Salary Doesn't Match the Effort",
      'Underpaid [JobTitle] — Overpowered Attitude',
      'I\'m a [JobTitle], Not a Therapist — Wait, Actually...',
      '[JobTitle] Mode: Permanent Sigh',
      "[JobTitle] — I've Seen Things",
    ],
    motivational: [
      '[JobTitle] — Making It Happen Every Day',
      'Built Different — [JobTitle] Edition',
      'Hustle Hard, [JobTitle] Harder',
      'Dream. Lead. [JobTitle].',
      '[JobTitle] — On a Mission',
    ],
  };

  // ── Niche fuel/action mappings ────────────────────────────────
  const ENTITY_ACTIONS = {
    teacher: 'teaching', nurse: 'caring', doctor: 'healing',
    manager: 'managing', engineer: 'building', chef: 'cooking',
    driver: 'driving', boss: 'leading', lawyer: 'arguing',
    developer: 'coding', designer: 'designing', accountant: 'counting',
    mechanic: 'fixing', firefighter: 'saving', pharmacist: 'dispensing',
    default: 'working',
  };

  // ── Constants ─────────────────────────────────────────────────
  const IDEAL_WORD_MIN = 2;
  const IDEAL_WORD_MAX = 8;
  const ACCEPTABLE_WORD_MAX = 12;

  // ── Private helpers ───────────────────────────────────────────

  function _toTitleCase(str) {
    return str.replace(/\w\S*/g, txt =>
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
  }

  function _resolveTemplate(template, entity, mode) {
    const currentYear = new Date().getFullYear();
    if (mode === 'name') {
      return template
        .replace(/\[Name\]/g, _toTitleCase(entity))
        .replace(/\[name\]/g, entity.toLowerCase())
        .replace(/\[Year\]/g, currentYear);
    } else {
      return template
        .replace(/\[JobTitle\]/g, _toTitleCase(entity))
        .replace(/\[jobtitle\]/g, entity.toLowerCase())
        .replace(/\[Year\]/g, currentYear);
    }
  }

  function _detectFamilies(tone, angle, mode) {
    const lowerTone = (tone || '').toLowerCase();
    const lowerAngle = (angle || '').toLowerCase();
    const families = new Set();

    // Tone mapping
    if (lowerTone.includes('funny') || lowerTone.includes('humor') || lowerTone.includes('playful')) families.add('funny');
    if (lowerTone.includes('sarcas') || lowerTone.includes('dark') || lowerTone.includes('deadpan')) families.add('sarcastic');
    if (lowerTone.includes('warm') || lowerTone.includes('heartfelt') || lowerTone.includes('sweet')) families.add('appreciation');
    if (lowerTone.includes('motivat') || lowerTone.includes('inspir')) families.add('motivational');

    // Angle mapping
    if (lowerAngle.includes('funny') || lowerAngle.includes('humor')) families.add('funny');
    if (lowerAngle.includes('appreciat') || lowerAngle.includes('sentiment')) families.add('appreciation');
    if (lowerAngle.includes('pride') || lowerAngle.includes('identity')) families.add('pride');
    if (lowerAngle.includes('retirement') || lowerAngle.includes('milestone')) families.add('retirement');
    if (lowerAngle.includes('gift')) families.add('gift');
    if (lowerAngle.includes('cute') || lowerAngle.includes('sweet')) families.add('cute');
    if (lowerAngle.includes('sarcas')) families.add('sarcastic');
    if (lowerAngle.includes('motivat')) families.add('motivational');

    // Defaults: always include at least 3 families
    if (families.size === 0) {
      families.add('funny');
      families.add('gift');
      if (mode === 'name') {
        families.add('personalized');
        families.add('cute');
      } else {
        families.add('pride');
        families.add('appreciation');
      }
    }

    return [...families];
  }

  // ── §13.1 Quote Scoring (0-100) ───────────────────────────────

  function _scoreQuote(quote, config) {
    const { entity, niche, tone, mode, styleProfile } = config;
    const words = quote.trim().split(/\s+/);
    const wordCount = words.length;
    const lowerQ = quote.toLowerCase();
    let total = 0;
    const breakdown = {};
    const flags = [];

    // 1. Readability (20 points)
    let readability = 20;
    if (wordCount >= IDEAL_WORD_MIN && wordCount <= IDEAL_WORD_MAX) {
      readability = 20; // ideal
    } else if (wordCount <= ACCEPTABLE_WORD_MAX) {
      readability = 14; // acceptable
    } else {
      readability = 5;  // too long
      flags.push({ type: 'warn', msg: `Too long (${wordCount} words, ideal 2-8)` });
    }
    if (wordCount < IDEAL_WORD_MIN) {
      readability = 8;
      flags.push({ type: 'warn', msg: 'Too short' });
    }
    // Penalty for unresolved placeholders
    if (quote.includes('[') || quote.includes(']')) {
      readability = 0;
      flags.push({ type: 'error', msg: 'Unresolved placeholder' });
    }
    breakdown.readability = readability;
    total += readability;

    // 2. Personalization strength (15 points)
    let personalization = 0;
    if (entity && lowerQ.includes(entity.toLowerCase())) {
      personalization = 15;
    } else if (entity) {
      personalization = 5; // generic quote without entity
    }
    breakdown.personalization = personalization;
    total += personalization;

    // 3. Niche/tone fit (15 points)
    let nicheFit = 8; // base
    const lowerNiche = (niche || '').toLowerCase();
    const lowerTone = (tone || '').toLowerCase();
    if (lowerNiche && lowerQ.includes(lowerNiche)) nicheFit += 4;
    if (lowerTone === 'funny' && /funny|humor|joke|lol|haha|badass|okayest/i.test(lowerQ)) nicheFit += 3;
    if (lowerTone === 'warm' && /thank|love|appreciate|valued|care/i.test(lowerQ)) nicheFit += 3;
    if (lowerTone === 'sarcastic' && /sarcas|judging|tolerate|patience|stupid|sigh/i.test(lowerQ)) nicheFit += 3;
    if (lowerTone === 'motivational' && /dream|mission|unstoppable|fearless|hustle/i.test(lowerQ)) nicheFit += 3;
    nicheFit = Math.min(15, nicheFit);
    breakdown.nicheFit = nicheFit;
    total += nicheFit;

    // 4. Print suitability (15 points)
    let printSuit = 15;
    if (wordCount > ACCEPTABLE_WORD_MAX) printSuit -= 8;
    if (quote.length > 70) printSuit -= 5;
    // Keyword stuffing check (same word > 3 times)
    const freq = {};
    words.forEach(w => { const k = w.toLowerCase(); if (k.length > 3) freq[k] = (freq[k] || 0) + 1; });
    const stuffed = Object.entries(freq).filter(([_, c]) => c > 3);
    if (stuffed.length > 0) {
      printSuit -= 6;
      flags.push({ type: 'warn', msg: 'Keyword stuffing detected' });
    }
    // Too many punctuation marks
    const punctCount = (quote.match(/[!?.,;:—-]/g) || []).length;
    if (punctCount > 4) { printSuit -= 3; }
    printSuit = Math.max(0, printSuit);
    breakdown.printSuitability = printSuit;
    total += printSuit;

    // 5. Humor / emotional fit (10 points)
    let emotionFit = 5; // base
    if (/badass|superhero|fuel|powered|caffeinated|survived|sigh|judging|cardio/i.test(lowerQ)) emotionFit += 3;
    if (/love|amazing|valued|awesome|best|great|sparkle|shine/i.test(lowerQ)) emotionFit += 2;
    emotionFit = Math.min(10, emotionFit);
    breakdown.emotionFit = emotionFit;
    total += emotionFit;

    // 6. Style compatibility (15 points)
    let styleCompat = 10; // base
    if (styleProfile) {
      const avoidTerms = (styleProfile.elementsToAvoid || '').toLowerCase();
      // If quote tone conflicts with style
      if (avoidTerms.includes('serious') && /serious|formal/i.test(lowerQ)) styleCompat -= 5;
      if (avoidTerms.includes('cute') && /cute|adorable|sweet/i.test(lowerQ)) styleCompat -= 5;
      if (avoidTerms.includes('dark') && /damn|stupid|hell/i.test(lowerQ)) styleCompat -= 5;
      // Bonus for style alignment
      const includeTerms = (styleProfile.elementsToInclude || '').toLowerCase();
      if (includeTerms.includes('text emphasis') && wordCount <= IDEAL_WORD_MAX) styleCompat += 3;
      if (includeTerms.includes('badge') && /proud|official|certified/i.test(lowerQ)) styleCompat += 2;
    }
    styleCompat = Math.max(0, Math.min(15, styleCompat));
    breakdown.styleCompat = styleCompat;
    total += styleCompat;

    // 7. Safety (10 points)
    let safety = 10;
    // Brand/IP check
    const brandTerms = ['disney', 'marvel', 'nike', 'starbucks', 'coca cola', 'nfl', 'nba'];
    if (brandTerms.some(b => lowerQ.includes(b))) {
      safety = 0;
      flags.push({ type: 'error', msg: 'Brand/IP risk' });
    }
    // Offensive check (basic)
    const offensiveTerms = ['fuck', 'shit', 'damn', 'hell', 'ass'];
    if (offensiveTerms.some(w => lowerQ.includes(w))) {
      safety -= 5;
      flags.push({ type: 'warn', msg: 'Potentially offensive language' });
    }
    safety = Math.max(0, safety);
    breakdown.safety = safety;
    total += safety;

    return { score: Math.min(100, total), breakdown, flags };
  }

  // ── §9.7 Rejection Rules ──────────────────────────────────────

  function _shouldRejectQuote(quote, scoreResult) {
    // Hard reject conditions
    if (scoreResult.flags.some(f => f.type === 'error')) return true;
    if (scoreResult.score < 70) return true; // §13.1 min pass score

    const words = quote.trim().split(/\s+/);
    if (words.length > ACCEPTABLE_WORD_MAX) return true; // §9.6
    return false;
  }

  // ── Public API ────────────────────────────────────────────────

  /**
   * §9 Generate 10-30 quote candidates.
   * @param {Object} config {
   *   mode: 'name'|'jobtitle'|'job_title',
   *   value: string (name or job title),
   *   niche: string,
   *   tone: string,
   *   angle: string,
   *   mainKeyword: string,
   *   customerNeed: string,
   *   styleProfile: object (from StyleLibrary)
   * }
   * @returns {Object} { candidates: [], topCandidates: [], rejected: [] }
   */
  function generateQuotes(config) {
    const {
      mode: rawMode = 'job_title',
      value: entity = '',
      niche = '',
      tone = 'funny',
      angle = '',
      mainKeyword = '',
      customerNeed = '',
      styleProfile = null,
    } = config;

    const mode = (rawMode === 'jobtitle' || rawMode === 'job_title') ? 'job_title' : 'name';
    const templateBank = mode === 'name' ? NAME_TEMPLATES : JOB_TEMPLATES;
    const families = _detectFamilies(tone, angle, mode);

    const results = [];
    const seen = new Set();

    // Generate from all matching families
    for (const family of families) {
      const templates = templateBank[family] || [];
      for (const template of templates) {
        const quote = _resolveTemplate(template, entity, mode);

        // Skip duplicates
        const normalizedQ = quote.toLowerCase().trim();
        if (seen.has(normalizedQ)) continue;
        seen.add(normalizedQ);

        const qa = _scoreQuote(quote, { entity, niche, tone, mode, styleProfile });

        results.push({
          quote,
          family,
          score: qa.score,
          breakdown: qa.breakdown,
          flags: qa.flags,
          rejected: _shouldRejectQuote(quote, qa),
          tags: [family, mode === 'name' ? 'name' : 'job-title'],
        });
      }
    }

    // If not enough candidates, pull from remaining families
    const allFamilies = Object.keys(templateBank);
    for (const family of allFamilies) {
      if (families.includes(family)) continue;
      if (results.length >= 30) break;
      const templates = templateBank[family] || [];
      for (const template of templates) {
        if (results.length >= 30) break;
        const quote = _resolveTemplate(template, entity, mode);
        const normalizedQ = quote.toLowerCase().trim();
        if (seen.has(normalizedQ)) continue;
        seen.add(normalizedQ);

        const qa = _scoreQuote(quote, { entity, niche, tone, mode, styleProfile });
        results.push({
          quote,
          family,
          score: qa.score,
          breakdown: qa.breakdown,
          flags: qa.flags,
          rejected: _shouldRejectQuote(quote, qa),
          tags: [family, mode === 'name' ? 'name' : 'job-title'],
        });
      }
    }

    // Sort by score desc
    results.sort((a, b) => b.score - a.score);

    // Separate valid vs rejected
    const candidates = results.filter(r => !r.rejected);
    const rejected = results.filter(r => r.rejected);

    // §8.6 Top 3-5 candidates
    const topCandidates = candidates.slice(0, 5);

    return {
      candidates,
      topCandidates,
      rejected,
      totalGenerated: results.length,
    };
  }

  /**
   * Score a single custom/edited quote.
   */
  function scoreQuote(quote, config) {
    const qa = _scoreQuote(quote, config || {});
    return {
      score: qa.score,
      breakdown: qa.breakdown,
      flags: qa.flags,
      passed: qa.score >= 70,
    };
  }

  /**
   * Filter a list keeping only passing quotes.
   */
  function filterQuotes(quotesWithScores) {
    return quotesWithScores.filter(q => {
      if (!q.quote) return false;
      if (q.rejected) return false;
      if (q.score !== undefined && q.score < 70) return false;
      return true;
    });
  }

  // ── §15 GPT Quote Template Generation (Template-First) ────────────
  // 1 GPT call per template group (mode + product + angle + tone).
  // Returns quote templates with {ENTITY} placeholder.
  // Batch generator resolves {ENTITY} → actual entity per listing.

  /**
   * Generate 5 quote templates via GPT with {ENTITY} placeholder.
   * @param {Object} groupConfig - template group context
   * @param {string} groupConfig.mode - 'job_title' or 'name'
   * @param {string} groupConfig.productType - 'mug', 'shirt', etc.
   * @param {string} groupConfig.angle - e.g. 'funny', 'appreciation'
   * @param {string} groupConfig.tone - e.g. 'playful', 'warm'
   * @param {string} groupConfig.niche - e.g. 'funny coffee mugs'
   * @returns {Promise<string[]>} Array of quote templates with {ENTITY}
   */
  async function generateQuoteTemplatesGPT(groupConfig) {
    const {
      mode = 'job_title',
      productType = 'mug',
      angle = 'funny',
      tone = 'playful',
      niche = '',
    } = groupConfig;

    const PRODUCT_LABELS = {
      mug: 'Coffee Mug', shirt: 'T-Shirt',
      poster: 'Poster', blanket: 'Throw Blanket',
    };
    const productLabel = PRODUCT_LABELS[productType] || 'Coffee Mug';

    const modeDesc = mode === 'job_title'
      ? 'Job Title (profession, career identity)'
      : 'Name (person\'s name, personalized gift)';

    const placeholderName = '{ENTITY}';
    const entityType = mode === 'job_title' ? 'job title' : 'person\'s name';

    // Read family_count and max_tokens from config
    const familyCount = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
      ? ConfigService.get('quote.family_count', 5)
      : 5;
    const maxTokensQuote = (typeof ConfigService !== 'undefined' && ConfigService.isLoaded())
      ? ConfigService.get('models.max_tokens_quote', 500)
      : 500;

    // Build prompts from config (with fallback to hardcoded)
    const vars = {
      productLabel, modeDesc, placeholder: placeholderName,
      entityType, angle, tone, niche: niche || productType, familyCount,
    };

    let systemPrompt, userPrompt;

    if (typeof ConfigService !== 'undefined' && ConfigService.isLoaded()
        && ConfigService.get('prompts.quote_family_system')) {
      systemPrompt = ConfigService.getPrompt('quote_family_system', vars);
      userPrompt = ConfigService.getPrompt('quote_family_user', vars);
    } else {
      // Hardcoded fallback
      systemPrompt = `You are a creative copywriter specializing in Print-on-Demand product quotes.\nYou write short, catchy, print-ready text for ${productLabel} designs.\nAll quotes must use the exact placeholder ${placeholderName} where the entity goes.\nReturn ONLY valid JSON.`;

      userPrompt = `Generate ${familyCount} unique quote templates for a ${productLabel}.\n\nContext:\n- Mode: ${modeDesc}\n- Placeholder: Use "${placeholderName}" where the ${entityType} goes\n- Angle: ${angle}\n- Tone: ${tone}\n- Niche: "${niche || productType}"\n\nRules:\n- 2-8 words each (MUST be short enough for POD printing)\n- Use ${placeholderName} exactly once in each quote\n- Natural, catchy, commercially viable\n- Match the tone and angle\n- Suitable for printing on a ${productLabel}\n- NO hashtags, NO emojis, NO special characters\n- Each quote must be DIFFERENT in structure (don't just rephrase the same idea)\n- Examples of GOOD quotes: "Best ${placeholderName} Ever", "Coffee Powered ${placeholderName}", "${placeholderName} Mode: Activated"\n- Examples of BAD quotes: "${placeholderName} ${placeholderName}" (duplicate), "The Most Amazing Incredible Awesome ${placeholderName}" (too long)\n\nReturn JSON:\n{ "quotes": ["template1", "template2", ...] }`;
    }

    try {
      if (typeof GptClient === 'undefined' || !GptClient.hasApiKey()) {
        console.warn('[QuoteEngine] No GPT client, falling back to templates');
        return _getTemplateFallback(mode, angle);
      }

      console.log(`[QuoteEngine] GPT quote templates: mode=${mode}, angle=${angle}, tone=${tone}, families=${familyCount}`);

      const result = await GptClient.callGpt([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ], maxTokensQuote);

      if (Array.isArray(result.quotes) && result.quotes.length >= 3) {
        // Validate each quote has {ENTITY}
        const valid = result.quotes.filter(q =>
          typeof q === 'string' && q.includes('{ENTITY}') && q.length < 80
        );
        if (valid.length >= 3) {
          console.log(`[QuoteEngine] GPT returned ${valid.length} quote templates`);
          return valid;
        }
      }

      console.warn('[QuoteEngine] GPT returned invalid quotes, falling back');
      return _getTemplateFallback(mode, angle);
    } catch (err) {
      console.error(`[QuoteEngine] GPT quote generation failed: ${err.message}`);
      return _getTemplateFallback(mode, angle);
    }
  }

  /**
   * Fallback: extract templates from hardcoded library.
   */
  function _getTemplateFallback(mode, angle) {
    const bank = mode === 'name' ? NAME_TEMPLATES : JOB_TEMPLATES;
    const placeholder = mode === 'name' ? '[Name]' : '[JobTitle]';
    const families = _detectFamilies('', angle, mode);

    const templates = [];
    for (const family of families) {
      for (const t of (bank[family] || [])) {
        // Convert template format to {ENTITY} placeholder
        templates.push(t.replace(new RegExp(`\\[(?:Name|JobTitle)\\]`, 'g'), '{ENTITY}'));
        if (templates.length >= 5) break;
      }
      if (templates.length >= 5) break;
    }

    console.log(`[QuoteEngine] Template fallback: ${templates.length} quotes`);
    return templates.slice(0, 5);
  }

  /**
   * Resolve {ENTITY} placeholder in a quote template.
   * @param {string} template - quote with {ENTITY}
   * @param {string} entity - actual entity value
   * @returns {string} resolved quote
   */
  function resolveQuoteTemplate(template, entity) {
    return template.replace(/\{ENTITY\}/g, _toTitleCase(entity));
  }

  return {
    generateQuotes,
    generateQuoteTemplatesGPT,
    resolveQuoteTemplate,
    scoreQuote,
    filterQuotes,
    IDEAL_WORD_MIN,
    IDEAL_WORD_MAX,
    ACCEPTABLE_WORD_MAX,
  };
})();
