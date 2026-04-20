// ========================================
// Screen 3: Keyword Intelligence
// Spec §20 (all output panels), §21.3
// ========================================

const ScreenAnalysis = (() => {

  function render() {
    const state     = AppState.getState();
    const scored    = state.scoredKeywords || [];
    const rejected  = state.rejectedKeywords || [];
    const angles    = state.detectedAngles || {};
    const nicheRank = state.nicheRanking || [];
    const cues      = state.competitiveCues || null;
    const project   = state.project;

    // Loading state (analysis still running)
    if (state._analysisLoading) {
      renderLoading(state);
      return;
    }

    const titleKws   = scored.filter(k => k.role === 'title').sort((a, b) => b.title_score - a.title_score);
    const bulletKws  = scored.filter(k => k.role === 'bullet').sort((a, b) => b.bullet_score - a.bullet_score);
    const descKws    = scored.filter(k => k.role === 'description').sort((a, b) => b.general_score - a.general_score);
    const backendKws = scored.filter(k => k.role === 'backend').sort((a, b) => b.backend_score - a.backend_score);

    // Summary metrics
    const totalVolume  = scored.reduce((s, k) => s + (k.search_volume || 0), 0);
    const avgRel       = scored.length > 0
      ? (scored.reduce((s, k) => s + k.relevance, 0) / scored.length).toFixed(2) : '0';
    const topVol       = [...scored].sort((a, b) => (b.search_volume || 0) - (a.search_volume || 0))[0];
    const topConv      = [...scored].filter(k => k.search_conversion > 0)
                           .sort((a, b) => b.search_conversion - a.search_conversion)[0];
    const topTrend     = [...scored].filter(k => k.trend_score > 0)
                           .sort((a, b) => b.trend_score - a.trend_score)[0];

    const modeLabel = project.dataMode === 'job_title' ? '💼 Chế độ Job Title' : '👤 Chế độ Name';

    const container = document.getElementById('screen-analysis');
    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2 class="section-title">Phân tích từ khóa</h2>
          <p class="section-description">
            Đã chấm <strong>${scored.length}</strong> từ khóa · <strong>${rejected.length}</strong> bị loại · <strong>${modeLabel}</strong>
          </p>
        </div>
        <button class="btn btn-secondary btn-sm" id="btn-reanalyze">🔄 Phân tích lại</button>
      </div>

      <!-- Priority guide & metric legend ──────────────────────────── -->
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4); margin-bottom:var(--space-5);">

        <!-- Priority Guide -->
        <div class="card" style="border-left:3px solid var(--color-primary); padding:var(--space-4);">
          <div style="font-size:var(--text-xs); font-weight:var(--weight-semibold); text-transform:uppercase;
                      letter-spacing:0.06em; color:var(--color-primary); margin-bottom:var(--space-3);"
          >📌 Priority Guide</div>
          <div style="font-size:var(--text-xs); color:var(--text-secondary); line-height:1.7;">
            <div style="display:flex; flex-direction:column; gap:var(--space-1);">
              ${[
                ['1', 'Relevance', 'Phải khớp product type và mode — điều kiện lọc đầu tiên'],
                ['2', 'Conversion', 'Tín hiệu mua mạnh nhất trong dữ liệu POE'],
                ['3', 'Click', 'Cho biết từ khóa thu hút click tốt đến đâu'],
                ['4', 'Volume', 'Thể hiện quy mô nhu cầu — volume cao chưa chắc là từ khóa tốt nhất'],
                ['5', 'Growth', 'Tín hiệu xu hướng — nên dùng như chỉ số phụ'],
              ].map(([rank, name, desc]) => `
                <div style="display:flex; align-items:baseline; gap:var(--space-2);">
                  <span style="background:var(--color-primary); color:#fff; border-radius:50%; width:16px; height:16px;
                               display:inline-flex; align-items:center; justify-content:center;
                               font-size:9px; font-weight:700; flex-shrink:0;">${rank}</span>
                  <span><strong style="color:var(--text-primary);">${name}</strong>
                    <span style="color:var(--text-muted);"> — ${desc}</span></span>
                </div>
              `).join('')}
            </div>
            <div style="margin-top:var(--space-3); padding-top:var(--space-3); border-top:1px solid var(--border-subtle);
                        color:var(--text-muted); font-style:italic;">
              Volume cao một mình không đảm bảo đó là từ khóa tốt nhất.
            </div>
          </div>
        </div>

        <!-- Metric Legend -->
        <div class="card" style="border-left:3px solid var(--color-success); padding:var(--space-4);">
          <div style="font-size:var(--text-xs); font-weight:var(--weight-semibold); text-transform:uppercase;
                      letter-spacing:0.06em; color:var(--color-success); margin-bottom:var(--space-3);"
          >📊 CHÚ GIẢI CHỈ SỐ</div>
          <div style="font-size:var(--text-xs); line-height:1.8;">
            <div style="margin-bottom:var(--space-2);"
            ><span style="font-weight:var(--weight-semibold); color:var(--color-success);">&#10022; Chỉ số gốc từ báo cáo POE</span>
              <span style="color:var(--text-muted);"> — lấy trực tiếp từ dữ liệu Amazon:</span></div>
            ${[
              ['Lượng tìm kiếm', 'Tổng nhu cầu tìm kiếm trong 90/360 ngày'],
              ['Tỷ lệ click', 'Tỷ phần click mà các sản phẩm nổi bật đang nhận'],
              ['Tỷ lệ chuyển đổi', 'Tỷ lệ tìm kiếm dẫn đến mua hàng'],
              ['Tốc độ tăng trưởng', 'Mức tăng trưởng nhu cầu theo thời gian'],
            ].map(([n, d]) => `
              <div style="display:flex; justify-content:space-between; padding:1px 0;
                          border-bottom:1px solid var(--border-subtle); color:var(--text-secondary);">
                <span>${n}</span><span style="color:var(--text-muted);">${d}</span>
              </div>`).join('')}
            <div style="margin-top:var(--space-3); margin-bottom:var(--space-2);"
            ><span style="font-weight:var(--weight-semibold); color:var(--color-warning);">&#9881; Điểm nội bộ của ứng dụng</span>
              <span style="color:var(--text-muted);"> — do app tính, không phải chỉ số chính thức từ Amazon:</span></div>
            ${[
              ['Độ liên quan (Relevance)', 'Mức độ khớp giữa từ khóa/ngách với loại SP và mode đã chọn'],
              ['Điểm từ khóa (KW Score)', 'Điểm tổng hợp để xếp hạng từ khóa'],
              ['Điểm ngách (Niche Score)', 'Điểm cơ hội tổng hợp của ngách'],
              ['Điểm xu hướng (Trend Score)', 'Điểm tăng trưởng đã chuẩn hóa trong app'],
            ].map(([n, d]) => `
              <div style="display:flex; justify-content:space-between; padding:1px 0;
                          border-bottom:1px solid var(--border-subtle); color:var(--text-secondary);">
                <span>${n}</span><span style="color:var(--text-muted);">${d}</span>
              </div>`).join('')}
            <div style="margin-top:var(--space-3); padding:var(--space-2); background:rgba(255,165,0,0.06);
                        border-radius:var(--radius-sm); font-size:10px; color:var(--text-muted); line-height:1.6;">
              ⚠️ Lưu ý: Relevance, KW Score, Niche Score, Trend Score là điểm nội bộ do ứng dụng tính toán để hỗ trợ xếp hạng, không phải điểm gốc từ Amazon.
            </div>
          </div>
        </div>
      </div>

      <!-- §20.2 Insight summary cards ──────────────────────────────── -->
      <div class="analysis-insights">
        ${insightCard('📊', 'Từ khóa đã chấm', scored.length, `${rejected.length} bị loại`, 'Tổng từ khóa qua được bộ lọc relevance và được chấm điểm.')}
        ${insightCard('🔍', 'Tổng Volume', formatNumber(totalVolume), `Độ liên quan TB: ${avgRel}`, 'Tổng lượng tìm kiếm (chỉ số gốc POE) của tất cả từ khóa đạt chuẩn.')}
        ${insightCard('📈', 'Volume cao nhất', topVol?.search_term || '—', topVol ? formatNumber(topVol.search_volume) : '', 'Từ khóa có lượng tìm kiếm cao nhất. Đây là chỉ số gốc từ POE.')}
        ${insightCard('💰', 'Chuyển đổi tốt nhất', topConv?.search_term || '—', topConv ? (topConv.search_conversion * 100).toFixed(2) + '%' : '', 'Từ khóa có tỷ lệ chuyển đổi cao nhất. Tín hiệu mua mạnh nhất từ POE.')}
        ${insightCard('🚀', 'Tăng trưởng nhanh', topTrend?.search_term || '—', topTrend ? `trend: ${topTrend.trend_score}` : '', 'Từ khóa có điểm trend cao nhất (nội bộ, suy ra từ dữ liệu growth của POE).')}
      </div>

      <!-- §20.3 Competitive Intelligence panel ─────────────────────── -->
      ${cues && cues.totalTitles > 0 ? renderCompetitiveCues(cues) : ''}

      <!-- §19 Niche Ranking panel ────────────────────────────────────── -->
      ${nicheRank.length > 1 ? renderNicheRanking(nicheRank) : ''}

      <!-- §20.1 Keyword Map ──────────────────────────────────────────── -->
      <div class="card" style="margin-bottom: var(--space-5);">
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--space-4);">
          <h4>Bản đồ Từ khóa</h4>
          <div style="display:flex; gap:var(--space-2);">
            ${['all','title','bullet','description','backend','rejected'].map(role => `
              <button class="tab keyword-role-tab ${role === 'all' ? 'active' : ''}"
                      data-role="${role}">
                ${roleLabel(role)} (${roleCount(scored, rejected, role)})
              </button>
            `).join('')}
          </div>
        </div>

        <!-- Keyword table ──────────────────────────────────────────── -->
        <div id="keyword-table-container">
          ${renderKeywordTable(scored, rejected, 'all', project.dataMode)}
        </div>
      </div>

      <!-- Rejected keywords ─────────────────────────────────────────── -->
      ${rejected.length > 0 ? `
        <div class="card" style="margin-bottom: var(--space-5);">
          <details>
            <summary style="cursor:pointer; font-weight:var(--weight-semibold); color:var(--text-secondary);">
              ❌ ${rejected.length} Từ khóa bị loại
            </summary>
            <div style="margin-top: var(--space-3);">
              ${rejected.map(k => `
                <div style="display:flex; justify-content:space-between; padding:var(--space-2) 0;
                            border-bottom:1px solid var(--border-subtle); font-size:var(--text-sm);">
                  <span style="color:var(--text-secondary);">${escHtml(k.search_term)}</span>
                  <span style="color:var(--color-error); font-size:var(--text-xs); max-width:60%; text-align:right;">
                    ${escHtml(k.reason || 'Filtered')}
                  </span>
                </div>
              `).join('')}
            </div>
          </details>
        </div>
      ` : ''}

      <div class="screen-nav">
        <button class="btn btn-secondary" id="btn-analysis-back">← Quay lại Setup</button>
        <button class="btn btn-primary btn-lg" id="btn-analysis-next">→ Bundle Generator</button>
      </div>
    `;

    bindEvents();
  }

  // ── Loading state ────────────────────────────────────────────────────
  function renderLoading(state) {
    const progress = state._analysisProgress || 0;
    const total    = state._analysisTotal || 1;
    const pct      = Math.round((progress / total) * 100);

    const container = document.getElementById('screen-analysis');
    container.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center; min-height:400px;">
        <div class="card" style="text-align:center; padding:var(--space-10); max-width:480px; width:100%;">
          <div style="font-size:48px; margin-bottom:var(--space-4);">⚙️</div>
          <h3 style="margin-bottom:var(--space-3);">Fetching và phân tích ngách…</h3>
          <p style="color:var(--text-muted); margin-bottom:var(--space-5);">
            Đang tải tab ${progress} / ${total}
          </p>
          <div style="background:var(--bg-glass); border-radius:999px; height:8px; overflow:hidden; margin-bottom:var(--space-3);">
            <div style="height:100%; width:${pct}%; background:var(--color-primary);
                        border-radius:999px; transition:width 0.3s ease;"></div>
          </div>
          <div style="font-size:var(--text-xs); color:var(--text-muted);">${pct}% complete</div>
        </div>
      </div>
    `;
  }

  // ── §20.3 Competitive Cues panel ─────────────────────────────────────
  function renderCompetitiveCues(cues) {
    const topWords = cues.recurringWords?.slice(0, 12) || [];
    const audience = cues.audiencePhrases?.slice(0, 6) || [];
    const gift     = cues.giftPhrases?.slice(0, 5) || [];
    const style    = cues.stylePhrases?.slice(0, 5) || [];

    return `
      <div class="card" style="margin-bottom: var(--space-5);">
        <h4 style="margin-bottom:var(--space-4);">🔭 Competitive Intelligence
          <span style="font-weight:normal; font-size:var(--text-sm); color:var(--text-muted);">
            — from ${cues.totalTitles} top clicked product titles (spec §20.3)
          </span>
        </h4>

        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:var(--space-4);">

          <!-- Recurring words -->
          <div>
            <div style="font-size:var(--text-xs); color:var(--text-muted); text-transform:uppercase;
                        letter-spacing:0.06em; font-weight:var(--weight-semibold); margin-bottom:var(--space-2);">
              Recurring Words
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:var(--space-1);">
              ${topWords.map(w => `
                <span class="tag" style="font-size:11px;">${escHtml(w.word)}
                  <span style="color:var(--text-muted);"> ×${w.count}</span>
                </span>
              `).join('')}
            </div>
          </div>

          <!-- Audience phrases -->
          <div>
            <div style="font-size:var(--text-xs); color:var(--text-muted); text-transform:uppercase;
                        letter-spacing:0.06em; font-weight:var(--weight-semibold); margin-bottom:var(--space-2);">
              Audience Phrases
            </div>
            ${audience.length > 0
              ? audience.map(p => `
                  <div style="display:flex; justify-content:space-between; font-size:var(--text-xs);
                              padding:2px 0; border-bottom:1px solid var(--border-subtle); color:var(--text-secondary);">
                    <span>"${escHtml(p.phrase)}"</span>
                    <span style="color:var(--text-muted);">${p.count}×</span>
                  </div>
                `).join('')
              : '<span style="color:var(--text-muted); font-size:var(--text-xs);">No patterns found</span>'
            }
          </div>

          <!-- Style + Gift patterns -->
          <div>
            <div style="font-size:var(--text-xs); color:var(--text-muted); text-transform:uppercase;
                        letter-spacing:0.06em; font-weight:var(--weight-semibold); margin-bottom:var(--space-2);">
              Gift & Style Signals
            </div>
            ${[...gift, ...style].slice(0, 7).map(p => `
              <div style="display:flex; justify-content:space-between; font-size:var(--text-xs);
                          padding:2px 0; border-bottom:1px solid var(--border-subtle); color:var(--text-secondary);">
                <span>"${escHtml(p.phrase)}"</span>
                <span style="color:var(--text-muted);">${p.count}×</span>
              </div>
            `).join('') || '<span style="color:var(--text-muted); font-size:var(--text-xs);">No patterns</span>'}
          </div>
        </div>

        <!-- Sample titles -->
        ${cues.sampleTitles?.length > 0 ? `
          <details style="margin-top:var(--space-4);">
            <summary style="cursor:pointer; font-size:var(--text-xs); color:var(--text-muted);">
              View sample top clicked titles (${cues.sampleTitles.length})
            </summary>
            <ol style="margin-top:var(--space-2); padding-left:var(--space-5);">
              ${cues.sampleTitles.map(t => `
                <li style="font-size:var(--text-xs); color:var(--text-secondary); padding:2px 0;">
                  ${escHtml(t)}
                </li>
              `).join('')}
            </ol>
          </details>
        ` : ''}
      </div>
    `;
  }

  // ── §19 Niche Ranking panel ──────────────────────────────────────────
  function renderNicheRanking(niches) {
    return `
      <div class="card" style="margin-bottom: var(--space-5);">
        <h4 style="margin-bottom:var(--space-4);">📊 Xếp hạng cơ hội theo Ngách
          <span style="font-weight:normal; font-size:var(--text-sm); color:var(--text-muted);">
            — spec §19
          </span>
        </h4>
        <div style="overflow-x:auto;">
          <table style="width:100%; border-collapse:collapse; font-size:var(--text-xs);">
            <thead>
              <tr style="border-bottom:1px solid var(--border-strong);">
                <th style="padding:var(--space-2) var(--space-3); text-align:left; color:var(--text-muted);">#</th>
                <th style="padding:var(--space-2) var(--space-3); text-align:left; color:var(--text-muted);">Niche</th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Score', '⚙ Internal', 'Overall internal ranking score. Higher = stronger combined opportunity based on relevance, demand, click, and conversion signals.')}
                </th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Relevance', '⚙ Internal', 'How well this niche matches the selected product type, mode, and customer-need context.')}
                </th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Volume', '✦ POE', 'Normalized demand signal derived from Search Volume (raw Amazon POE metric).')}
                </th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Conv', '✦ POE', 'Normalized buying-intent signal derived from Search Conversion Rate (raw Amazon POE metric).')}
                </th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Click', '✦ POE', 'Normalized click-attraction signal derived from Click Share (raw Amazon POE metric).')}
                </th>
                <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                  ${colHeader('Terms', '', 'Number of search terms considered inside this niche group.')}
                </th>
              </tr>
            </thead>
            <tbody>
              ${niches.slice(0, 15).map((n, i) => `
                <tr style="border-bottom:1px solid var(--border-subtle);">
                  <td style="padding:var(--space-2) var(--space-3); color:var(--text-muted);">${i + 1}</td>
                  <td style="padding:var(--space-2) var(--space-3); font-weight:var(--weight-medium); color:var(--text-primary);">
                    ${escHtml(n.name)}
                    ${n.topTerms?.length ? `
                      <div style="font-size:10px; color:var(--text-muted); margin-top:1px;">
                        ${n.topTerms.slice(0, 3).map(t => `"${t}"`).join(' · ')}
                      </div>` : ''}
                  </td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right;">
                    <span style="font-weight:var(--weight-semibold); color:${scoreColor(n.opportunityScore)};">
                      ${n.opportunityScore}
                    </span>
                  </td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${n.avgRelevance}</td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${n.avgVolume}</td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${n.avgConversion}</td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${n.avgClick}</td>
                  <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">${n.termCount}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ── §20.1 Keyword table ──────────────────────────────────────────────
  function renderKeywordTable(scored, rejected, filterRole, mode) {
    let terms = filterRole === 'all' ? scored
      : filterRole === 'rejected' ? rejected
      : scored.filter(k => k.role === filterRole);

    if (terms.length === 0) {
      return `<p style="color:var(--text-muted); text-align:center; padding:var(--space-6);">No keywords in this category.</p>`;
    }

    return `
      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; font-size:var(--text-xs);">
          <thead>
            <tr style="border-bottom:1px solid var(--border-strong);">
              <th style="padding:var(--space-2) var(--space-3); text-align:left; color:var(--text-muted);">Search Term</th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('KW Score', '⚙', 'Internal composite keyword score combining relevance, volume, click, conversion. Used to assign role.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('Rel', '⚙', 'Internal relevance score (0–1). Gate condition: low relevance keywords are rejected regardless of volume.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('Volume', '✦', 'Search Volume — raw metric from Amazon POE report.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('Click%', '✦', 'Click Share — raw metric from Amazon POE. Fraction of clicks captured by top 3 products.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('Conv%', '✦', 'Search Conversion Rate — raw metric from Amazon POE. Strongest buying-intent signal.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-muted);">
                ${colHeader('Trend', '⚙', 'Internal trend score derived from POE growth fields (90d/180d). Secondary signal.')}
              </th>
              <th style="padding:var(--space-2) var(--space-3); text-align:left; color:var(--text-muted);">Role</th>
              <th style="padding:var(--space-2) var(--space-3); text-align:left; color:var(--text-muted);">Reason</th>
            </tr>
          </thead>
          <tbody>
            ${terms.slice(0, 100).map(k => `
              <tr style="border-bottom:1px solid var(--border-subtle);">
                <td style="padding:var(--space-2) var(--space-3);">
                  <div style="font-weight:var(--weight-medium); color:var(--text-primary);">${escHtml(k.search_term)}</div>
                  ${k.niche_name ? `<div style="font-size:10px; color:var(--text-muted);">${escHtml(k.niche_name)}</div>` : ''}
                </td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; font-weight:var(--weight-semibold); color:${scoreColor(k.keyword_score || 0)};">
                  ${k.keyword_score ?? '—'}
                </td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${k.relevance ?? '—'}</td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">${formatNumber(k.search_volume)}</td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">
                  ${k.click_share != null ? (k.click_share * 100).toFixed(1) + '%' : '—'}
                </td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; color:var(--text-secondary);">
                  ${k.search_conversion != null ? (k.search_conversion * 100).toFixed(2) + '%' : '—'}
                </td>
                <td style="padding:var(--space-2) var(--space-3); text-align:right; color:${(k.trend_score||0) >= 0.5 ? 'var(--color-success)' : 'var(--text-muted)'};">
                  ${k.trend_score ?? '—'}
                </td>
                <td style="padding:var(--space-2) var(--space-3);">
                  <span class="tag tag-${roleBadgeClass(k.role)}" style="font-size:10px;">${k.role || '—'}</span>
                </td>
                <td style="padding:var(--space-2) var(--space-3); color:var(--text-muted); font-size:10px; max-width:200px;">
                  ${escHtml(k.reason || '')}
                </td>
              </tr>
            `).join('')}
            ${terms.length > 100 ? `
              <tr><td colspan="9" style="padding:var(--space-2) var(--space-3); color:var(--text-muted); text-align:center;">
                … and ${terms.length - 100} more
              </td></tr>
            ` : ''}
          </tbody>
        </table>
      </div>
    `;
  }

  // ── helpers ──────────────────────────────────────────────────────────

  function insightCard(icon, label, value, detail, tooltip) {
    return `
      <div class="insight-card" ${tooltip ? `title="${tooltip}"` : ''} style="cursor:${tooltip ? 'help' : 'default'};">
        <div class="insight-icon">${icon}</div>
        <div class="insight-content">
          <div class="insight-label">${label}${tooltip ? ' <span style="font-size:9px; opacity:0.5;">ⓘ</span>' : ''}</div>
          <div class="insight-value" style="font-size:var(--text-sm);">${value}</div>
          ${detail ? `<div class="insight-detail">${detail}</div>` : ''}
        </div>
      </div>
    `;
  }

  // Column header with source badge and tooltip
  function colHeader(label, sourceBadge, tooltip) {
    const badgeColor = sourceBadge === '✦ POE' || sourceBadge === '✦'
      ? 'var(--color-success)'
      : sourceBadge ? 'var(--color-warning)' : 'transparent';
    return `
      <span title="${tooltip || ''}" style="cursor:help; display:inline-flex; align-items:center; gap:3px;">
        ${label}
        ${sourceBadge ? `<span style="font-size:9px; color:${badgeColor}; font-weight:600;">${sourceBadge}</span>` : ''}
      </span>
    `;
  }

  function roleLabel(role) {
    const map = { all: 'All', title: 'Title', bullet: 'Bullet', description: 'Desc', backend: 'Backend', rejected: 'Rejected' };
    return map[role] || role;
  }

  function roleCount(scored, rejected, role) {
    if (role === 'all') return scored.length;
    if (role === 'rejected') return rejected.length;
    return scored.filter(k => k.role === role).length;
  }

  function roleBadgeClass(role) {
    const map = { title: 'primary', bullet: 'info', description: 'success', backend: 'warning', rejected: 'error' };
    return map[role] || '';
  }

  function scoreColor(score) {
    if (score >= 0.7) return 'var(--color-success)';
    if (score >= 0.4) return 'var(--color-warning)';
    return 'var(--color-error)';
  }

  function formatNumber(n) {
    if (!n && n !== 0) return '—';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(Math.round(n));
  }

  function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str || '';
    return d.innerHTML;
  }

  // ── bindEvents ───────────────────────────────────────────────────────
  function bindEvents() {
    // Role filter tabs
    document.querySelectorAll('.keyword-role-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.keyword-role-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        const state   = AppState.getState();
        const filterRole = tab.dataset.role;
        const container  = document.getElementById('keyword-table-container');
        if (container) {
          container.innerHTML = renderKeywordTable(
            state.scoredKeywords || [],
            state.rejectedKeywords || [],
            filterRole,
            state.project.dataMode
          );
        }
      });
    });

    // Re-analyze
    document.getElementById('btn-reanalyze')?.addEventListener('click', () => {
      App.navigateTo('setup');
    });

    // Navigation
    document.getElementById('btn-analysis-back')?.addEventListener('click', () => App.navigateTo('setup'));
    document.getElementById('btn-analysis-next')?.addEventListener('click', () => App.navigateTo('bundle-gen'));
  }



  // ── Toast helper ─────────────────────────────────────────────────────
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
      background: ${type === 'success' ? 'var(--color-success)' : 'var(--color-primary)'};
      color: white; padding: 10px 18px; border-radius: var(--radius-md);
      font-size: var(--text-sm); font-weight: var(--weight-semibold);
      box-shadow: 0 4px 20px rgba(0,0,0,0.3); animation: fadeIn 0.2s ease;
      margin-bottom: 8px;
    `;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }

  return { render };
})();

