// ========================================
// Template System — Scale Upgrade §4–§10
// ========================================
// Defines template families, slot-filling logic, bullet buckets,
// description modules, and backend assembly rules.
// All scaling must originate from THIS system, not from raw AI text.

const TemplateSystem = (() => {

  // ── Title Template Families ───────────────────────────────────────────
  // §7.1 — 4 families for JobTitle, 4 for Name

  const TITLE_FAMILIES = {
    // ── JobTitle families ──────────────────────────────────────────
    job_identity_v1: {
      id: 'job_identity_v1',
      mode: 'job_title',
      label: 'Job Identity',
      emoji: '💼',
      description: 'Lead with the job title — for profession-pride buyers',
      patterns: [
        '[JobTitle] Coffee Mug - [GiftPhrase]',
        '[JobTitle] Coffee Cup, [GiftPhrase]',
        'Coffee Mug for [JobTitle] - [GiftPhrase]',
      ],
    },
    office_humor_v1: {
      id: 'office_humor_v1',
      mode: 'job_title',
      label: 'Office Humor',
      emoji: '😄',
      description: 'Funny angle first — for humor-focused buyers',
      patterns: [
        'Funny [JobTitle] Coffee Mug - [GiftPhrase]',
        '[Angle] [JobTitle] Mug - [GiftPhrase]',
        'World\'s Best [JobTitle] Coffee Mug - [GiftPhrase]',
      ],
    },
    appreciation_v1: {
      id: 'appreciation_v1',
      mode: 'job_title',
      label: 'Appreciation Gift',
      emoji: '🙏',
      description: 'Gift framing — for buyers shopping for appreciation',
      patterns: [
        'Appreciation Gift for [JobTitle] - Coffee Mug',
        '[JobTitle] Gift Mug - [GiftPhrase]',
        'Thank You Gift for [JobTitle] - Coffee Mug, [GiftPhrase]',
      ],
    },
    work_gift_v1: {
      id: 'work_gift_v1',
      mode: 'job_title',
      label: 'Work Gift',
      emoji: '🎁',
      description: 'Office gift context — for team/workplace gifting',
      patterns: [
        '[JobTitle] Mug Gift for [Occasion]',
        'Office Gift for [JobTitle] - Coffee Mug',
        '[JobTitle] Coffee Mug Gift, [Occasion]',
      ],
    },

    // ── Name / Recipient families ──────────────────────────────────
    personalized_family_v1: {
      id: 'personalized_family_v1',
      mode: 'name',
      label: 'Personalized Family',
      emoji: '👨‍👩‍👧',
      description: 'Family role + personalization — for family gift buyers',
      patterns: [
        'Personalized [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Custom [RecipientRole] Mug, [GiftPhrase]',
        '[RecipientRole] Coffee Mug - Personalized [GiftPhrase]',
      ],
    },
    custom_recipient_v1: {
      id: 'custom_recipient_v1',
      mode: 'name',
      label: 'Custom Recipient',
      emoji: '🎨',
      description: 'Name/initial focus — for custom-name buyers',
      patterns: [
        'Custom [Name] Coffee Mug - [GiftPhrase]',
        '[Name] [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Personalized [Name] Mug Gift - [RecipientRole]',
      ],
    },
    initial_gift_v1: {
      id: 'initial_gift_v1',
      mode: 'name',
      label: 'Initial Gift',
      emoji: '🔤',
      description: 'Initial/monogram angle — for initial-buyers',
      patterns: [
        'Initial [RecipientRole] Coffee Mug - [GiftPhrase]',
        '[RecipientRole] Mug with Initial - [GiftPhrase]',
        'Monogram [RecipientRole] Coffee Mug, [GiftPhrase]',
      ],
    },
    relationship_gift_v1: {
      id: 'relationship_gift_v1',
      mode: 'name',
      label: 'Relationship Gift',
      emoji: '❤️',
      description: 'Relationship-identity angle — for emotional gift buyers',
      patterns: [
        '[Angle] [RecipientRole] Coffee Mug - [GiftPhrase]',
        'Best [RecipientRole] Ever Coffee Mug - [GiftPhrase]',
        '[RecipientRole] Coffee Mug Gift - [Angle], [GiftPhrase]',
      ],
    },
  };

  // ── Bullet Bucket Templates ───────────────────────────────────────────
  // §8.1 — 5 fixed buckets per listing

  const BULLET_BUCKETS = {
    audience: {
      slot: 'audience',
      label: 'Audience / Recipient',
      template: 'PERFECT FOR [ENTITY_UPPER]: [AudiencePhrase] who love [AnglePhrase] will adore this mug — whether for daily use or as a thoughtful gift.',
    },
    occasion: {
      slot: 'occasion',
      label: 'Occasion / Gift Intent',
      template: 'GREAT [OCCASION_UPPER] GIFT: Works perfectly as a gift for [OccasionPhrase] and everyday desk use. Arrives ready to give — no wrapping needed.',
    },
    style: {
      slot: 'style',
      label: 'Style / Angle',
      template: '[ANGLE_UPPER] DESIGN: Designed for buyers who enjoy [AnglePhrase] and niche-specific identity. A design that speaks directly to who they are.',
    },
    usecase: {
      slot: 'usecase',
      label: 'Product Use-case',
      template: 'QUALITY MUG FOR HOME OR OFFICE: Premium 11oz ceramic with vibrant, fade-resistant print. Microwave and dishwasher safe. Comfortable C-handle for easy grip.',
    },
    emotional: {
      slot: 'emotional',
      label: 'Emotional / Niche Resonance',
      template: 'SPEAKS TO THEIR IDENTITY: A great fit for people who connect with [NicheIdentityPhrase]. Captures exactly what makes them unique — not just a generic gift.',
    },
  };

  // ── Description Modules ───────────────────────────────────────────────
  // §9.1 — 5 modules assembled into a paragraph

  const DESC_MODULES = {
    opening: 'Looking for the perfect [AnglePhrase] [ProductType] for [EntityPhrase]? You\'ve found it.',
    audience_fit: 'This [AnglePhrase] coffee mug is designed for [EntityPhrase] who want something that actually reflects who they are.',
    angle_explanation: 'The [AnglePhrase] angle hits exactly what buyers searching for "[PrimaryKeyword]" are looking for.',
    gift_usecase: 'Whether shopping for [OccasionPhrase] or just treating yourself — this mug delivers a thoughtful, meaningful gift they\'ll reach for every morning.',
    closing: 'Made from high-quality ceramic with vibrant, long-lasting print. Microwave and dishwasher safe. 11oz standard size. Ships fast.',
  };

  // ── Slot Definitions ──────────────────────────────────────────────────
  // §4.5 — dynamic slots filled per entity during batch

  const SLOT_KEYS = ['JobTitle', 'RecipientRole', 'Name', 'Angle', 'GiftPhrase', 'Occasion', 'AnglePhrase', 'NicheIdentityPhrase', 'OccasionPhrase'];

  // ── Default Slot Fillers ──────────────────────────────────────────────

  const DEFAULT_GIFT_PHRASES = {
    job_title: ['Funny Office Gift', 'Work Appreciation Gift', 'Coworker Birthday Gift', 'Boss Coffee Gift'],
    name: ['Personalized Birthday Gift', 'Custom Family Gift', 'Thoughtful Gift for Her', 'Unique Keepsake Gift'],
  };

  const DEFAULT_OCCASIONS = {
    job_title: ['Birthday', 'Boss\'s Day', 'Admin Appreciation Day', 'Employee Recognition', 'Office Party'],
    name: ['Birthday', 'Mother\'s Day', 'Christmas', 'Valentine\'s Day', 'Anniversary'],
  };

  const DEFAULT_ANGLE_PHRASES = {
    funny: 'office humor and sarcastic wit',
    appreciation: 'heartfelt appreciation and recognition',
    personalized: 'personalized gifts and custom keepsakes',
    family: 'family bonds and relationship celebration',
    cute: 'cute and charming designs',
    premium: 'quality and premium craftsmanship',
    sarcastic: 'sarcasm and relatable workplace humor',
    balanced: 'thoughtful and well-crafted design',
  };

  // ── Utility: Fill Slots ───────────────────────────────────────────────

  function fillSlots(pattern, slots) {
    let result = pattern;
    for (const [key, value] of Object.entries(slots)) {
      const upper = (value || '').toUpperCase();
      result = result
        .replace(new RegExp(`\\[${key}_UPPER\\]`, 'g'), upper)
        .replace(new RegExp(`\\[${key}\\]`, 'g'), value || '');
    }
    return result.trim();
  }

  // ── Build Slots from Entity ───────────────────────────────────────────

  function buildSlots(entity, config, angle) {
    const mode = config.mode || 'job_title';
    const angleKey = angle?.key || 'balanced';
    const giftPhrases = DEFAULT_GIFT_PHRASES[mode] || DEFAULT_GIFT_PHRASES.job_title;
    const occasions = DEFAULT_OCCASIONS[mode] || DEFAULT_OCCASIONS.job_title;
    const anglePhraseRaw = angle?.label || 'Funny';
    const anglePhrase = DEFAULT_ANGLE_PHRASES[angleKey] || (anglePhraseRaw + ' and niche-relevant design');

    const slots = {
      JobTitle: entity,
      RecipientRole: entity,
      Name: entity,
      Angle: anglePhraseRaw,
      GiftPhrase: giftPhrases[0],
      Occasion: occasions[0],
      AnglePhrase: anglePhrase,
      OccasionPhrase: occasions.slice(0, 2).join(' or '),
      NicheIdentityPhrase: `${entity.toLowerCase()} life and identity`,
      EntityPhrase: entity,
      ProductType: 'coffee mug',
      PrimaryKeyword: config.primaryKeyword || `${entity.toLowerCase()} mug`,
    };
    return slots;
  }

  // ── Build Title from Template Family ─────────────────────────────────

  function buildTitleFromFamily(familyId, slots, variantIndex = 0) {
    const family = TITLE_FAMILIES[familyId];
    if (!family) return fillSlots(`[JobTitle] Coffee Mug - [GiftPhrase]`, slots);
    const pattern = family.patterns[variantIndex % family.patterns.length];
    return fillSlots(pattern, slots);
  }

  // ── Build Bullets from Bucket Templates ──────────────────────────────

  function buildBulletsFromBuckets(entity, slots, angle) {
    const bullets = [];
    for (const bucket of Object.values(BULLET_BUCKETS)) {
      bullets.push(fillSlots(bucket.template, {
        ...slots,
        ENTITY_UPPER: entity.toUpperCase(),
        ANGLE_UPPER: (angle?.label || 'Funny').toUpperCase(),
        OCCASION_UPPER: (slots.Occasion || 'Gift').toUpperCase(),
      }));
    }
    return bullets;
  }

  // ── Build Description from Modules ───────────────────────────────────

  function buildDescriptionFromModules(slots) {
    const parts = Object.values(DESC_MODULES).map(m => fillSlots(m, slots));
    return parts.join('\n\n');
  }

  // ── Get families for a given mode + product ───────────────────────────
  // Backward-compat: if no productType given, filter by mode only (old behavior)
  // New: if productType given, delegate to ProductTemplateSystem first, then fallback to legacy families

  function getFamiliesForMode(mode) {
    return Object.values(TITLE_FAMILIES).filter(f => f.mode === mode || !mode);
  }

  // New API: product-aware family lookup
  function getFamiliesFor(mode, productType) {
    if (typeof ProductTemplateSystem !== 'undefined') {
      const productFamilies = ProductTemplateSystem.getFamiliesFor(mode, productType);
      if (productFamilies.length > 0) return productFamilies;
    }
    // Fallback: legacy mug families filtered by mode
    return Object.values(TITLE_FAMILIES).filter(f => !mode || f.mode === mode);
  }

  // ── Build Backend from keyword list ──────────────────────────────────
  // §10.1 — assemble from unused terms with deduplication

  function buildBackendTerms(backendKws, usedWords) {
    const used = new Set(usedWords || []);
    const terms = backendKws
      .sort((a, b) => (b.backend_score || 0) - (a.backend_score || 0))
      .map(k => k.search_term.toLowerCase())
      .filter(term => term.split(/\s+/).some(w => w.length > 2 && !used.has(w)));

    let result = '';
    for (const term of terms) {
      const candidate = result ? `${result} ${term}` : term;
      if (new TextEncoder().encode(candidate).length <= 249) {
        result = candidate;
        term.split(/\s+/).forEach(w => used.add(w));
      }
    }
    return result;
  }

  // ── Deduplication Check ───────────────────────────────────────────────
  // §12.3 — Jaccard similarity between titles

  function isTitleDuplicate(title1, title2, threshold = 0.75) {
    const words1 = new Set(title1.toLowerCase().split(/\s+/));
    const words2 = new Set(title2.toLowerCase().split(/\s+/));
    const intersection = [...words1].filter(w => words2.has(w)).length;
    const union = new Set([...words1, ...words2]).size;
    return union > 0 && intersection / union >= threshold;
  }

  function flagDuplicates(units) {
    for (let i = 0; i < units.length; i++) {
      units[i]._isDuplicate = false;
      const t1 = units[i].titles?.[0] || '';
      for (let j = 0; j < i; j++) {
        const t2 = units[j].titles?.[0] || '';
        if (isTitleDuplicate(t1, t2)) {
          units[i]._isDuplicate = true;
          break;
        }
      }
    }
    return units;
  }

  // ── Generate ID for listing unit ─────────────────────────────────────

  function makeListingUnitId(mode, entity, index) {
    const slug = entity.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
    return `${mode}_${slug}_${String(index + 1).padStart(3, '0')}`;
  }

  return {
    TITLE_FAMILIES,
    BULLET_BUCKETS,
    DESC_MODULES,
    SLOT_KEYS,
    getFamiliesForMode,
    getFamiliesFor,
    buildSlots,
    buildTitleFromFamily,
    buildBulletsFromBuckets,
    buildDescriptionFromModules,
    buildBackendTerms,
    flagDuplicates,
    makeListingUnitId,
    fillSlots,
  };
})();
