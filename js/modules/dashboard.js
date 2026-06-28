const Dashboard = {
  render(container) {
    // Get business data
    const products  = Store.getProducts();
    const business  = Store.get('business');
    const settings  = Store.get('settings');
    const sym       = business.currencySymbol || '$';
    const targetRate = settings.defaultEtsyFees ? settings.targetHourlyRate || 18 : 18;

    // Compute stats across all products
    const pricedProducts = products.filter(p => p.pricing && p.pricing.sellingPrice > 0);
    const avgMargin      = pricedProducts.length
      ? pricedProducts.reduce((s, p) => s + (p.pricing.margin || 0), 0) / pricedProducts.length
      : 0;
    const avgHourly = pricedProducts.filter(p => p.pricing.effectiveHourlyRate)
      .reduce((acc, p, _, arr) => acc + p.pricing.effectiveHourlyRate / arr.length, 0);

    // Health score (0-100)
    const healthScore = computeHealthScore(products, business);
    const grade       = Format.healthGrade(healthScore);
    const healthColor = Format.healthColor(healthScore);

    // Attention items
    const attentionItems = computeAttentionItems(products, business);

    // Recent products (last 4)
    const recent  = [...products]
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 4);

    const greeting = Format.greeting();

    container.innerHTML = `
      <!-- ── Snapshot strip ── -->
      <div class="snapshot-bar">
        <span class="snapshot-greeting">${greeting}, <strong>${Format.sanitize(business.name || 'there')}</strong>.</span>
        <div class="snapshot-sep"></div>
        <div class="snapshot-metric">
          <span class="snapshot-metric-label">Products</span>
          <span class="snapshot-metric-value">${products.length}</span>
        </div>
        <div class="snapshot-sep"></div>
        <div class="snapshot-metric">
          <span class="snapshot-metric-label">Avg Margin</span>
          <span class="snapshot-metric-value" style="color:${Format.marginColor(avgMargin)}">${avgMargin.toFixed(1)}%</span>
        </div>
        <div class="snapshot-sep"></div>
        <div class="snapshot-metric">
          <span class="snapshot-metric-label">Avg $/hr</span>
          <span class="snapshot-metric-value">${avgHourly > 0 ? sym + avgHourly.toFixed(2) : '—'}</span>
        </div>
        ${attentionItems.length > 0 ? `
        <button class="snapshot-attention-btn" id="attention-scroll-btn" aria-label="Scroll to attention items">
          ${Icons.html('alert-triangle', 13)} ${attentionItems.length} need${attentionItems.length === 1 ? 's' : ''} attention
        </button>` : ''}
      </div>

      <!-- ── Main two-column grid ── -->
      <div class="dashboard-grid page-enter">

        <!-- Left: Health + Attention -->
        <div>
          ${products.length === 0 ? renderWelcomeCard(business) : `
          <div class="card health-card">
            <!-- Ring + grade header -->
            <div class="health-ring-row">
              <div class="margin-ring-wrap" style="width:110px;height:110px;flex-shrink:0;">
                <svg class="margin-ring-svg" viewBox="0 0 80 80" aria-hidden="true">
                  <circle class="margin-ring-track" cx="40" cy="40" r="34" fill="none" stroke-width="7"/>
                  <circle class="margin-ring-fill" id="health-ring-fill" cx="40" cy="40" r="34" fill="none" stroke-width="7"
                    stroke-dasharray="213.63" stroke-dashoffset="213.63" stroke-linecap="round"
                    transform="rotate(-90 40 40)" style="stroke:${healthColor};transition:stroke-dashoffset 700ms var(--ease-entrance)"/>
                </svg>
                <div class="margin-ring-center">
                  <span class="margin-ring-pct" style="font-size:22px;" id="health-score-num">0</span>
                  <span class="margin-ring-sub">Health</span>
                </div>
              </div>
              <div class="health-score-text">
                <div class="health-grade-badge" style="color:${healthColor};background:${healthColor}18;border-color:${healthColor}38;" id="health-grade-el">${grade}</div>
                <p class="text-body-sm text-tertiary" style="margin-top:3px;">Business Health Score</p>
                <div class="health-sub-metrics">
                  ${renderHealthSubMetric(
                    pricedProducts.filter(p => p.pricing.margin >= 40).length,
                    pricedProducts.length,
                    'products with healthy margins',
                    true
                  )}
                  ${renderHealthSubMetric(
                    avgHourly,
                    (Store.get('business.targetHourlyRate') || 18),
                    'per hr vs target',
                    false,
                    sym
                  )}
                </div>
              </div>
            </div>

            <!-- Attention items -->
            <div id="attention-list-section" class="health-attention-section">
              ${attentionItems.length > 0 ? `
                <p class="attn-section-label">Action Required</p>
                <div class="attention-list stagger-children">
                  ${attentionItems.slice(0, 5).map(item => renderAttentionItem(item)).join('')}
                  ${attentionItems.length > 5
                    ? `<p class="text-caption text-secondary" style="padding:4px 0 0 2px;">${attentionItems.length - 5} more — <a href="#/insights" class="text-link">view all insights</a></p>`
                    : ''}
                </div>` : `
                <div class="attention-item attention-item--success">
                  <span class="attention-icon">${Icons.html('check', 15)}</span>
                  <span class="attention-item-text text-body-sm">Everything looks good. Your pricing is in great shape.</span>
                </div>`}
            </div>
          </div>`}
        </div>

        <!-- Right: Quick Actions + Recent Products -->
        <div class="dash-right-col">
          <!-- Action row -->
          <div class="quick-actions">
            <a href="#/products/new" class="btn btn--primary btn--lg" style="flex:1;">
              ${Icons.html('plus', 16)} New Product
            </a>
            <a href="#/templates" class="btn btn--secondary" style="flex:1;">
              ${Icons.html('templates', 15)} Templates
            </a>
            <button class="btn btn--ghost" id="update-prices-btn" style="flex:1;">
              ${Icons.html('refresh', 15)} Update Prices
            </button>
          </div>

          <!-- Recent products -->
          ${recent.length > 0 ? `
          <p class="dash-section-label">Recently Updated</p>
          <div class="recent-products-grid stagger-children">
            ${recent.map(p => renderProductCard(p, sym)).join('')}
          </div>
          ${products.length > 4
            ? `<div style="text-align:center;margin-top:20px;">
                <a href="#/products" class="btn btn--ghost btn--sm">View all ${products.length} products →</a>
               </div>`
            : ''}` : renderEmptyProducts()}
        </div>
      </div>`;

    // Animate health ring
    if (products.length > 0) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const fill  = document.getElementById('health-ring-fill');
          const numEl = document.getElementById('health-score-num');
          if (fill)  Format.animateRing(fill, healthScore, 213.63);
          if (numEl) Format.countUp(numEl, healthScore, 600, '', 0);
        }, 100);
      });
    }

    // Bind buttons
    const attnBtn = document.getElementById('attention-scroll-btn');
    if (attnBtn) {
      attnBtn.addEventListener('click', () => {
        const section = document.getElementById('attention-list-section');
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      });
    }

    const updateBtn = document.getElementById('update-prices-btn');
    if (updateBtn) {
      updateBtn.addEventListener('click', () => Router.navigate('/library'));
    }

    // Product card clicks
    container.querySelectorAll('[data-product-id]').forEach(el => {
      el.addEventListener('click', () => Router.navigate('/products/' + el.dataset.productId));
    });
  },
};

