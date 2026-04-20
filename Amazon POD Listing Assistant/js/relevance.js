// ========================================
// Relevance Filter
// Spec: §12 (relevance), §15.5 (reject), §16 (mode)
// ========================================

const Relevance = (() => {

  // ── §12.1 Product-type keyword dictionaries ──────────────────────────
  const PRODUCT_KEYWORDS = {
    mug: {
      strong: [
        'mug', 'coffee mug', 'coffee cup', 'tea mug', 'tea cup',
        'ceramic mug', 'ceramic cup', 'drinkware', 'coffee lover',
      ],
      related: [
        'tumbler', 'travel mug', 'cup', 'glass', 'beer mug',
        'insulated cup',
      ],
      competing: [
        'poster', 'wall art', 'print', 'canvas', 'art print',
        'shirt', 't-shirt', 'tshirt', 'tee',
        'sticker', 'decal', 'vinyl',
        'blanket', 'throw',
        'pillow', 'cushion',
        'hat', 'cap', 'beanie',
        'socks',
        'ornament', 'keychain', 'tote', 'phone case',
        'slippers', 'bath set', 'bath bomb',
        'water bottle', 'bottle',
      ],
    },

    shirt: {
      strong: [
        'shirt', 't shirt', 'tee', 'tshirt', 't-shirt', 'graphic tee',
        'apparel', 'outfit', 'gift shirt', 'unisex tee',
      ],
      related: [
        'top', 'blouse', 'sweatshirt', 'hoodie', 'tank', 'polo', 'crewneck',
      ],
      competing: [
        'mug', 'coffee mug', 'coffee cup', 'drinkware', 'ceramic',
        'poster', 'wall art', 'print', 'decor', 'canvas', 'art print',
        'blanket', 'throw blanket', 'fleece', 'throw',
        'pillow', 'hat', 'socks', 'keychain', 'phone case',
      ],
    },

    poster: {
      strong: [
        'poster', 'wall art', 'print', 'decor', 'room decor', 'office decor',
        'framed print', 'art print', 'wall print', 'typography print',
      ],
      related: [
        'canvas', 'motivational poster', 'illustration', 'wall decor', 'home decor',
      ],
      competing: [
        'mug', 'coffee mug', 'coffee cup', 'drinkware',
        'shirt', 't-shirt', 'tshirt', 'apparel', 'tee',
        'blanket', 'throw blanket', 'fleece',
        'tumbler', 'bottle', 'kitchenware', 'cup',
      ],
    },

    blanket: {
      strong: [
        'blanket', 'throw blanket', 'fleece blanket', 'cozy blanket',
        'personalized blanket', 'gift blanket', 'sherpa blanket',
      ],
      related: [
        'throw', 'soft blanket', 'warm blanket', 'comfort blanket', 'woven blanket',
      ],
      competing: [
        'mug', 'coffee mug', 'coffee cup', 'drinkware',
        'shirt', 't-shirt', 'tshirt', 'apparel', 'tee',
        'poster', 'wall art', 'print', 'decor', 'canvas',
        'tumbler', 'bottle', 'pillow', 'bedding',
      ],
    },
  };


  // ── §15.5 Brand terms to hard-reject ────────────────────────────────
  const BRAND_TERMS = [
    'yeti', 'stanley', 'hydroflask', 'contigo', 'starbucks',
    'nike', 'adidas', 'disney', 'marvel', 'dc comics',
    'nfl', 'nba', 'mlb', 'nhl', 'coca cola', 'pepsi',
  ];

  // Too broad / not actionable (§15.5)
  const TOO_BROAD = new Set([
    'item', 'items', 'product', 'products', 'thing', 'things',
    'stuff', 'buy', 'shop', 'amazon', 'prime', 'deal', 'sale',
  ]);

  // ── §16.1 JobTitle mode — boost keywords ────────────────────────────
  const JOB_BOOST = [
    // Job titles / professions
    'boss', 'manager', 'director', 'supervisor', 'coordinator', 'specialist',
    'analyst', 'engineer', 'developer', 'accountant', 'teacher', 'professor',
    'nurse', 'doctor', 'physician', 'pharmacist', 'therapist', 'counselor',
    'social worker', 'police', 'officer', 'firefighter', 'paramedic', 'emt',
    'soldier', 'veteran', 'military', 'lawyer', 'attorney', 'paralegal',
    'judge', 'chef', 'baker', 'barista', 'artist', 'designer',
    'photographer', 'writer', 'journalist', 'intern', 'receptionist',
    'secretary', 'assistant', 'scientist', 'researcher', 'professor',
    // Workplace context
    'coworker', 'colleague', 'employee', 'team', 'staff', 'crew',
    'office', 'workplace', 'cubicle', 'desk', '9 to 5', 'meeting',
    // Career identity
    'retirement', 'retired', 'career', 'profession', 'professional',
    'job title', 'occupation', 'worlds best', 'best ever',
    'work humor', 'office humor',
  ];

  // Terms that hurt JobTitle mode relevance
  const JOB_PENALTY = [
    'personalized', 'custom name', 'initial', 'monogram',
    'grandma', 'grandpa', 'nana', 'papa', 'granny', 'granddad',
  ];

  // ── §16.2 Name mode — boost keywords ────────────────────────────────
  const NAME_BOOST = [
    'personalized', 'custom', 'initial', 'monogram', 'customized',
    'with name', 'add name', 'custom name',
    // Recipient roles
    'mom', 'dad', 'mother', 'father', 'parent', 'parents',
    'daughter', 'son', 'sister', 'brother', 'sibling',
    'grandma', 'grandpa', 'grandmother', 'grandfather',
    'nana', 'papa', 'granny', 'granddad', 'grandparent',
    'aunt', 'uncle', 'niece', 'nephew', 'cousin',
    'wife', 'husband', 'spouse', 'partner',
    'friend', 'best friend', 'bestie', 'bff',
    'bride', 'groom', 'bridesmaid', 'groomsman', 'wedding',
    'baby', 'newborn',
    'family', 'loved one',
    // Gift phrases with recipient
    'gift for her', 'gift for him', 'gift for',
  ];

  // Terms that hurt Name mode
  const NAME_PENALTY = [
    'coworker', 'colleague', 'office humor', 'work humor',
    '9 to 5', 'employee', 'workplace',
  ];

  // ── §12 Core Relevance Score ─────────────────────────────────────────
  /**
   * @param {string} searchTerm
   * @param {string} productType   — 'mug'
   * @param {string} mode          — 'job_title' | 'name' | 'mixed'
   * @param {string} nicheContext  — tab/niche name (spec §12.4)
   * @returns {number} 0-1
   */
  function scoreRelevance(searchTerm, productType, mode, nicheContext) {
    const t = (searchTerm || '').toLowerCase();
    const product = PRODUCT_KEYWORDS[productType] || PRODUCT_KEYWORDS.mug;

    // §12.1 Baseline from product type
    let score = 0.60; // neutral baseline

    if (product.strong.some(kw => t.includes(kw))) {
      score = 1.00;
    } else if (product.related.some(kw => t.includes(kw))) {
      score = 0.80;
    } else if (product.competing.some(kw => t.includes(kw))) {
      score = 0.15;
    }

    // §12.4 Niche context fit — boost if term overlaps with niche name
    if (nicheContext && nicheContext.length > 2) {
      const nicheWords = nicheContext.toLowerCase()
        .split(/\s+/)
        .filter(w => w.length >= 3);
      if (nicheWords.some(w => t.includes(w))) {
        score = Math.min(1.0, score + 0.10);
      }
    }

    // §16.1 JobTitle mode
    if (mode === 'job_title') {
      if (JOB_BOOST.some(kw => t.includes(kw)))    score = Math.min(1.0, score + 0.15);
      if (JOB_PENALTY.some(kw => t.includes(kw)))  score = Math.max(0.0, score - 0.20);
    }

    // §16.2 Name mode
    if (mode === 'name') {
      if (NAME_BOOST.some(kw => t.includes(kw)))   score = Math.min(1.0, score + 0.15);
      if (NAME_PENALTY.some(kw => t.includes(kw))) score = Math.max(0.0, score - 0.20);
    }

    return Math.round(score * 100) / 100;
  }

  // ── §15.5 Reject reason ──────────────────────────────────────────────
  function getRejectReason(searchTerm, productType) {
    const t = (searchTerm || '').toLowerCase();
    const product = PRODUCT_KEYWORDS[productType] || PRODUCT_KEYWORDS.mug;

    for (const brand of BRAND_TERMS) {
      if (t.includes(brand)) {
        return `Branded term "${brand}" — potential IP risk`;
      }
    }

    if (TOO_BROAD.has(t.trim())) {
      return `Too broad — not actionable for listing targeting`;
    }

    if (product.competing.some(kw => t.includes(kw))) {
      const match = product.competing.find(kw => t.includes(kw));
      return `Competing product type "${match}" — not relevant for ${productType}`;
    }

    return null;
  }

  // ── §15.5 Hard reject check ──────────────────────────────────────────
  function shouldReject(searchTerm, productType, relevanceScore) {
    const t = (searchTerm || '').toLowerCase();

    if (BRAND_TERMS.some(b => t.includes(b))) return true;
    if (TOO_BROAD.has(t.trim())) return true;
    if ((searchTerm || '').length < 2) return true;
    if (relevanceScore < 0.40) return true;

    return false;
  }

  return { scoreRelevance, getRejectReason, shouldReject };
})();
