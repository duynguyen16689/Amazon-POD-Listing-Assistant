// ========================================
// Angle Detection Engine
// ========================================

const AngleEngine = (() => {
  const ANGLE_SIGNALS = {
    funny: {
      label: 'Funny / Humor',
      emoji: '😂',
      keywords: ['funny', 'humor', 'humorous', 'hilarious', 'joke', 'jokes', 'lol', 'laugh', 'laughing', 'comedy', 'silly', 'gag'],
    },
    sarcastic: {
      label: 'Sarcastic / Witty',
      emoji: '😏',
      keywords: ['sarcastic', 'sarcasm', 'witty', 'wit', 'rude', 'inappropriate', 'offensive', 'savage', 'petty'],
    },
    cute: {
      label: 'Cute / Sweet',
      emoji: '🥰',
      keywords: ['cute', 'adorable', 'sweet', 'lovely', 'kawaii', 'pretty', 'beautiful', 'gorgeous', 'charming'],
    },
    appreciation: {
      label: 'Appreciation / Thank You',
      emoji: '🙏',
      keywords: ['appreciation', 'thank you', 'grateful', 'thankful', 'recognition', 'appreciate', 'valued', 'best ever'],
    },
    profession_pride: {
      label: 'Profession Pride',
      emoji: '💼',
      keywords: ['proud', 'pride', 'professional', 'career', 'occupation', 'job title', 'retired', 'future', 'worlds best'],
    },
    office_humor: {
      label: 'Office / Work Humor',
      emoji: '🏢',
      keywords: ['office', 'work', 'coworker', 'coworkers', 'cubicle', 'desk', '9 to 5', 'boss', 'employee', 'workplace', 'meeting', 'email'],
    },
    motivational: {
      label: 'Motivational / Inspirational',
      emoji: '💪',
      keywords: ['motivational', 'inspirational', 'inspire', 'hustle', 'dream', 'believe', 'grind', 'never give up', 'strong', 'warrior', 'fearless'],
    },
    gift: {
      label: 'Gift / Gifting',
      emoji: '🎁',
      keywords: ['gift', 'gifts', 'present', 'birthday', 'christmas', 'holiday', 'for him', 'for her', 'for women', 'for men', 'for dad', 'for mom'],
    },
    minimal: {
      label: 'Minimal / Clean',
      emoji: '✨',
      keywords: ['minimal', 'minimalist', 'clean', 'simple', 'modern', 'sleek', 'elegant', 'sophisticated', 'premium'],
    },
    family: {
      label: 'Family / Relationship',
      emoji: '👨‍👩‍👧‍👦',
      keywords: ['family', 'mom', 'dad', 'parent', 'parents', 'daughter', 'son', 'sister', 'brother', 'grandma', 'grandpa', 'aunt', 'uncle', 'wife', 'husband'],
    },
  };

  function detectAngles(searchTerms, preferredAngles = []) {
    const signals = {};
    const termsByAngle = {};

    // Initialize
    for (const [key, config] of Object.entries(ANGLE_SIGNALS)) {
      signals[key] = { ...config, count: 0, weightedScore: 0, terms: [] };
      termsByAngle[key] = [];
    }

    // Scan all search terms
    for (const st of searchTerms) {
      const term = (st.search_term || '').toLowerCase();
      const volume = st.search_volume || 0;

      for (const [angleKey, config] of Object.entries(ANGLE_SIGNALS)) {
        const matchedWords = config.keywords.filter(kw => term.includes(kw));
        if (matchedWords.length > 0) {
          signals[angleKey].count += matchedWords.length;
          signals[angleKey].weightedScore += volume * matchedWords.length;
          signals[angleKey].terms.push(term);
          termsByAngle[angleKey].push({ term, volume, matchedWords });
        }
      }
    }

    // Sort angles by weighted score
    const ranked = Object.entries(signals)
      .filter(([_, v]) => v.count > 0)
      .sort((a, b) => {
        // Preferred angles get a boost
        const aPreferred = preferredAngles.includes(a[0]) ? 1000000 : 0;
        const bPreferred = preferredAngles.includes(b[0]) ? 1000000 : 0;
        return (b[1].weightedScore + bPreferred) - (a[1].weightedScore + aPreferred);
      });

    const primary = ranked[0] ? { key: ranked[0][0], ...ranked[0][1] } : null;
    const secondary = ranked[1] ? { key: ranked[1][0], ...ranked[1][1] } : null;

    return {
      primary,
      secondary,
      signals,
      termsByAngle,
      allRanked: ranked.map(([key, data]) => ({ key, ...data })),
    };
  }

  function getAngleKeys() {
    return Object.keys(ANGLE_SIGNALS);
  }

  function getAngleInfo(key) {
    return ANGLE_SIGNALS[key] || null;
  }

  function getAllAngles() {
    return Object.entries(ANGLE_SIGNALS).map(([key, val]) => ({
      key,
      label: val.label,
      emoji: val.emoji,
    }));
  }

  return { detectAngles, getAngleKeys, getAngleInfo, getAllAngles };
})();