// ─── Health helpers ────────────────────────────────────────────────────────────

function computeHealthScore(products, business) {
  if (!products.length) return 0;
  const target         = business.targetHourlyRate || 18;
  const pricedProducts = products.filter(p => p.pricing && p.pricing.sellingPrice > 0);
  if (!pricedProducts.length) return 10;

  let score = 0;

  // 30% — healthy margins (≥40%)
  const healthyMarginPct = pricedProducts.filter(p => p.pricing.margin >= 40).length / pricedProducts.length;
  score += healthyMarginPct * 30;

  // 25% — effective hourly rate vs target
  const avgHourly = pricedProducts
    .filter(p => p.pricing.effectiveHourlyRate)
    .reduce((a, p, _, arr) => a + p.pricing.effectiveHourlyRate / arr.length, 0);
  if (avgHourly > 0) score += Math.min(1, avgHourly / target) * 25;

  // 20% — data freshness (materials updated in last 30 days)
  const allMats   = Store.getMaterials();
  const freshMats = allMats.filter(m => Format.daysSince(m.lastUpdatedAt) <= 30).length;
  score += (allMats.length > 0 ? freshMats / allMats.length : 0.5) * 20;

  // 15% — completeness (priced / total)
  score += (pricedProducts.length / products.length) * 15;

  // 10% — overhead tracked
  const withOverhead = pricedProducts.filter(p =>
    p.overhead && (
      p.overhead.monthlyTotal > 0 ||
      (p.overhead.items && p.overhead.items.some(i => i.monthlyCost > 0))
    )
  ).length;
  score += (pricedProducts.length > 0 ? withOverhead / pricedProducts.length : 0) * 10;

  return Math.round(Math.min(100, score));
}

