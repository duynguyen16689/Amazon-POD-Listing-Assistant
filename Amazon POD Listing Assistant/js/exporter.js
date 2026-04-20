// ========================================
// Exporter — CSV, XLSX, JSON, Markdown
// ========================================

const Exporter = (() => {

  function exportData(format, data) {
    const { listings, scoredKeywords, rejectedKeywords, angles, project } = data;

    switch (format) {
      case 'csv': return exportCSV(listings, scoredKeywords, rejectedKeywords, project);
      case 'xlsx': return exportXLSX(listings, scoredKeywords, rejectedKeywords, project);
      case 'json': return exportJSON(data);
      case 'markdown': return exportMarkdown(listings, scoredKeywords, rejectedKeywords, angles, project);
      default: return exportCSV(listings, scoredKeywords, rejectedKeywords, project);
    }
  }

  function exportCSV(listings, scoredKeywords, rejectedKeywords, project) {
    const rows = [
      ['Section', 'Content'],
      ['Project', project.name || 'Untitled'],
      ['Product Type', project.productType],
      ['Target Audience', (project.targetAudience || []).join(', ')],
      [''],
    ];

    // Titles
    listings.titles.forEach((t, i) => {
      rows.push([`Title Draft ${i + 1}`, t]);
    });
    rows.push(['']);

    // Bullets
    listings.bullets.forEach((b, i) => {
      rows.push([`Bullet ${i + 1}`, b]);
    });
    rows.push(['']);

    rows.push(['Description', listings.description]);
    rows.push(['Backend Search Terms', listings.backend]);
    rows.push(['']);

    // Keyword table
    rows.push(['--- Keyword Scoring ---']);
    rows.push(['Search Term', 'Role', 'Relevance', 'Title Score', 'Bullet Score', 'Backend Score', 'Volume', 'Click Share', 'Conversion']);
    for (const kw of scoredKeywords) {
      rows.push([
        kw.search_term, kw.role, kw.relevance,
        kw.title_score, kw.bullet_score, kw.backend_score,
        kw.search_volume || '', kw.click_share || '', kw.search_conversion || '',
      ]);
    }

    const csvContent = rows.map(r => r.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(csvContent, `${project.name || 'listing'}_export.csv`, 'text/csv');
  }

  function exportXLSX(listings, scoredKeywords, rejectedKeywords, project) {
    const wb = XLSX.utils.book_new();

    // Listing sheet
    const listingData = [];
    listingData.push(['Section', 'Content']);
    listings.titles.forEach((t, i) => listingData.push([`Title Draft ${i + 1}`, t]));
    listings.bullets.forEach((b, i) => listingData.push([`Bullet ${i + 1}`, b]));
    listingData.push(['Description', listings.description]);
    listingData.push(['Backend Search Terms', listings.backend]);

    const ws1 = XLSX.utils.aoa_to_sheet(listingData);
    ws1['!cols'] = [{ wch: 20 }, { wch: 100 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Listing');

    // Keywords sheet
    const kwData = [['Search Term', 'Role', 'Relevance', 'Title Score', 'Bullet Score', 'Backend Score', 'Volume', 'Click Share', 'Conversion']];
    for (const kw of scoredKeywords) {
      kwData.push([kw.search_term, kw.role, kw.relevance, kw.title_score, kw.bullet_score, kw.backend_score, kw.search_volume, kw.click_share, kw.search_conversion]);
    }
    const ws2 = XLSX.utils.aoa_to_sheet(kwData);
    XLSX.utils.book_append_sheet(wb, ws2, 'Keywords');

    // Rejected sheet
    if (rejectedKeywords.length > 0) {
      const rejData = [['Search Term', 'Reason', 'Relevance']];
      for (const kw of rejectedKeywords) {
        rejData.push([kw.search_term, kw.reason, kw.relevance]);
      }
      const ws3 = XLSX.utils.aoa_to_sheet(rejData);
      XLSX.utils.book_append_sheet(wb, ws3, 'Rejected');
    }

    const xlsxData = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([xlsxData], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    downloadBlob(blob, `${project.name || 'listing'}_export.xlsx`);
  }

  function exportJSON(data) {
    const json = JSON.stringify({
      project: data.project,
      listings: data.listings,
      angles: {
        primary: data.angles.primary ? { key: data.angles.primary.key, label: data.angles.primary.label } : null,
        secondary: data.angles.secondary ? { key: data.angles.secondary.key, label: data.angles.secondary.label } : null,
      },
      keywords: data.scoredKeywords.map(k => ({
        search_term: k.search_term,
        role: k.role,
        relevance: k.relevance,
        title_score: k.title_score,
        bullet_score: k.bullet_score,
        backend_score: k.backend_score,
        search_volume: k.search_volume,
      })),
      rejected: data.rejectedKeywords.map(k => ({
        search_term: k.search_term,
        reason: k.reason,
      })),
    }, null, 2);

    downloadFile(json, `${data.project.name || 'listing'}_export.json`, 'application/json');
  }

  function exportMarkdown(listings, scoredKeywords, rejectedKeywords, angles, project) {
    let md = `# Listing Export: ${project.name || 'Untitled'}\n\n`;
    md += `**Product Type:** ${project.productType}\n`;
    md += `**Target Audience:** ${(project.targetAudience || []).join(', ')}\n`;
    if (angles.primary) md += `**Primary Angle:** ${angles.primary.label}\n`;
    if (angles.secondary) md += `**Secondary Angle:** ${angles.secondary.label}\n`;
    md += `\n---\n\n`;

    // Titles
    md += `## Title Drafts\n\n`;
    listings.titles.forEach((t, i) => { md += `${i + 1}. ${t}\n`; });
    md += `\n`;

    // Bullets
    if (listings.bullets.length > 0) {
      md += `## Bullet Points\n\n`;
      listings.bullets.forEach(b => { md += `- ${b}\n`; });
      md += `\n`;
    }

    // Description
    if (listings.description) {
      md += `## Description\n\n${listings.description}\n\n`;
    }

    // Backend
    md += `## Backend Search Terms\n\n\`${listings.backend}\`\n\n`;

    // Keyword table
    md += `## Keyword Scores\n\n`;
    md += `| Term | Role | Relevance | Title | Bullet | Backend | Volume |\n`;
    md += `|------|------|-----------|-------|--------|---------|--------|\n`;
    for (const kw of scoredKeywords.slice(0, 30)) {
      md += `| ${kw.search_term} | ${kw.role} | ${kw.relevance} | ${kw.title_score} | ${kw.bullet_score} | ${kw.backend_score} | ${kw.search_volume || '-'} |\n`;
    }

    downloadFile(md, `${project.name || 'listing'}_export.md`, 'text/markdown');
  }

  // ── Batch Export (Scale Upgrade §16) ─────────────────────────────────
  // Flat row format per §16.1: one listing unit per row

  function exportBatch(format, batchListings, project) {
    switch (format) {
      case 'csv':  return exportBatchCSV(batchListings, project);
      case 'xlsx': return exportBatchXLSX(batchListings, project);
      case 'json': return exportBatchJSON(batchListings, project);
      case 'markdown': return exportBatchMarkdown(batchListings, project);
      default: return exportBatchCSV(batchListings, project);
    }
  }

  // Columns per §16.1 + multi-product §19
  const BATCH_HEADERS = [
    'listing_unit_id', 'mode', 'product_type', 'product_profile_id',
    'customer_need', 'entity_value', 'template_family',
    'primary_angle', 'primary_title_keyword', 'secondary_title_keyword',
    'title_1', 'title_2', 'title_3',
    'bullet_1', 'bullet_2', 'bullet_3', 'bullet_4', 'bullet_5',
    'description', 'backend_terms', 'ai_generated', 'duplicate_flag',
  ];

  function unitToRow(unit) {
    return [
      unit.listing_unit_id || '',
      unit.mode || '',
      unit.product_type || 'mug',
      unit.product_profile_id || unit.product_type || 'mug',
      unit.customer_need || '',
      unit.entity_value || '',
      unit.template_family || '',
      unit.primary_angle || '',
      unit.primary_title_keyword || '',
      unit.secondary_title_keyword || '',
      unit.titles?.[0] || '',
      unit.titles?.[1] || '',
      unit.titles?.[2] || '',
      unit.bullets?.[0] || '',
      unit.bullets?.[1] || '',
      unit.bullets?.[2] || '',
      unit.bullets?.[3] || '',
      unit.bullets?.[4] || '',
      unit.description || '',
      unit.backend_terms || '',
      unit.aiGenerated ? 'yes' : 'no',
      unit._isDuplicate ? 'duplicate' : '',
    ];
  }

  function exportBatchCSV(batchListings, project) {
    const rows = [BATCH_HEADERS, ...batchListings.map(unitToRow)];
    const csvContent = rows.map(r =>
      r.map(cell => `"${String(cell || '').replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    downloadFile(csvContent, `${project.name || 'batch'}_listings.csv`, 'text/csv');
  }

  function exportBatchXLSX(batchListings, project) {
    const wb = XLSX.utils.book_new();

    // Batch listings sheet
    const data = [BATCH_HEADERS, ...batchListings.map(unitToRow)];
    const ws = XLSX.utils.aoa_to_sheet(data);
    ws['!cols'] = BATCH_HEADERS.map((h, i) => ({ wch: i < 8 ? 22 : i < 11 ? 80 : 60 }));
    XLSX.utils.book_append_sheet(wb, ws, 'Batch Listings');

    // Summary sheet
    const summary = [
      ['Metric', 'Value'],
      ['Total units', batchListings.length],
      ['Duplicates flagged', batchListings.filter(u => u._isDuplicate).length],
      ['AI generated', batchListings.filter(u => u.aiGenerated).length],
      ['Mode', project.dataMode || '—'],
      ['Template family', batchListings[0]?.template_family || '—'],
    ];
    const ws2 = XLSX.utils.aoa_to_sheet(summary);
    XLSX.utils.book_append_sheet(wb, ws2, 'Summary');

    const xlsxData = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([xlsxData], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    downloadBlob(blob, `${project.name || 'batch'}_listings.xlsx`);
  }

  function exportBatchJSON(batchListings, project) {
    const json = JSON.stringify({
      project: { name: project.name, productType: project.productType, dataMode: project.dataMode },
      total: batchListings.length,
      listings: batchListings,
    }, null, 2);
    downloadFile(json, `${project.name || 'batch'}_listings.json`, 'application/json');
  }

  function exportBatchMarkdown(batchListings, project) {
    let md = `# Batch Listings Export\n\n`;
    md += `**Project:** ${project.name || 'Untitled'}  \n`;
    md += `**Mode:** ${project.dataMode || '—'}  \n`;
    md += `**Total Units:** ${batchListings.length}  \n\n---\n\n`;

    for (const unit of batchListings) {
      md += `## ${unit.entity_value} (${unit.template_family})\n\n`;
      if (unit._isDuplicate) md += `> ⚠️ **Duplicate flag** — similar to a previous unit\n\n`;
      md += `**Titles:**\n`;
      (unit.titles || []).forEach((t, i) => { md += `${i+1}. ${t}\n`; });
      md += `\n**Bullets:**\n`;
      (unit.bullets || []).forEach(b => { md += `- ${b}\n`; });
      if (unit.description) md += `\n**Description:**\n${unit.description}\n`;
      if (unit.backend_terms) md += `\n**Backend:** \`${unit.backend_terms}\`\n`;
      md += `\n---\n\n`;
    }
    downloadFile(md, `${project.name || 'batch'}_listings.md`, 'text/markdown');
  }

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    downloadBlob(blob, filename);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return { exportData, exportBatch };
})();
