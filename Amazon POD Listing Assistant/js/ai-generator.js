// ========================================
// AI Keyword Advisor & Listing Generator
// ========================================

const AiGenerator = (() => {

  // ── System prompt ──────────────────────────────────────────────────
  const SYSTEM_PROMPT = `You are an expert Amazon listing optimizer for Print-on-Demand (POD) products.

Your job:
1. Analyze keyword data from Amazon Product Opportunity Explorer (POE) reports.
2. Strategically select and place keywords to maximize search visibility and conversion.
3. Generate optimized Amazon listings based on the data.

Rules:
- Always return valid JSON with the exact keys specified.
- All content must be in English.
- Titles must be SEO-optimized for Amazon A9 algorithm.
- Bullet points must follow feature-benefit format.
- Backend search terms must NOT repeat words already in the title or bullets.
- Description should be natural, engaging, and keyword-rich.
- Keep a ${'{tone}'} tone throughout.

Amazon POD Title Best Practices:
- Put the most important search keywords at the beginning.
- Include: product type, audience/recipient, occasion, design theme.
- Use title case. Do NOT use all caps.
- Maximum character limit will be specified.

Amazon Bullet Point Best Practices:
- Start each bullet with a CAPS keyword phrase or emoji + keyword.
- Follow with a benefit statement.
- Address: who it's for, occasions, product quality, design uniqueness, emotional appeal.
- Each bullet should target different keyword clusters.

Backend Search Terms:
- Max 249 bytes total.
- Single words separated by spaces (no commas, no quotes).
- Do NOT repeat words from title, bullets, or description.
- Include misspellings, synonyms, Spanish/alternate language terms if relevant.`;

  // ── User prompt template (spec §17.2) ───────────────────────────────
  const USER_PROMPT_TEMPLATE = `Analyze these keyword data and generate an optimized Amazon listing.

## Product Configuration
- Product Type: {productType} (Coffee Mug)
- Data Mode: {dataMode}
- Preferred Angles: {preferredAngles}
- Tone: {tone}
- Max Title Length: {maxTitleLength} characters
- Number of Title Drafts: {numDrafts}
- Generate Bullets: {generateBullets}
- Generate Description: {generateDescription}

## Detected Angles from Data
Primary Angle: {primaryAngle}
Secondary Angle: {secondaryAngle}

## Mode-Specific Context
{modeContext}

## Keyword Data (sorted by relevance score)

### Title-Priority Keywords (highest impact):
{titleKeywords}

### Bullet-Priority Keywords:
{bulletKeywords}

### Description-Support Keywords:
{descKeywords}

### Backend Candidates (unused terms):
{backendKeywords}

## Competitive Evidence (Top Clicked Product Titles)
These are product titles that received the most clicks from buyers in this niche.
Use them to understand marketplace patterns, NOT as keyword sources:
{topClickedEvidence}

## Tasks

1. **Analyze** the keyword data above. Consider search volume, click share, conversion rate, and relevance.

2. **Generate {numDrafts} title drafts**. Each title must:
   - Be under {maxTitleLength} characters
   - Front-load the highest-value keywords
   - Include product type, audience, and angle
   - Each draft should vary in keyword order and focus

3. **Generate 5 bullet points** (if enabled). Each bullet must:
   - Start with an emoji + key phrase in caps or bold concept
   - Cover: audience fit, occasions, design theme, product quality, emotional hook
   - Distribute keywords across bullets (don't cluster)

4. **Generate a product description** (if enabled). Must:
   - Be 150-300 words
   - Weave keywords naturally
   - Include a call-to-action
   - Cover product features, use cases, and emotional benefits

5. **Generate backend search terms**. Must:
   - Be under 249 bytes total
   - Only include words NOT already in titles, bullets, or description
   - Include synonyms, alternate phrasings, related terms

6. **Explain your keyword strategy** — why you chose these keywords for each position.

Return JSON with these exact keys:
{
  "titles": ["title1", "title2", ...],
  "bullets": ["bullet1", "bullet2", "bullet3", "bullet4", "bullet5"],
  "description": "full description text",
  "backend": "space separated backend terms",
  "keyword_strategy": {
    "title": "explanation of title keyword choices",
    "bullets": "explanation of bullet keyword distribution",
    "description": "explanation of description keyword usage",
    "backend": "explanation of backend term selection",
    "angle": "explanation of how the detected angle influenced the listing"
  }
}`;

  // ── Build keyword summary for prompt ───────────────────────────────
  function formatKeywords(keywords, maxCount = 20) {
    if (!keywords || keywords.length === 0) return '(none)';
    return keywords.slice(0, maxCount).map(k => {
      const parts = [`"${k.search_term}"`];
      if (k.search_volume) parts.push(`vol:${k.search_volume}`);
      if (k.click_share) parts.push(`clicks:${(k.click_share * 100).toFixed(1)}%`);
      if (k.search_conversion) parts.push(`conv:${(k.search_conversion * 100).toFixed(1)}%`);
      if (k.relevance) parts.push(`rel:${k.relevance.toFixed(2)}`);
      if (k.title_score) parts.push(`tscore:${k.title_score.toFixed(2)}`);
      return `- ${parts.join(', ')}`;
    }).join('\n');
  }

  // ── Main generation function ───────────────────────────────────────
  async function generateListings(scoredKeywords, project, angles) {
    const titleKws = scoredKeywords
      .filter(k => k.role === 'title')
      .sort((a, b) => b.title_score - a.title_score);
    const bulletKws = scoredKeywords
      .filter(k => k.role === 'bullet')
      .sort((a, b) => b.bullet_score - a.bullet_score);
    const descKws = scoredKeywords
      .filter(k => k.role === 'description')
      .sort((a, b) => b.general_score - a.general_score);
    const backendKws = scoredKeywords
      .filter(k => k.role === 'backend')
      .sort((a, b) => b.backend_score - a.backend_score);

    const modeLabels = {
      job_title: 'Job Title Mode — focus on profession, workplace, office humor, career identity',
      name: 'Name Mode — focus on personalization, recipient, family role, relationship gift',
      mixed: 'Mixed Mode — balanced between job title and name/recipient contexts',
    };
    const modeContext = modeLabels[project.dataMode] || modeLabels.mixed;

    // Collect top clicked product titles for competitive evidence (spec §13)
    const topClickedTitles = [];
    const seenTitles = new Set();
    for (const kw of scoredKeywords.slice(0, 50)) {
      for (const field of ['top_clicked_1', 'top_clicked_2', 'top_clicked_3']) {
        const title = kw[field];
        if (title && typeof title === 'string' && title.length > 3 && !seenTitles.has(title)) {
          seenTitles.add(title);
          topClickedTitles.push(title);
          if (topClickedTitles.length >= 10) break;
        }
      }
      if (topClickedTitles.length >= 10) break;
    }
    const topClickedEvidence = topClickedTitles.length > 0
      ? topClickedTitles.map((t, i) => `${i + 1}. "${t}"`).join('\n')
      : '(no top clicked product data available)';

    const systemPrompt = SYSTEM_PROMPT.replace('{tone}', project.tone || 'balanced');

    const userContent = USER_PROMPT_TEMPLATE
      .replace('{productType}', project.productType || 'mug')
      .replace('{dataMode}', modeContext)
      .replace('{preferredAngles}', (project.preferredAngles || []).join(', ') || 'auto-detect')
      .replace('{tone}', project.tone || 'balanced')
      .replace(/\{maxTitleLength\}/g, String(project.maxTitleLength || 200))
      .replace(/\{numDrafts\}/g, String(project.numDrafts || 3))
      .replace('{generateBullets}', project.generateBullets ? 'Yes' : 'No')
      .replace('{generateDescription}', project.generateDescription ? 'Yes' : 'No')
      .replace('{primaryAngle}', angles.primary
        ? `${angles.primary.label} (${angles.primary.count} signals — top terms: ${angles.primary.terms.slice(0, 5).join(', ')})`
        : 'Not detected')
      .replace('{secondaryAngle}', angles.secondary
        ? `${angles.secondary.label} (${angles.secondary.count} signals)`
        : 'Not detected')
      .replace('{modeContext}', modeContext)
      .replace('{titleKeywords}', formatKeywords(titleKws, 25))
      .replace('{bulletKeywords}', formatKeywords(bulletKws, 20))
      .replace('{descKeywords}', formatKeywords(descKws, 15))
      .replace('{backendKeywords}', formatKeywords(backendKws, 15))
      .replace('{topClickedEvidence}', topClickedEvidence);

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userContent },
    ];

    const result = await GptClient.callGpt(messages, 6000);

    // ── Validate & normalize response ──────────────────────────────
    const titles = Array.isArray(result.titles) ? result.titles : [];
    const bullets = Array.isArray(result.bullets) ? result.bullets : [];
    const description = typeof result.description === 'string' ? result.description : '';
    const backend = typeof result.backend === 'string' ? result.backend : '';

    // Ensure backend is within 249 bytes
    let backendClean = backend;
    while (new TextEncoder().encode(backendClean).length > 249) {
      const words = backendClean.split(' ');
      words.pop();
      backendClean = words.join(' ');
    }

    // Build explanations from AI strategy
    const strategy = result.keyword_strategy || {};
    const explanations = {
      title: {
        label: '🤖 AI Title Strategy',
        text: strategy.title || `Selected ${titleKws.length} high-value keywords for title placement.`,
      },
      bullets: {
        label: '🤖 AI Bullet Strategy',
        text: strategy.bullets || `Distributed keywords across 5 bullets for maximum coverage.`,
      },
      description: {
        label: '🤖 AI Description Strategy',
        text: strategy.description || `Wove keywords naturally into the product description.`,
      },
      backend: {
        label: '🤖 AI Backend Strategy',
        text: strategy.backend || `Selected unused terms and synonyms for backend coverage.`,
      },
      angle: {
        label: '🎯 Angle Analysis',
        text: strategy.angle || (angles.primary
          ? `Primary angle: ${angles.primary.label}. ${angles.secondary ? `Secondary: ${angles.secondary.label}.` : ''}`
          : 'No clear angle detected.'),
      },
    };

    return {
      titles,
      bullets,
      description,
      backend: backendClean,
      explanations,
      keywordsUsed: {
        title: titleKws.map(k => k.search_term),
        bullet: bulletKws.map(k => k.search_term),
        description: descKws.map(k => k.search_term),
        backend: backendKws.map(k => k.search_term),
      },
      aiGenerated: true,
    };
  }

  // ── Niche Assessment function ──────────────────────────────────────
  async function analyzeNicheInsights(scoredKeywords, angles, project) {
    const topByVolume = [...scoredKeywords]
      .sort((a, b) => (b.search_volume || 0) - (a.search_volume || 0))
      .slice(0, 30);

    const topByConv = [...scoredKeywords]
      .filter(k => k.search_conversion > 0)
      .sort((a, b) => (b.search_conversion || 0) - (a.search_conversion || 0))
      .slice(0, 10);

    const totalVolume = scoredKeywords.reduce((s, k) => s + (k.search_volume || 0), 0);
    const avgConv = scoredKeywords.length > 0
      ? (scoredKeywords.reduce((s, k) => s + (k.search_conversion || 0), 0) / scoredKeywords.length)
      : 0;

    const kwSummary = topByVolume.map(k => {
      const parts = [`"${k.search_term}"`];
      if (k.search_volume) parts.push(`vol:${k.search_volume}`);
      if (k.click_share) parts.push(`clicks:${(k.click_share * 100).toFixed(1)}%`);
      if (k.search_conversion) parts.push(`conv:${(k.search_conversion * 100).toFixed(1)}%`);
      return `- ${parts.join(', ')}`;
    }).join('\n');

    const highConvSummary = topByConv.length > 0
      ? topByConv.map(k => `"${k.search_term}" (conv:${(k.search_conversion * 100).toFixed(1)}%)`).join(', ')
      : '(không có)';

    const anglesText = (angles.allRanked || []).slice(0, 4)
      .map(a => `${a.emoji}${a.label}: ${a.count} tín hiệu (ví dụ: ${a.terms.slice(0, 3).join(', ')})`)
      .join('\n');

    const systemPrompt = `Bạn là chuyên gia phân tích dữ liệu thị trường Amazon cho sản phẩm Print-on-Demand (POD).
Nhiệm vụ của bạn là đọc số liệu từ khóa Amazon POE và đưa ra nhận xét NGẮN GỌN, THỰC TẾ bằng TIẾNG VIỆT.

Nguyên tắc:
- Trả lời hoàn toàn bằng tiếng Việt, ngắn gọn, đi thẳng vào vấn đề.
- Mỗi mục không quá 3 câu.
- Luôn trả về JSON hợp lệ với đúng 3 key được yêu cầu.`;

    const userPrompt = `Phân tích dữ liệu ngách Amazon sau và đưa ra nhận xét json bằng tiếng Việt:

## Sản phẩm
- Loại: ${project.productType || 'Mug'}
- Đối tượng: ${(project.targetAudience || []).join(', ') || 'chưa xác định'}

## Tổng quan số liệu
- Tổng từ khóa phân tích: ${scoredKeywords.length}
- Tổng search volume: ${totalVolume.toLocaleString()}
- Conversion rate trung bình: ${(avgConv * 100).toFixed(2)}%

## Top 30 từ khóa theo volume:
${kwSummary}

## Top từ khóa có conversion cao nhất:
${highConvSummary}

## Angles (ngách) được phát hiện:
${anglesText || 'Chưa phát hiện angle rõ ràng'}

Hãy trả về một JSON với 3 khóa sau (viết bằng tiếng Việt):
{
  "demand": "Nhận xét về quy mô và sức mua của thị trường này (dựa trên volume và click share). Ngách này cạnh tranh cao hay thấp? Khách đang tìm gì nhiều nhất?",
  "angle": "Đánh giá xem angle nào đang 'ăn' nhất và tại sao dựa trên dữ liệu. AI có suggest thêm angle nào tiềm năng nhưng ít cạnh tranh hơn không?",
  "warnings": "Cảnh báo về các từ khóa dễ vi phạm trademark, từ khóa volume cao nhưng conversion thấp (rủi ro khi chạy ads), hoặc nếu không có cảnh báo thì đưa 1 lời khuyên chiến lược ngắn."
}`;

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];

    const result = await GptClient.callGpt(messages, 2000);

    return {
      demand: result.demand || 'Không có nhận xét về nhu cầu.',
      angle: result.angle || 'Không có nhận xét về angle.',
      warnings: result.warnings || 'Không có cảnh báo đặc biệt.',
    };
  }

  // ── Batch Listing Generator (Scale Upgrade §14) ────────────────────
  // AI rewrites template-filled content — constrained to keyword shortlist
  // entity = job title or name string
  // config = { mode, customerNeed, templateFamilyId, useAI }
  // kwSets = { titleKws, bulletKws, backendKws }
  // angle = detected primary angle
  // templateUnit = pre-built template unit from BatchGenerator

  async function generateBatchListing(entity, config, kwSets, angle, templateUnit, quote = '') {
    const mode        = config.mode || 'job_title';
    const productType = config.productType || templateUnit.product_type || 'mug';
    const familyLabel = templateUnit.template_family_label || templateUnit.template_family;
    const primaryKw   = kwSets.titleKws[0]?.search_term || '';
    const secondaryKw = kwSets.titleKws[1]?.search_term || '';
    const angleLabel  = angle?.label || 'balanced';
    const modeDesc    = mode === 'job_title'
      ? 'Job Title Mode — profession, workplace, office humor, career identity'
      : 'Name Mode — personalization, recipient, family role, relationship gift';

    // Product-specific language constraints (spec §20)
    const productConstraints = {
      mug:     { label: 'Coffee Mug', forbidden: ['shirt', 'wear', 'apparel', 'wall art', 'poster', 'blanket'], required: ['mug', 'coffee', 'cup'] },
      shirt:   { label: 'T-Shirt', forbidden: ['mug', 'coffee', 'cup', 'drinkware', 'wall art', 'poster', 'blanket', 'cozy'], required: ['shirt', 'tee', 'wear'] },
      poster:  { label: 'Poster / Wall Art', forbidden: ['mug', 'coffee', 'cup', 'shirt', 'wear', 'blanket', 'cozy', 'drinkware'], required: ['wall art', 'print', 'decor'] },
      blanket: { label: 'Throw Blanket', forbidden: ['mug', 'coffee', 'shirt', 'wear', 'wall art', 'poster', 'apparel'], required: ['blanket', 'cozy', 'soft', 'comfort'] },
    };
    const pc = productConstraints[productType] || productConstraints.mug;

    // Build template patterns reference
    const productFamilies = typeof ProductTemplateSystem !== 'undefined'
      ? ProductTemplateSystem.FAMILIES[config.templateFamilyId || templateUnit.template_family]
      : null;
    const legacyFamily = TemplateSystem.TITLE_FAMILIES[config.templateFamilyId || templateUnit.template_family];
    const patternsRef = (productFamilies?.patterns || legacyFamily?.patterns || [])
      .map((p, i) => `  ${i+1}. ${p}`).join('\n');

    const bulletKwList  = kwSets.bulletKws.slice(0, 8).map(k => `"${k.search_term}"`).join(', ');

    // §15.1 Quote is supplementary context ONLY — does not override keyword strategy
    const quoteContext = quote
      ? `\n## Design Quote (for description tone — do NOT put this in the title)\nQuote: "${quote}"\nUse this quote's tone to inform the description and bullets, but keep the PRIMARY KEYWORD "${primaryKw}" as the SEO anchor in the title.`
      : '';

    const systemPrompt = `You are an Amazon POD listing specialist for **${pc.label}** products.

CONSTRAINTS:
- Product: ${pc.label}
- FORBIDDEN wording: ${pc.forbidden.join(', ')}
- REQUIRED in title: at least one of [${pc.required.join(', ')}]
- Keep PRIMARY KEYWORD "${primaryKw}" in the title.
- Use ONLY keywords from the provided lists.
- All content in English. Return valid JSON only.`;

    const userPrompt = `Rewrite this ${pc.label} listing for entity "${entity}" (${modeDesc}).
Niche: "${config.customerNeed || productType}" | Angle: ${angleLabel}

## Keywords (use ONLY these)
Title: "${primaryKw}", "${secondaryKw}"
Bullets: ${bulletKwList}
${quoteContext}

## Template to rewrite (make more natural, keep ${pc.label} wording)
Title: ${(templateUnit.titles || [])[0] || ''}

Bullets:
${(templateUnit.bullets || []).map((b, i) => `${i+1}. ${b}`).join('\n')}

Description:
${templateUnit.description || ''}

## Output Rules
- 1 title: natural, SEO-optimized, under 200 chars, must contain "${primaryKw}"
- 5 bullets: feature-benefit format, product-appropriate language
- Description: 120-200 words, engaging${quote ? `, mention the design quote "${quote}" naturally` : ''}

Return JSON:
{
  "title": "single best title",
  "bullets": ["b1", "b2", "b3", "b4", "b5"],
  "description": "full description"
}`;
    // Append trademark avoidance note if this is a retry (passed via config._trademarkAvoidNote)
    const finalUserPrompt = userPrompt + (config._trademarkAvoidNote || '');

    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: finalUserPrompt },
    ];


    const result = await GptClient.callGpt(messages, 1500);

    // Handle single title (new) or array (legacy)
    let titles;
    if (typeof result.title === 'string' && result.title.length > 5) {
      titles = [result.title];
    } else if (Array.isArray(result.titles) && result.titles.length > 0) {
      titles = [result.titles[0]];
    } else {
      titles = [templateUnit.titles[0]];
    }

    const bullets     = Array.isArray(result.bullets) && result.bullets.length === 5 ? result.bullets : templateUnit.bullets;
    const description = typeof result.description === 'string' && result.description.length > 20 ? result.description : templateUnit.description;

    // Always use template-built backend (from Analysis keywords — already product-relevant)
    return { titles, bullets, description, backend_terms: templateUnit.backend_terms };
  }

  return { generateListings, analyzeNicheInsights, generateBatchListing };
})();
