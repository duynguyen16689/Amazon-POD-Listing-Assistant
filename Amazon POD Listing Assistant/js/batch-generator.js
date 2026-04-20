// ========================================
// Batch Generator — Scale Upgrade §11–§12
// ========================================
// Orchestrates batch listing generation:
//   - Loops over entity list (job titles or names)
//   - Builds listing units from template + keyword map + AI rewrite
//   - Deduplication control per §12.3
//   - Each unit is fully traceable (mode, template, entity, keywords)

const BatchGenerator = (() => {

  // ── Main batch entry point ────────────────────────────────────────────
  // config = { mode, customerNeed, templateFamilyId, numVariations, useAI }
  // scoredKeywords = from AppState
  // angles = from AppState.detectedAngles
  // onProgress(done, total) = callback

  async function generateBatch(entityList, config, scoredKeywords, angles, onProgress) {
    const units = [];
    const total = entityList.length * (config.numVariations || 1);
    let done = 0;

    const titleKws  = scoredKeywords.filter(k => k.role === 'title').sort((a, b) => b.title_score - a.title_score);
    const bulletKws = scoredKeywords.filter(k => k.role === 'bullet').sort((a, b) => b.bullet_score - a.bullet_score);
    const backendKws = scoredKeywords.filter(k => k.role === 'backend');
    const primaryAngle = angles?.primary || null;

    // ── §15 Template-first: 1 GPT call per template group ──
    let quoteTemplates = [];
    if (config.useAI && typeof QuoteEngine !== 'undefined' && typeof GptClient !== 'undefined' && GptClient.hasApiKey()) {
      try {
        const groupConfig = {
          mode: config.mode || 'job_title',
          productType: config.productType || 'mug',
          angle: primaryAngle?.label || config.customerNeed || 'funny',
          tone: config.toneOfVoice || 'playful',
          niche: config.customerNeed || '',
        };
        quoteTemplates = await QuoteEngine.generateQuoteTemplatesGPT(groupConfig);
      } catch (err) {
        console.warn(`[BatchGenerator] Quote template GPT failed: ${err.message}`);
        quoteTemplates = [];
      }
    }

    for (const entity of entityList) {
      const entityTrimmed = entity.trim();
      if (!entityTrimmed) continue;

      for (let v = 0; v < (config.numVariations || 1); v++) {
        // ── Trademark-aware retry loop ──────────────────────────────
        const MAX_TM_RETRIES = 2;
        let tmAvoidNote = '';
        let tmAttempt   = 0;
        let unit;

        do {
          if (tmAttempt > 0) {
            console.warn(`[BatchGenerator] Trademark retry ${tmAttempt}/${MAX_TM_RETRIES} cho "${entityTrimmed}"`);
            await delay(2000);
          }

          unit = await buildListingUnit(
            entityTrimmed,
            config,
            { titleKws, bulletKws, backendKws },
            primaryAngle,
            v,
            units.length,
            quoteTemplates,
            tmAvoidNote
          );

          // Trademark check
          if (typeof TrademarkChecker !== 'undefined' && TrademarkChecker.isLoaded()) {
            const tmCheck = TrademarkChecker.checkBundle({
              title:       unit.titles?.[0] || '',
              bullets:     unit.bullets     || [],
              description: unit.description || '',
              quote:       unit.quote       || '',
              searchTerms: unit.backend_terms || '',
            });

            if (tmCheck.hasViolations) {
              const logMsg = TrademarkChecker.formatViolationLog(tmCheck);
              console.warn(`[BatchGenerator] Trademark vi phạm cho "${entityTrimmed}" (attempt ${tmAttempt + 1}): ${logMsg}`);

              if (tmAttempt < MAX_TM_RETRIES && config.useAI) {
                tmAvoidNote = TrademarkChecker.buildAvoidanceNote(tmCheck);
                tmAttempt++;
                continue; // retry
              }

              // Hết retry hoặc không có AI — đánh dấu unit
              unit.trademarkViolations    = tmCheck.violations;
              unit.hasTrademarkViolation  = true;
              console.warn(`[BatchGenerator] "${entityTrimmed}" vẫn vi phạm sau ${tmAttempt + 1} lần thử.`);
            }
          }
          break; // no violation or check not available
        } while (tmAttempt <= MAX_TM_RETRIES);
        // ── End trademark retry loop ───────────────────────────────

        units.push(unit);
        done++;

        // Determine status for UI logging
        let status = 'template';
        if (config.useAI && unit.aiGenerated) status = 'ai_success';
        else if (config.useAI && !unit.aiGenerated) status = 'ai_fallback';

        if (onProgress) onProgress(done, total, entityTrimmed, status);

        // Courtesy delay between AI calls
        if (config.useAI && done < total) {
          await delay(500);
        }
      }
    }

    // Flag duplicates
    TemplateSystem.flagDuplicates(units);
    return units;
  }

  // ── Build a single listing unit ───────────────────────────────────────

  async function buildListingUnit(entity, config, kwSets, angle, variantIndex, unitIndex, quoteTemplates = [], trademarkAvoidNote = '') {
    const mode        = config.mode || 'job_title';
    const productType = config.productType || 'mug';
    const familyId    = config.templateFamilyId || getDefaultFamily(mode, productType);
    const customerNeed = config.customerNeed || '';
    const primaryKw   = kwSets.titleKws[0]?.search_term || '';
    const secondaryKw = kwSets.titleKws[1]?.search_term || '';

    const slots = TemplateSystem.buildSlots(entity, {
      mode,
      primaryKeyword: primaryKw,
    }, angle);

    // Build 1 title via ProductTemplateSystem (product-aware) or legacy
    let titles = [];
    if (typeof ProductTemplateSystem !== 'undefined' && ProductTemplateSystem.FAMILIES[familyId]) {
      const allTitles = ProductTemplateSystem.buildTitles(familyId, slots);
      titles = [allTitles[0] || allTitles[variantIndex % allTitles.length]];
    } else {
      titles = [TemplateSystem.buildTitleFromFamily(familyId, slots, variantIndex)];
    }

    // Build bullets — product-specific when available
    let bullets;
    if (typeof ProductTemplateSystem !== 'undefined') {
      const productSlots = { ...slots,
        AnglePhrase: angle?.label || 'thoughtful',
        OccasionPhrase: slots.OccasionPhrase || 'any occasion',
        EntityPhrase: entity
      };
      bullets = ProductTemplateSystem.buildBullets(entity, productType, productSlots, angle);
    } else {
      bullets = TemplateSystem.buildBulletsFromBuckets(entity, slots, angle);
    }

    // Build description — product-specific when available
    let description;
    if (typeof ProductTemplateSystem !== 'undefined') {
      const descSlots = { ...slots, AnglePhrase: angle?.label || 'thoughtful', OccasionPhrase: slots.OccasionPhrase || 'gifting', EntityPhrase: entity, PrimaryKeyword: primaryKw };
      description = ProductTemplateSystem.buildDescription(productType, descSlots);
    } else {
      description = TemplateSystem.buildDescriptionFromModules(slots);
    }

    // Build backend — filter synonyms by product type
    const usedWords = [];
    titles[0].split(/\s+/).forEach(w => usedWords.push(w.toLowerCase()));
    bullets.forEach(b => b.split(/\s+/).forEach(w => usedWords.push(w.toLowerCase())));
    let backend = TemplateSystem.buildBackendTerms(kwSets.backendKws, usedWords);

    // Append product-specific backend synonyms
    if (typeof ProductProfiles !== 'undefined') {
      const synonyms = ProductProfiles.getBackendSynonyms(productType);
      const synStr = synonyms.filter(s => !backend.includes(s)).slice(0, 3).join(' ');
      const combined = (backend + ' ' + synStr).trim();
      if (new TextEncoder().encode(combined).length <= 249) backend = combined;
    }

    // ── §15 Resolve quote from templates ──
    let quote = '';
    let imagePrompt = '';
    if (quoteTemplates.length > 0 && typeof QuoteEngine !== 'undefined') {
      // Pick quote template: rotate through templates based on variantIndex
      const templateIdx = (unitIndex + variantIndex) % quoteTemplates.length;
      const quoteTemplate = quoteTemplates[templateIdx];
      quote = QuoteEngine.resolveQuoteTemplate(quoteTemplate, entity);

      // Build image prompt from resolved quote
      if (typeof PromptBuilder !== 'undefined') {
        const style = _getStyleForUnit(config, angle);
        if (style) {
          imagePrompt = PromptBuilder.buildMainPrompt(quote, style, {
            product_type: productType,
            background: 'white',
            layout_preference: 'centered',
          });
        }
      }
    }

    // Resolve family label (ProductTemplateSystem or legacy)
    const familyLabel = ProductTemplateSystem?.FAMILIES?.[familyId]?.label
      || TemplateSystem.TITLE_FAMILIES[familyId]?.label
      || familyId;

    const unit = {
      listing_unit_id: TemplateSystem.makeListingUnitId(mode, entity, unitIndex),
      mode,
      product_type:      productType,
      product_profile_id: productType,
      customer_need: customerNeed,
      entity_value: entity,
      primary_angle: angle?.label || 'balanced',
      template_family: familyId,
      template_family_label: familyLabel,
      primary_title_keyword: primaryKw,
      secondary_title_keyword: secondaryKw,
      bullet_keywords: kwSets.bulletKws.slice(0, 5).map(k => k.search_term),
      variant_index: variantIndex,
      titles,
      bullets,
      description,
      backend_terms: backend,
      quote,
      image_prompt: imagePrompt,
      aiGenerated: false,
      _isDuplicate: false,
    };

    // If AI enabled and key present — rewrite with template-aware prompt
    if (config.useAI && typeof AiGenerator !== 'undefined' && typeof GptClient !== 'undefined' && GptClient.hasApiKey()) {
      try {
        // Pass trademark avoidance note via config (picked up in generateBatchListing)
        const configWithTm = trademarkAvoidNote
          ? { ...config, _trademarkAvoidNote: trademarkAvoidNote }
          : config;
        const aiUnit = await AiGenerator.generateBatchListing(entity, configWithTm, kwSets, angle, unit, quote);
        return { ...unit, ...aiUnit, aiGenerated: true };
      } catch (err) {
        console.warn(`AI batch generation failed for "${entity}": ${err.message}. Falling back to template.`);
      }
    }

    return unit;
  }

  // ── Get style for quote image prompt ──
  function _getStyleForUnit(config, angle) {
    if (typeof StyleLibrary === 'undefined') return null;
    try {
      if (config.selectedStyleId) return StyleLibrary.getById(config.selectedStyleId);
      return StyleLibrary.autoSelectStyle?.(angle?.label || 'funny', config.productType || 'mug')
        || StyleLibrary.getRandomStyle?.(angle?.label || '')
        || null;
    } catch (_) { return null; }
  }

  // ── Default template family per mode + product ────────────────────────

  function getDefaultFamily(mode, productType) {
    if (typeof ProductTemplateSystem !== 'undefined') {
      return ProductTemplateSystem.getDefaultFamilyId(mode, productType || 'mug');
    }
    return mode === 'name' ? 'personalized_family_v1' : 'office_humor_v1';
  }

  // ── Parse entity list from raw text ──────────────────────────────────

  function parseEntityList(rawText) {
    return rawText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && line.length < 80)
      .filter((line, idx, arr) => arr.indexOf(line) === idx); // dedupe input
  }

  // ── Utility ───────────────────────────────────────────────────────────

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  return {
    generateBatch,
    parseEntityList,
  };
})();
