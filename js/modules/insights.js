const InsightsPage = (() => {

  // ─── Rules Engine ───────────────────────────────────────────────────────────
  const RULES = [
    {
      id: 'low-margin',
      priority: 'high',
      check(products, business) {
        return products
          .filter(p => p.pricing && p.pricing.margin >= 0 && p.pricing.margin < 30 && p.pricing.sellingPrice > 0)
          .map(p => ({
            type: 'warning',
            title: 'Low margin: ' + Format.truncate(p.name, 30),
            body: `Margin is ${p.pricing.margin.toFixed(0)}%. Target range for healthy pricing is 40–60%.`,
            action: { label: 'Reprice', route: '/products/' + p.id },
            productId: p.id
          }));
      }
    },
    {
      id: 'below-hourly-target',
      priority: 'high',
      check(products, business) {
        const target = business.targetHourlyRate || 18;
        const sym = business.currencySymbol || '$';
        return products
          .filter(p => p.pricing && p.pricing.effectiveHourlyRate !== null && p.pricing.effectiveHourlyRate < target && (p.labor && (p.labor.hours > 0 || p.labor.minutes > 0)))
          .map(p => ({
            type: 'warning',
            title: 'Underpaid: ' + Format.truncate(p.name, 30),
            body: `You earn ${sym}${(p.pricing.effectiveHourlyRate || 0).toFixed(2)}/hr — below your ${sym}${target} target.`,
            action: { label: 'Review', route: '/products/' + p.id },
            productId: p.id
          }));
      }
    },
    {
      id: 'no-overhead',
      priority: 'medium',
      check(products, business) {
        const withoutOverhead = products.filter(p => {
          const o = p.overhead;
          if (!o) return true;
          if (o.mode === 'simple') return !o.monthlyTotal;
          if (o.mode === 'detailed') return !o.items || !o.items.some(i => i.monthlyCost > 0);
          return !o.allocationPercentage;
        });
        if (!withoutOverhead.length) return [];
        return [{
          type: 'info',
          title: `${withoutOverhead.length} product${withoutOverhead.length > 1 ? 's' : ''} missing overhead costs`,
          body: `Studio rent, electricity, subscriptions — these are real costs. Including overhead ensures you're not pricing yourself out of profit.`,
          action: { label: 'Fix this', route: '/products/' + withoutOverhead[0].id }
        }];
      }
    },
    {
      id: 'stale-materials',
      priority: 'medium',
      check(products, business) {
        const stale = Store.getMaterials().filter(m => Format.daysSince(m.lastUpdatedAt) > 30);
        if (!stale.length) return [];
        return [{
          type: 'warning',
          title: `${stale.length} material price${stale.length > 1 ? 's' : ''} may be outdated`,
          body: `${stale.slice(0, 3).map(m => Format.sanitize(m.name)).join(', ')}${stale.length > 3 ? ' and more' : ''} — last updated over 30 days ago. Supplier prices change; your costs might be wrong.`,
          action: { label: 'Update library', route: '/library' }
        }];
      }
    },
    {
      id: 'best-performer',
      priority: 'low',
      check(products, business) {
        const sym = business.currencySymbol || '$';
        const priced = products.filter(p => p.pricing && p.pricing.margin > 0);
        if (priced.length < 2) return [];
        const best = priced.reduce((a, b) => a.pricing.margin > b.pricing.margin ? a : b);
        return [{
          type: 'success',
          title: `Best performer: ${Format.truncate(best.name, 30)}`,
          body: `${best.pricing.margin.toFixed(0)}% margin — your most profitable product. Consider making more of these or creating a bundle.`,
          action: { label: 'Open', route: '/products/' + best.id }
        }];
      }
    },
    {
      id: 'pricing-consistency',
      priority: 'low',
      check(products, business) {
        const priced = products.filter(p => p.pricing && p.pricing.sellingPrice > 0);
        if (priced.length < 3) return [];
        const margins = priced.map(p => p.pricing.margin);
        const avg = margins.reduce((a, b) => a + b, 0) / margins.length;
        const variance = margins.reduce((s, m) => s + Math.pow(m - avg, 2), 0) / margins.length;
        const stdDev = Math.sqrt(variance);
        if (stdDev < 15) return [];
        return [{
          type: 'info',
          title: 'Inconsistent margins across products',
          body: `Margins range from ${Math.min(...margins).toFixed(0)}% to ${Math.max(...margins).toFixed(0)}%. Consistent pricing builds a stronger brand.`,
          action: { label: 'Use simulator', route: '/simulator' }
        }];
      }
    },
    {
      id: 'missing-labor',
      priority: 'medium',
      check(products, business) {
        const noLabor = products.filter(p => !p.labor || ((p.labor.hours || 0) === 0 && (p.labor.minutes || 0) === 0));
        if (!noLabor.length) return [];
        return [{
          type: 'warning',
          title: `${noLabor.length} product${noLabor.length > 1 ? 's' : ''} have no labor time recorded`,
          body: `Your time has value. Without labor costs, you may be significantly underpricing.`,
          action: { label: 'Fix this', route: '/products/' + noLabor[0].id + '/labor' }
        }];
      }
    },
    {
      id: 'wholesale-opportunity',
      priority: 'low',
      check(products, business) {
        const sym = business.currencySymbol || '$';
        const highMargin = products.filter(p => p.pricing && p.pricing.margin >= 65);
        if (highMargin.length < 2) return [];
        return [{
          type: 'info',
          title: 'Wholesale opportunity',
          body: `${highMargin.length} of your products have margins above 65%. These could support wholesale pricing while remaining profitable.`,
          action: { label: 'Learn more', route: '/simulator' }
        }];
      }
    },
    {
      id: 'all-healthy',
      priority: 'low',
      check(products, business) {
        if (!products.length) return [];
        const allHealthy = products.every(p => p.pricing && p.pricing.margin >= 40 && p.pricing.sellingPrice > 0);
        if (!allHealthy) return [];
        return [{
          type: 'success',
          title: 'Your pricing is in great shape! ✨',
          body: `All products have margins above 40%. You're pricing like a pro.`,
        }];
      }
    }
  ];

  function runEngine(products, business) {
    const dismissed = Store.get('ui.dismissedInsights') || [];
    const all = [];
    for (const rule of RULES) {
      try {
        const results = rule.check(products, business);
        results.forEach(r => { r._ruleId = rule.id; r._priority = rule.priority; });
        all.push(...results);
      } catch(e) {}
    }
    // Filter dismissed, sort by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return all
      .filter(i => !dismissed.includes(i._ruleId + ':' + (i.productId || '')))
      .sort((a, b) => (priorityOrder[a._priority] || 2) - (priorityOrder[b._priority] || 2));
  }

  function render(container) {
    const products = Store.getProducts();
    const business = Store.get('business') || {};
    const sym = business.currencySymbol || '$';
    const insights = runEngine(products, business);

    const highCount = insights.filter(i => i._priority === 'high').length;
    const medCount = insights.filter(i => i._priority === 'medium').length;

    container.innerHTML = `
      <div class="page-inner">
        <div class="page-module-header">
          <h1 class="text-h2">Insights</h1>
          <p class="text-body text-secondary">
            ${insights.length === 0 ? 'No issues found — everything looks great.' :
              `${insights.length} insight${insights.length > 1 ? 's' : ''} found${highCount > 0 ? ` · ${highCount} high priority` : ''}`}
          </p>
        </div>

        ${products.length === 0 ? `
          <div class="empty-state">
            <div class="empty-state-icon">${Icons.html('insights', 36)}</div>
            <p class="empty-state-title">No data yet</p>
            <p class="empty-state-body">Create products to get personalized pricing insights.</p>
            <a href="#/products/new" class="btn btn--primary">Create a product</a>
          </div>` : `

          ${highCount > 0 ? `
          <div class="insight-group">
            <p class="insight-group-label">High Priority</p>
            <div class="stagger-children">
              ${insights.filter(i => i._priority === 'high').map((ins, idx) => renderInsightCard(ins, idx)).join('')}
            </div>
          </div>` : ''}

          ${medCount > 0 ? `
          <div class="insight-group">
            <p class="insight-group-label">Suggestions</p>
            <div class="stagger-children">
              ${insights.filter(i => i._priority === 'medium').map((ins, idx) => renderInsightCard(ins, idx)).join('')}
            </div>
          </div>` : ''}

          <div class="insight-group">
            <p class="insight-group-label">Observations</p>
            <div class="stagger-children">
              ${insights.filter(i => i._priority === 'low').map((ins, idx) => renderInsightCard(ins, idx)).join('')}
            </div>
          </div>

          <!-- Summary stats -->
          <div style="margin-top:32px;padding-top:24px;border-top:1px solid var(--color-border-default);">
            <p class="text-label text-secondary" style="text-transform:uppercase;letter-spacing:0.06em;margin-bottom:16px;">Overview</p>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:12px;">
              ${renderStatCard('Total Products', products.length, '')}
              ${renderStatCard('Avg Margin', (products.filter(p => p.pricing).reduce((s, p) => s + (p.pricing.margin || 0), 0) / Math.max(1, products.filter(p => p.pricing).length)).toFixed(1), '%')}
              ${renderStatCard('Healthy (≥40%)', products.filter(p => p.pricing && p.pricing.margin >= 40).length, ' products')}
              ${renderStatCard('Avg $/hr', sym + (products.filter(p => p.pricing && p.pricing.effectiveHourlyRate).reduce((s, p, _, a) => s + p.pricing.effectiveHourlyRate / a.length, 0)).toFixed(2), '')}
            </div>
          </div>`}
      </div>`;

    // Bind dismiss buttons
    container.querySelectorAll('[data-dismiss-insight]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const key = btn.dataset.dismissInsight;
        const dismissed = Store.get('ui.dismissedInsights') || [];
        if (!dismissed.includes(key)) dismissed.push(key);
        Store.set('ui.dismissedInsights', dismissed);
        const card = btn.closest('.insight-card');
        if (card) { card.style.opacity = '0'; card.style.transform = 'translateY(-8px)'; setTimeout(() => { card.remove(); }, 200); }
      });
    });
  }

  function renderInsightCard(ins, idx) {
    const iconMap = {
      warning: 'alert-circle',
      info:    'info',
      success: 'check-circle',
      error:   'x-circle',
    };
    const colorMap = {
      warning: { bg: 'var(--color-amber-50)',  border: 'var(--color-amber-200)',  icon: 'var(--color-amber-600)',  left: 'var(--color-amber-500)' },
      info:    { bg: 'var(--color-indigo-50)', border: 'var(--color-indigo-100)', icon: 'var(--color-indigo-500)', left: 'var(--color-indigo-400)' },
      success: { bg: 'var(--color-teal-50)',   border: 'var(--color-teal-100)',   icon: 'var(--color-teal-600)',   left: 'var(--color-teal-500)'   },
      error:   { bg: 'var(--color-red-50)',    border: 'var(--color-red-100)',    icon: 'var(--color-red-500)',    left: 'var(--color-red-500)'    },
    };
    const c = colorMap[ins.type] || colorMap.info;
    const dismissKey = ins._ruleId + ':' + (ins.productId || '');
    return `<div class="insight-card page-enter" data-insight-type="${ins.type}" style="
      margin-bottom:10px;
      animation-delay:${idx * 40}ms;
      transition:opacity 200ms ease, transform 200ms ease;
      background:${c.bg};
      border:1px solid ${c.border};
      border-left:3px solid ${c.left};
      border-radius:10px;
      padding:14px 16px;
    ">
      <div style="display:flex;align-items:flex-start;gap:12px;">
        <span style="color:${c.icon};flex-shrink:0;margin-top:1px;">${Icons.html(iconMap[ins.type] || 'info', 16)}</span>
        <div style="flex:1;min-width:0;">
          <div style="font-size:14px;font-weight:600;color:var(--color-text-primary);line-height:1.3;margin-bottom:4px;">${Format.sanitize(ins.title)}</div>
          <p style="font-size:13px;color:var(--color-text-secondary);line-height:1.5;margin:0;">${Format.sanitize(ins.body)}</p>
          ${ins.action ? `<a href="#${ins.action.route}" class="btn btn--ghost btn--sm" style="margin-top:10px;font-size:12px;">${Format.sanitize(ins.action.label)} →</a>` : ''}
        </div>
        <button class="btn btn--ghost btn--icon" style="width:24px;height:24px;flex-shrink:0;opacity:0.5;border-radius:6px;" data-dismiss-insight="${dismissKey}" aria-label="Dismiss">${Icons.html('x', 12)}</button>
      </div>
    </div>`;
  }

  function renderStatCard(label, value, suffix) {
    return `<div class="card" style="padding:16px;text-align:center;">
      <p class="text-caption text-secondary" style="margin-bottom:4px;">${label}</p>
      <p class="text-price-sm">${value}${suffix}</p>
    </div>`;
  }

  return { render };
})();
