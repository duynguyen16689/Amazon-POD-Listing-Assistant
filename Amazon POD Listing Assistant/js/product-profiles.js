// ========================================
// Product Profiles — Multi-Product Upgrade
// spec §6–§10, §11, §16
// ========================================
// Defines product fit terms, reject terms, backend synonyms,
// and metadata for each supported POD product type.
// This is the authoritative source for product-specific rules.

const ProductProfiles = (() => {

  const PROFILES = {

    // ── Mug ────────────────────────────────────────────────────────────
    mug: {
      id: 'mug',
      label: 'Coffee Mug',
      emoji: '☕',
      scaleModeSupport: ['job_title', 'name'],
      role: 'gift intent · desk use · office humor · short message · daily routine',
      fitTerms: {
        strong: ['mug', 'coffee mug', 'coffee cup', 'tea mug', 'tea cup', 'ceramic mug', 'drinkware'],
        related: ['tumbler', 'travel mug', 'cup', 'beer mug', 'insulated cup', 'glass'],
        competing: [
          'shirt', 't-shirt', 'tshirt', 'tee', 'apparel', 'outfit',
          'poster', 'wall art', 'print', 'canvas', 'art print', 'decor',
          'blanket', 'throw blanket', 'fleece blanket',
          'sticker', 'pillow', 'hat', 'cap', 'socks', 'keychain',
          'water bottle', 'bottle', 'slippers',
        ],
      },
      backendSynonyms: [
        'coffee mug', 'coffee cup', 'office mug', 'ceramic mug',
        'tea mug', 'drinkware gift', 'desk mug',
      ],
      rejectKeywords: ['water bottle', 'tumbler', 'slippers', 'basket'],
      outputConstraints: {
        titleMaxChars: 200,
        bulletCount: 5,
        descriptionWords: [120, 250],
        backendBytes: 249,
      },
    },

    // ── Shirt ───────────────────────────────────────────────────────────
    shirt: {
      id: 'shirt',
      label: 'T-Shirt',
      emoji: '👕',
      scaleModeSupport: ['job_title', 'name'],
      role: 'wearable identity · slogan-based · profession pride · group identity · event use',
      fitTerms: {
        strong: ['shirt', 't shirt', 'tee', 'tshirt', 'apparel', 'outfit', 'gift shirt', 'graphic tee', 't-shirt'],
        related: ['top', 'blouse', 'sweatshirt', 'hoodie', 'tank', 'polo', 'crewneck'],
        competing: [
          'mug', 'coffee mug', 'coffee cup', 'drinkware', 'ceramic',
          'poster', 'wall art', 'print', 'decor', 'canvas', 'art print',
          'blanket', 'throw blanket', 'fleece',
          'pillow', 'hat', 'socks', 'keychain', 'phone case',
        ],
      },
      backendSynonyms: [
        'graphic tee', 't shirt', 'gift shirt', 'funny shirt', 'tshirt gift',
        'unisex tee', 'casual shirt', 'profession shirt',
      ],
      rejectKeywords: ['mug', 'coffee cup', 'poster', 'blanket', 'wall art', 'home decor'],
      outputConstraints: {
        titleMaxChars: 200,
        bulletCount: 5,
        descriptionWords: [120, 250],
        backendBytes: 249,
      },
    },

    // ── Poster ──────────────────────────────────────────────────────────
    poster: {
      id: 'poster',
      label: 'Poster',
      emoji: '🖼️',
      scaleModeSupport: ['job_title', 'name'],
      role: 'wall art · room decor · typography art · motivational · personalized room gift',
      fitTerms: {
        strong: ['poster', 'wall art', 'print', 'decor', 'room decor', 'office decor', 'framed print', 'art print'],
        related: ['canvas', 'wall print', 'motivational poster', 'typography print', 'illustration'],
        competing: [
          'mug', 'coffee mug', 'coffee cup', 'drinkware',
          'shirt', 't-shirt', 'tshirt', 'apparel', 'tee',
          'blanket', 'throw blanket', 'fleece',
          'tumbler', 'bottle', 'kitchenware', 'cup',
        ],
      },
      backendSynonyms: [
        'wall art', 'office decor poster', 'art print', 'room decor print',
        'motivational wall art', 'typography poster', 'framed wall art',
      ],
      rejectKeywords: ['mug', 'shirt', 'blanket', 'tumbler', 'apparel', 'kitchenware'],
      outputConstraints: {
        titleMaxChars: 200,
        bulletCount: 5,
        descriptionWords: [120, 250],
        backendBytes: 249,
      },
    },

    // ── Blanket ─────────────────────────────────────────────────────────
    blanket: {
      id: 'blanket',
      label: 'Blanket',
      emoji: '🛋️',
      scaleModeSupport: ['job_title', 'name'],
      role: 'cozy gift · family gift · comfort · sentimental personalized · seasonal use',
      fitTerms: {
        strong: ['blanket', 'throw blanket', 'fleece blanket', 'cozy blanket', 'personalized blanket', 'gift blanket'],
        related: ['sherpa blanket', 'soft blanket', 'warm blanket', 'comfort blanket', 'woven blanket'],
        competing: [
          'mug', 'coffee mug', 'coffee cup', 'drinkware',
          'shirt', 't-shirt', 'tshirt', 'apparel', 'tee',
          'poster', 'wall art', 'print', 'decor', 'canvas',
          'tumbler', 'bottle', 'pillow', 'bedding',
        ],
      },
      backendSynonyms: [
        'throw blanket', 'cozy blanket', 'personalized blanket', 'fleece blanket',
        'gift blanket', 'soft blanket', 'warm blanket',
      ],
      rejectKeywords: ['mug', 'poster', 'shirt', 'wall art', 'apparel', 'cup', 'office desk item'],
      outputConstraints: {
        titleMaxChars: 200,
        bulletCount: 5,
        descriptionWords: [120, 250],
        backendBytes: 249,
      },
    },
  };

  // ── Public API ────────────────────────────────────────────────────────

  function getProfile(productType) {
    return PROFILES[productType] || PROFILES.mug;
  }

  function getAllProfiles() {
    return Object.values(PROFILES);
  }

  function getProductTypes() {
    return Object.keys(PROFILES);
  }

  /**
   * Returns product-specific fit score modifier (-0.5 to +0.3)
   * Used by relevance.js to calculate Product Type Fit component.
   */
  function getProductFitModifier(searchTerm, productType) {
    const t = (searchTerm || '').toLowerCase();
    const profile = PROFILES[productType] || PROFILES.mug;
    const { fitTerms } = profile;

    if (fitTerms.strong.some(kw => t.includes(kw)))    return +0.30;
    if (fitTerms.related.some(kw => t.includes(kw)))   return +0.10;
    if (fitTerms.competing.some(kw => t.includes(kw))) return -0.50;
    return 0; // neutral
  }

  /**
   * Returns true if this term should be hard-penalized for the product
   * @param {string} searchTerm
   * @param {string} productType
   */
  function isProductReject(searchTerm, productType) {
    const t = (searchTerm || '').toLowerCase();
    const profile = PROFILES[productType] || PROFILES.mug;
    return profile.fitTerms.competing.some(kw => t.includes(kw));
  }

  /**
   * Get backend synonyms appropriate for this product (for assembly)
   */
  function getBackendSynonyms(productType) {
    return (PROFILES[productType] || PROFILES.mug).backendSynonyms || [];
  }

  /**
   * Product fit tier label for UI display
   */
  function getFitTier(searchTerm, productType) {
    const mod = getProductFitModifier(searchTerm, productType);
    if (mod >= 0.30) return 'strong';
    if (mod >= 0.10) return 'related';
    if (mod <= -0.50) return 'competing';
    return 'neutral';
  }

  return {
    getProfile,
    getAllProfiles,
    getProductTypes,
    getProductFitModifier,
    isProductReject,
    getBackendSynonyms,
    getFitTier,
    PROFILES,
  };
})();
