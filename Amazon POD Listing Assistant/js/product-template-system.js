// ========================================
// Product Template System — Multi-Product
// spec §13, §14, §15
// ========================================
// Template families keyed by: {product}_{mode}_{angle}_v1
// Bullet buckets and description modules are product-specific.
// This supplements template-system.js with product-aware logic.

const ProductTemplateSystem = (() => {

  // ── Title Template Families ───────────────────────────────────────────
  // Key format: {product}_{mode}_{angle}_v1

  const FAMILIES = {

    // ════════════════════════════════ MUG ═══════════════════════════════
    mug_jobtitle_office_humor_v1: {
      id: 'mug_jobtitle_office_humor_v1',
      product: 'mug', mode: 'job_title', angle: 'funny',
      label: 'Office Humor', emoji: '😄',
      description: 'Funny workplace angle — for humor-focused buyers',
      patterns: [
        'Funny [JobTitle] Coffee Mug - [GiftPhrase]',
        '[Angle] [JobTitle] Mug - [GiftPhrase]',
        "World's Best [JobTitle] Coffee Mug - [GiftPhrase]",
      ],
    },
    mug_jobtitle_appreciation_v1: {
      id: 'mug_jobtitle_appreciation_v1',
      product: 'mug', mode: 'job_title', angle: 'appreciation',
      label: 'Appreciation Gift', emoji: '🙏',
      description: 'Gift framing — for appreciation gifting',
      patterns: [
        'Appreciation Gift for [JobTitle] - Coffee Mug',
        '[JobTitle] Gift Mug - [GiftPhrase]',
        'Thank You Gift for [JobTitle] - Coffee Mug, [GiftPhrase]',
      ],
    },
    mug_jobtitle_identity_v1: {
      id: 'mug_jobtitle_identity_v1',
      product: 'mug', mode: 'job_title', angle: 'balanced',
      label: 'Job Identity', emoji: '💼',
      description: 'Profession-pride angle — for identity buyers',
      patterns: [
        '[JobTitle] Coffee Mug - [GiftPhrase]',
        'Coffee Mug for [JobTitle] - [GiftPhrase]',
        '[JobTitle] Coffee Cup, [GiftPhrase]',
      ],
    },
    mug_jobtitle_work_gift_v1: {
      id: 'mug_jobtitle_work_gift_v1',
      product: 'mug', mode: 'job_title', angle: 'appreciation',
      label: 'Work Gift', emoji: '🎁',
      description: 'Office gift context — for team gifting',
      patterns: [
        '[JobTitle] Mug Gift for [Occasion]',
        'Office Gift for [JobTitle] - Coffee Mug',
        '[JobTitle] Coffee Mug Gift, [Occasion]',
      ],
    },
    mug_name_personalized_family_v1: {
      id: 'mug_name_personalized_family_v1',
      product: 'mug', mode: 'name', angle: 'personalized',
      label: 'Personalized Family', emoji: '👨‍👩‍👧',
      description: 'Family role + personalization — for family gift buyers',
      patterns: [
        'Personalized [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Custom [RecipientRole] Mug, [GiftPhrase]',
        '[RecipientRole] Coffee Mug - Personalized [GiftPhrase]',
      ],
    },
    mug_name_custom_recipient_v1: {
      id: 'mug_name_custom_recipient_v1',
      product: 'mug', mode: 'name', angle: 'personalized',
      label: 'Custom Recipient', emoji: '🎨',
      description: 'Name/initial focus — for custom-name buyers',
      patterns: [
        'Custom [Name] Coffee Mug - [GiftPhrase]',
        '[Name] [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Personalized [Name] Mug Gift - [RecipientRole]',
      ],
    },
    mug_name_initial_gift_v1: {
      id: 'mug_name_initial_gift_v1',
      product: 'mug', mode: 'name', angle: 'personalized',
      label: 'Initial Gift', emoji: '🔤',
      description: 'Initial/monogram angle',
      patterns: [
        'Initial [RecipientRole] Coffee Mug - [GiftPhrase]',
        '[RecipientRole] Mug with Initial - [GiftPhrase]',
        'Monogram [RecipientRole] Coffee Mug, [GiftPhrase]',
      ],
    },
    mug_name_relationship_gift_v1: {
      id: 'mug_name_relationship_gift_v1',
      product: 'mug', mode: 'name', angle: 'family',
      label: 'Relationship Gift', emoji: '❤️',
      description: 'Relationship-identity angle — for emotional gift buyers',
      patterns: [
        '[Angle] [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Best [RecipientRole] Ever Coffee Mug - [GiftPhrase]',
        '[RecipientRole] Coffee Mug Gift - [Angle], [GiftPhrase]',
      ],
    },

    // ════════════════════════════════ SHIRT ═════════════════════════════
    shirt_jobtitle_identity_v1: {
      id: 'shirt_jobtitle_identity_v1',
      product: 'shirt', mode: 'job_title', angle: 'balanced',
      label: 'Profession Identity Shirt', emoji: '💼',
      description: 'Profession-pride wearable — for identity buyers',
      patterns: [
        '[JobTitle] Shirt - [GiftPhrase]',
        'Proud [JobTitle] T-Shirt - [GiftPhrase]',
        '[JobTitle] Graphic Tee - [GiftPhrase]',
      ],
    },
    shirt_jobtitle_slogan_v1: {
      id: 'shirt_jobtitle_slogan_v1',
      product: 'shirt', mode: 'job_title', angle: 'funny',
      label: 'Office Slogan Shirt', emoji: '😄',
      description: 'Funny slogan angle — for humor shirt buyers',
      patterns: [
        'Funny [JobTitle] T-Shirt - [GiftPhrase]',
        '[Angle] [JobTitle] Shirt - [GiftPhrase]',
        "[JobTitle] Shirt - [Angle], [GiftPhrase]",
      ],
    },
    shirt_jobtitle_gift_v1: {
      id: 'shirt_jobtitle_gift_v1',
      product: 'shirt', mode: 'job_title', angle: 'appreciation',
      label: 'Work Gift Shirt', emoji: '🎁',
      description: 'Gift shirt for coworker/team',
      patterns: [
        '[JobTitle] Gift T-Shirt - [GiftPhrase]',
        'Appreciation Shirt for [JobTitle] - [GiftPhrase]',
        'Office Gift Tee for [JobTitle], [Occasion]',
      ],
    },
    shirt_name_personalized_gift_v1: {
      id: 'shirt_name_personalized_gift_v1',
      product: 'shirt', mode: 'name', angle: 'personalized',
      label: 'Personalized Name Shirt', emoji: '🎨',
      description: 'Custom name tee for recipient',
      patterns: [
        'Personalized [RecipientRole] T-Shirt - [GiftPhrase]',
        'Custom [Name] Shirt Gift - [RecipientRole]',
        '[RecipientRole] Gift Tee - [GiftPhrase]',
      ],
    },
    shirt_name_relationship_v1: {
      id: 'shirt_name_relationship_v1',
      product: 'shirt', mode: 'name', angle: 'family',
      label: 'Relationship Shirt', emoji: '❤️',
      description: 'Family bond wearable',
      patterns: [
        'Best [RecipientRole] Ever Shirt - [GiftPhrase]',
        '[RecipientRole] Tee Gift - [Angle], [GiftPhrase]',
        '[Angle] [RecipientRole] T-Shirt - [GiftPhrase]',
      ],
    },

    // ════════════════════════════════ POSTER ════════════════════════════
    poster_jobtitle_office_decor_v1: {
      id: 'poster_jobtitle_office_decor_v1',
      product: 'poster', mode: 'job_title', angle: 'balanced',
      label: 'Office Decor Poster', emoji: '🖼️',
      description: 'Profession-themed wall art for office spaces',
      patterns: [
        '[JobTitle] Wall Art Print - [GiftPhrase]',
        '[JobTitle] Office Decor Poster - [GiftPhrase]',
        'Motivational [JobTitle] Poster - [GiftPhrase]',
      ],
    },
    poster_jobtitle_pride_v1: {
      id: 'poster_jobtitle_pride_v1',
      product: 'poster', mode: 'job_title', angle: 'appreciation',
      label: 'Profession Pride Print', emoji: '🏅',
      description: 'Career identity wall art',
      patterns: [
        '[JobTitle] Inspirational Wall Art - [GiftPhrase]',
        'Gift for [JobTitle] - Wall Art Print',
        '[Angle] [JobTitle] Office Print - [GiftPhrase]',
      ],
    },
    poster_name_personalized_wall_art_v1: {
      id: 'poster_name_personalized_wall_art_v1',
      product: 'poster', mode: 'name', angle: 'personalized',
      label: 'Personalized Wall Art', emoji: '🎨',
      description: 'Custom name/recipient room decor gift',
      patterns: [
        'Personalized [RecipientRole] Wall Art - [GiftPhrase]',
        'Custom [Name] Poster Gift - [RecipientRole]',
        '[RecipientRole] Room Decor Print - [GiftPhrase]',
      ],
    },
    poster_name_style_decor_v1: {
      id: 'poster_name_style_decor_v1',
      product: 'poster', mode: 'name', angle: 'family',
      label: 'Style Decor Gift', emoji: '✨',
      description: 'Gift poster with visual style angle',
      patterns: [
        '[Angle] [RecipientRole] Poster - [GiftPhrase]',
        'Wall Art Gift for [RecipientRole] - [GiftPhrase]',
        'Best [RecipientRole] Ever - Decorative Wall Print',
      ],
    },

    // ════════════════════════════════ BLANKET ═══════════════════════════
    blanket_name_sentimental_gift_v1: {
      id: 'blanket_name_sentimental_gift_v1',
      product: 'blanket', mode: 'name', angle: 'family',
      label: 'Sentimental Gift Blanket', emoji: '❤️',
      description: 'Emotional family gift — for sentimental buyers',
      patterns: [
        'Personalized [RecipientRole] Blanket - [GiftPhrase]',
        'Custom [Name] Throw Blanket Gift - [RecipientRole]',
        '[RecipientRole] Cozy Blanket Gift - [GiftPhrase]',
      ],
    },
    blanket_name_comfort_cozy_v1: {
      id: 'blanket_name_comfort_cozy_v1',
      product: 'blanket', mode: 'name', angle: 'personalized',
      label: 'Comfort Cozy Blanket', emoji: '🛋️',
      description: 'Home comfort gift angle',
      patterns: [
        'Cozy [RecipientRole] Throw Blanket - [GiftPhrase]',
        '[Name] Personalized Blanket - [GiftPhrase]',
        'Soft Blanket Gift for [RecipientRole] - [GiftPhrase]',
      ],
    },
    blanket_jobtitle_niche_identity_v1: {
      id: 'blanket_jobtitle_niche_identity_v1',
      product: 'blanket', mode: 'job_title', angle: 'balanced',
      label: 'Niche Identity Blanket', emoji: '🏷️',
      description: 'Profession-themed cozy blanket gift',
      patterns: [
        '[JobTitle] Throw Blanket Gift - [GiftPhrase]',
        'Cozy Blanket for [JobTitle] - [GiftPhrase]',
        '[JobTitle] Fleece Blanket Gift, [Occasion]',
      ],
    },
    blanket_jobtitle_appreciation_v1: {
      id: 'blanket_jobtitle_appreciation_v1',
      product: 'blanket', mode: 'job_title', angle: 'appreciation',
      label: 'Appreciation Blanket', emoji: '🙏',
      description: 'Thank-you comfort gift for professionals',
      patterns: [
        'Appreciation Gift Blanket for [JobTitle] - [GiftPhrase]',
        'Thank You [JobTitle] Throw Blanket - [GiftPhrase]',
        '[JobTitle] Gift Blanket - [Occasion]',
      ],
    },
  };

  // ── Product-Specific Bullet Buckets ───────────────────────────────────
  // spec §14 — each product has its own 5-bucket structure

  const BULLET_BUCKETS = {
    mug: [
      { slot: 'audience',  template: 'PERFECT FOR [ENTITY_UPPER]: [AnglePhrase] enthusiasts who want something that truly reflects their work will love reaching for this mug every single morning.' },
      { slot: 'occasion',  template: 'GREAT [OCCASION_UPPER] GIFT: Works perfectly as a gift for [OccasionPhrase] — arrives ready to give with no extra wrapping needed.' },
      { slot: 'style',     template: '[ANGLE_UPPER] DESIGN: Designed for [AnglePhrase] — a conversation-starting design they\'ll be proud to use at the office.' },
      { slot: 'usecase',   template: 'QUALITY HOME & OFFICE MUG: Premium 11oz ceramic with vibrant fade-resistant print. Microwave and dishwasher safe. Comfortable C-handle.' },
      { slot: 'emotional', template: 'SPEAKS TO THEIR IDENTITY: Built for people who live and breathe [EntityPhrase] life — not just another generic mug.' },
    ],
    shirt: [
      { slot: 'wearer',    template: 'MADE FOR [ENTITY_UPPER]: A wearable statement for [AnglePhrase] enthusiasts who want their identity on display — casual, bold, and perfectly on-brand.' },
      { slot: 'gift',      template: 'GREAT [OCCASION_UPPER] GIFT: The go-to shirt gift for [OccasionPhrase] — available in multiple sizes and ships fast.' },
      { slot: 'style',     template: '[ANGLE_UPPER] SHIRT DESIGN: Features a [AnglePhrase] graphic that\'s clean, readable at a glance, and wearable anywhere.' },
      { slot: 'wear',      template: 'COMFORTABLE EVERYDAY WEAR: Lightweight soft fabric, true-to-size fit, vibrant print that won\'t crack or fade after washing.' },
      { slot: 'identity',  template: 'WEAR YOUR PRIDE: Perfect for anyone who wants the world to know about their [EntityPhrase] life — at work, weekends, or wherever.' },
    ],
    poster: [
      { slot: 'decor',     template: 'PERFECT OFFICE & ROOM DECOR: A stunning [AnglePhrase] wall art piece that transforms any space — from office walls to living room galleries.' },
      { slot: 'audience',  template: 'GREAT GIFT FOR [ENTITY_UPPER]: The ideal print for [AnglePhrase] fans — a permanent, meaningful piece they\'ll display with pride.' },
      { slot: 'style',     template: '[ANGLE_UPPER] PRINT DESIGN: Clean typography and bold layout designed for maximum visual impact — [AnglePhrase] framed beautifully.' },
      { slot: 'gift',      template: 'READY TO GIFT FOR [OCCASION_UPPER]: Ships flat and protected. Easy to frame with standard sizes. Makes any room feel intentional.' },
      { slot: 'display',   template: 'DISPLAY YOUR IDENTITY: For those who believe their walls should say something — this print says [EntityPhrase] in a way no generic art can.' },
    ],
    blanket: [
      { slot: 'recipient', template: 'PERFECT FOR [ENTITY_UPPER]: A warm, soft gift built specifically for [AnglePhrase] — the kind of blanket they\'ll reach for every cozy evening.' },
      { slot: 'comfort',   template: 'ULTRA SOFT & WARM: Plush fleece construction for maximum comfort — lightweight yet cozy, perfect for the couch, bed, or travel.' },
      { slot: 'gift',      template: 'HEARTFELT [OCCASION_UPPER] GIFT: A deeply personal gift for [OccasionPhrase] — arrives beautifully and doesn\'t need wrapping.' },
      { slot: 'sentiment', template: '[ANGLE_UPPER] SENTIMENTAL DESIGN: Captures [AnglePhrase] in a way that feels personal and warm — not just a generic blanket.' },
      { slot: 'cozy',      template: 'HOME COMFORT COMPANION: Machine washable, durable print, and built to last. The perfect addition to any home that values comfort and identity.' },
    ],
  };

  // ── Product-Specific Description Modules ─────────────────────────────
  // spec §15

  const DESC_MODULES = {
    mug: {
      summary:   "Looking for the perfect [AnglePhrase] coffee mug for [EntityPhrase]? You've found it.",
      audience:  "This [AnglePhrase] mug is designed for [EntityPhrase] who want something that actually reflects who they are — not just another plain coffee cup.",
      angle:     "The [AnglePhrase] design resonates directly with buyers searching for \"[PrimaryKeyword]\" — built around what they actually want.",
      gift:      "Whether shopping for [OccasionPhrase] or treating yourself — this mug makes a thoughtful, meaningful gift they'll use every morning.",
      support:   "Premium 11oz ceramic. Vibrant print, dishwasher and microwave safe. Ships fast.",
    },
    shirt: {
      summary:   "Searching for the perfect [AnglePhrase] shirt for [EntityPhrase]? This is it.",
      audience:  "This [AnglePhrase] graphic tee is designed for [EntityPhrase] who want their identity visible — a shirt that actually says something meaningful.",
      angle:     "The [AnglePhrase] design speaks directly to buyers searching for \"[PrimaryKeyword]\" — profession pride you can wear.",
      gift:      "Great for [OccasionPhrase] gifting or everyday wear — ships quickly and is available in standard sizing for all fits.",
      support:   "Lightweight soft fabric, true-to-size fit. Vibrant print that resists cracking and fading after washing.",
    },
    poster: {
      summary:   "Looking for a [AnglePhrase] wall art piece for [EntityPhrase]? This print delivers.",
      audience:  "This [AnglePhrase] poster is designed for [EntityPhrase] who want their walls to say something meaningful — not generic stock art.",
      angle:     "The [AnglePhrase] design is built for buyers searching for \"[PrimaryKeyword]\" — bold, clean, and designed to stand out on any wall.",
      gift:      "Perfect for [OccasionPhrase] gifting — ships flat and protected, ready to frame in standard sizes.",
      support:   "High-quality print on premium paper. Crisp colors, sharp typography, made to last.",
    },
    blanket: {
      summary:   "Looking for a meaningful [AnglePhrase] blanket gift for [EntityPhrase]? This is the one.",
      audience:  "This [AnglePhrase] throw blanket is made for [EntityPhrase] who appreciate cozy, personal gifts — something that feels warm in more ways than one.",
      angle:     "The [AnglePhrase] design connects emotionally — perfect for buyers searching for \"[PrimaryKeyword]\" who want something sentimental and high-quality.",
      gift:      "A natural fit for [OccasionPhrase] gifting — arrives looking polished and feels like a hug in a box.",
      support:   "Plush fleece construction. Machine washable, vibrant print, cozy without being heavy. Built to last.",
    },
  };

  // ── Public API ────────────────────────────────────────────────────────

  function getFamiliesFor(mode, productType) {
    return Object.values(FAMILIES).filter(f =>
      (!productType || f.product === productType) &&
      (!mode || f.mode === mode)
    );
  }

  function getFamily(familyId) {
    return FAMILIES[familyId] || null;
  }

  function getBulletBuckets(productType) {
    return BULLET_BUCKETS[productType] || BULLET_BUCKETS.mug;
  }

  function getDescModules(productType) {
    return DESC_MODULES[productType] || DESC_MODULES.mug;
  }

  function getDefaultFamilyId(mode, productType) {
    const families = getFamiliesFor(mode, productType);
    return families[0]?.id || 'mug_jobtitle_office_humor_v1';
  }

  /**
   * Fill slots in a string template
   */
  function fillSlots(template, slots) {
    let result = template;
    for (const [key, value] of Object.entries(slots)) {
      const str = String(value || '');
      result = result
        .replace(new RegExp(`\\[${key}_UPPER\\]`, 'g'), str.toUpperCase())
        .replace(new RegExp(`\\[${key}\\]`, 'g'), str);
    }
    return result.trim();
  }

  /**
   * Build all 5 product-specific bullets for a listing unit
   */
  function buildBullets(entity, productType, slots, angle) {
    const buckets = getBulletBuckets(productType);
    return buckets.map(b => fillSlots(b.template, {
      ...slots,
      ENTITY_UPPER: (entity || '').toUpperCase(),
      ANGLE_UPPER: ((angle?.label || slots.Angle) || 'Unique').toUpperCase(),
      OCCASION_UPPER: (slots.Occasion || 'Gift').toUpperCase(),
    }));
  }

  /**
   * Build description from product-specific modules
   */
  function buildDescription(productType, slots) {
    const modules = getDescModules(productType);
    return Object.values(modules).map(m => fillSlots(m, slots)).join('\n\n');
  }

  /**
   * Build title from family pattern
   */
  function buildTitle(familyId, slots, patternIndex = 0) {
    const family = FAMILIES[familyId];
    if (!family) return fillSlots('[JobTitle] Gift - [GiftPhrase]', slots);
    const pattern = family.patterns[patternIndex % family.patterns.length];
    return fillSlots(pattern, slots);
  }

  /**
   * Build all 3 title variants for a listing unit
   */
  function buildTitles(familyId, slots) {
    const family = FAMILIES[familyId];
    if (!family) return [fillSlots('[JobTitle] Gift', slots)];
    return family.patterns.map(p => fillSlots(p, slots));
  }

  return {
    FAMILIES,
    BULLET_BUCKETS,
    DESC_MODULES,
    getFamiliesFor,
    getFamily,
    getBulletBuckets,
    getDescModules,
    getDefaultFamilyId,
    getDefaultFamily: getDefaultFamilyId,
    fillSlots,
    buildBullets,
    buildDescription,
    buildTitle,
    buildTitles,
  };
})();