function computeAttentionItems(products, business) {
  const items  = [];
  const target = business.targetHourlyRate || 18;
  const sym    = business.currencySymbol || '$';

  products.forEach(p => {
    if (!p.pricing) return;

    if (
      p.pricing.effectiveHourlyRate !== null &&
      p.pricing.effectiveHourlyRate !== undefined &&
      p.pricing.effectiveHourlyRate < target &&
      p.pricing.effectiveHourlyRate > 0
    ) {
      items.push({
        type:   'warning',
        title:  Format.truncate(p.name, 28) + ' — Below hourly target',
        body:   `Earning ${sym}${(p.pricing.effectiveHourlyRate || 0).toFixed(2)}/hr · Target is ${sym}${target}/hr`,
        action: 'Reprice',
        route:  '/products/' + p.id,
      });
    }

    if (p.pricing.margin < 20 && p.pricing.sellingPrice > 0) {
      items.push({
        type:   'warning',
        title:  Format.truncate(p.name, 28) + ' — Low margin',
        body:   `${p.pricing.margin.toFixed(0)}% margin · Target range is 40–60%`,
        action: 'Review',
        route:  '/products/' + p.id,
      });
    }
  });

  // Stale materials
  const staleMats = Store.getMaterials().filter(m => Format.daysSince(m.lastUpdatedAt) > 30);
  if (staleMats.length > 0) {
    items.push({
      type:   'warning',
      title:  `${staleMats.length} material price${staleMats.length > 1 ? 's' : ''} may be outdated`,
      body:   'Last updated 30+ days ago · Costs may be inaccurate',
      action: 'Update',
      route:  '/library',
    });
  }

  // Best performer highlight
  const pricedProducts = products.filter(p => p.pricing && p.pricing.margin > 0);
  if (pricedProducts.length > 0) {
    const best = pricedProducts.reduce((a, b) => a.pricing.margin > b.pricing.margin ? a : b);
    items.push({
      type:   'success',
      title:  Format.truncate(best.name, 28) + ' is your top performer',
      body:   `${best.pricing.margin.toFixed(0)}% margin · Consider expanding this line`,
      action: 'Open',
      route:  '/products/' + best.id,
    });
  }

  return items;
}

// ─── Render helpers ────────────────────────────────────────────────────────────

function renderHealthSubMetric(val, total, label, isCount, sym) {
  if (isCount) {
    return `<div class="health-sub-row">
      <span style="color:var(--color-teal-500)">${Icons.html('check', 14)}</span>
      <span class="text-body-sm text-secondary">${val}/${total} ${label}</span>
    </div>`;
  }
  const color = val >= total ? 'var(--color-teal-500)' : 'var(--color-amber-500)';
  return `<div class="health-sub-row">
    <span style="color:${color}">${Icons.html(val >= total ? 'check' : 'alert-triangle', 14)}</span>
    <span class="text-body-sm text-secondary">${sym}${(val || 0).toFixed(2)}/hr avg ${label}</span>
  </div>`;
}

function renderAttentionItem(item) {
  const icon = item.type === 'success' ? 'check-circle' : 'alert-circle';
  return `<div class="attention-item attention-item--${item.type}">
    <span class="attention-icon">${Icons.html(icon, 16)}</span>
    <div class="attention-item-body">
      <div class="attention-item-title">${Format.sanitize(item.title)}</div>
      <div class="attention-item-text">${Format.sanitize(item.body)}</div>
    </div>
    ${item.action ? `<a href="#${item.route}" class="btn btn--ghost btn--sm" style="white-space:nowrap;flex-shrink:0;">${item.action}</a>` : ''}
  </div>`;
}

function renderProductCard(p, sym) {
  const pricing     = p.pricing || {};
  const margin      = pricing.margin || 0;
  const price       = pricing.sellingPrice || pricing.recommendedPrice || 0;
  const marginClass = margin >= 60 ? 'health-pill--healthy'
    : margin >= 40 ? 'health-pill--caution'
    : margin >= 20 ? 'health-pill--warning'
    : 'health-pill--danger';
  const emoji = p.imageEmoji ? `<span class="pc-emoji">${p.imageEmoji}</span>` : '';

  return `<div class="product-card hover-lift" data-product-id="${p.id}" role="button" tabindex="0" aria-label="Open ${Format.sanitize(p.name)}">
    ${emoji}
    <div class="pc-top">
      <span class="tag tag--default">${Format.sanitize(p.category || p.craft || 'Product')}</span>
      <span class="health-pill ${marginClass}">${margin.toFixed(0)}%</span>
    </div>
    <div class="pc-name">${Format.sanitize(p.name)}</div>
    <div class="pc-price">${sym}${price.toFixed(2)}</div>
    <div class="text-caption text-tertiary pc-date">${Format.relativeDate(p.updatedAt)}</div>
  </div>`;
}

function renderWelcomeCard(business) {
  return `<div class="card" style="text-align:center;padding:48px 32px;">
    <div style="font-size:48px;margin-bottom:16px;">✦</div>
    <h3 class="text-h4">Welcome to AsterPrice${business.name ? ', ' + Format.sanitize(business.name) : ''}.</h3>
    <p class="text-body text-secondary" style="max-width:320px;margin:8px auto 24px;">Create your first product to begin tracking real profitability.</p>
    <a href="#/products/new" class="btn btn--primary btn--lg">Create your first product</a>
  </div>`;
}

function renderEmptyProducts() {
  return `<div class="empty-state">
    <div class="empty-state-icon">${Icons.html('products', 32)}</div>
    <p class="empty-state-title">No products yet</p>
    <p class="empty-state-body">Create your first product to begin tracking real profitability.</p>
    <a href="#/products/new" class="btn btn--primary">Create your first product</a>
  </div>`;
}
