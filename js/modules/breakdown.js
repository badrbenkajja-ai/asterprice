const BreakdownSection = {
  init(product, container) { this.render(product, container); },

  render(product, container) {
    const pricing = product.pricing || Calculator.computeAll(product);
    const sym = Store.get('business.currencySymbol') || '$';
    const { materials = 0, labor = 0, packaging = 0, overhead = 0, totalFees = 0, netProfit = 0, sellingPrice = 0, margin = 0, recommendedPrice = 0 } = pricing;
    const price = sellingPrice || recommendedPrice || 0;

    const segments = [
      { id: 'materials', label: 'Materials',  value: materials,  color: Charts.SEG_COLORS.materials },
      { id: 'labor',     label: 'Labor',       value: labor,      color: Charts.SEG_COLORS.labor },
      { id: 'packaging', label: 'Packaging',   value: packaging,  color: Charts.SEG_COLORS.packaging },
      { id: 'overhead',  label: 'Overhead',    value: overhead,   color: Charts.SEG_COLORS.overhead },
      { id: 'fees',      label: 'Fees',        value: totalFees,  color: Charts.SEG_COLORS.fees },
      { id: 'profit',    label: 'Profit',      value: netProfit > 0 ? netProfit : 0, color: Charts.SEG_COLORS.profit },
    ].filter(s => s.value > 0);

    const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
    const etsyListingPrice = pricing.etsyListingPrice || 0;
    const wholesale = pricing.wholesalePrice;
    const effectiveRate = pricing.effectiveHourlyRate;

    container.innerHTML = `
      <!-- Primary price output -->
      <div class="pricing-output-card card" style="background:linear-gradient(135deg,var(--color-indigo-600),var(--color-indigo-500));color:#fff;margin-bottom:24px;padding:28px 32px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:16px;">
          <div>
            <p style="opacity:0.8;font-size:13px;margin-bottom:4px;">Recommended Selling Price</p>
            <div class="text-price-display" id="bd-main-price">${sym}${price.toFixed(2)}</div>
            <p style="opacity:0.75;font-size:12px;margin-top:6px;">${Format.marginLabel(margin)} — ${margin.toFixed(1)}% margin</p>
          </div>
          <div style="text-align:right;">
            ${etsyListingPrice > 0 ? `<p style="opacity:0.8;font-size:12px;margin-bottom:4px;">Marketplace listing price</p><div class="text-price-sm" style="color:#fff;">${sym}${etsyListingPrice.toFixed(2)}</div>` : ''}
          </div>
        </div>
      </div>

      <!-- Stacked bar -->
      <div class="card bd-card">
        <div class="bd-card-title">Cost Breakdown</div>
        <canvas id="breakdown-bar" style="width:100%;height:48px;display:block;"></canvas>
        <div id="breakdown-legend" class="bd-legend">
          ${segments.map(seg => {
            const pct = ((seg.value / total) * 100).toFixed(1);
            return `<div class="bd-legend-item">
              <span class="bd-legend-dot" style="background:${seg.color};"></span>
              <span class="text-body-sm text-secondary">${seg.label}</span>
              <span class="text-data">${sym}${seg.value.toFixed(2)} (${pct}%)</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <!-- Detailed rows table -->
      <div class="card bd-card">
        <div class="bd-card-title">Detailed Breakdown</div>
        <table class="bd-table">
          <thead>
            <tr>
              <th>Component</th>
              <th>Amount</th>
              <th>% of Price</th>
            </tr>
          </thead>
          <tbody>
            ${this._detailRow('Materials', materials, price, sym, '#9E98F2')}
            ${this._detailRow('Labor', labor, price, sym, '#FF6B6B')}
            ${this._detailRow('Packaging', packaging, price, sym, '#FFD93D')}
            ${this._detailRow('Overhead', overhead, price, sym, '#8FE0DF')}
            <tr class="bd-subtotal">
              <td class="text-label">Direct Cost</td>
              <td>${sym}${(materials + labor + packaging + overhead).toFixed(2)}</td>
              <td>${price > 0 ? (((materials + labor + packaging + overhead) / price) * 100).toFixed(1) : 0}%</td>
            </tr>
            ${this._detailRow('Marketplace Fees', totalFees, price, sym, '#94A3B8')}
            <tr class="bd-total">
              <td>Your Profit</td>
              <td style="color:${netProfit >= 0 ? 'var(--color-teal-600)' : 'var(--color-red-500)'};">${sym}${netProfit.toFixed(2)}</td>
              <td>${margin.toFixed(1)}%</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Secondary metrics row -->
      <div class="breakdown-summary-cards" style="margin-bottom:20px;">
        <div class="card" style="padding:16px;text-align:center;">
          <p class="text-caption text-secondary">Break-even</p>
          <p class="text-price-sm">${sym}${(pricing.directCost || 0).toFixed(2)}</p>
        </div>
        <div class="card" style="padding:16px;text-align:center;">
          <p class="text-caption text-secondary">Hourly Rate</p>
          <p class="text-price-sm" style="color:${effectiveRate !== null && effectiveRate >= (Store.get('business.targetHourlyRate') || 18) ? 'var(--color-teal-600)' : 'var(--color-amber-600)'};">
            ${effectiveRate !== null && effectiveRate !== undefined ? sym + effectiveRate.toFixed(2) : '—'}
          </p>
        </div>
        <div class="card" style="padding:16px;text-align:center;">
          <p class="text-caption text-secondary">Margin</p>
          <p class="text-price-sm" style="color:${Format.marginColor(margin)}">${margin.toFixed(1)}%</p>
        </div>
        ${wholesale ? `<div class="card" style="padding:16px;text-align:center;">
          <p class="text-caption text-secondary">Wholesale</p>
          <p class="text-price-sm">${sym}${wholesale.toFixed(2)}</p>
        </div>` : ''}
      </div>

      <!-- Manual price override -->
      <div class="card" style="padding:20px 24px;">
        <div class="text-h5" style="margin-bottom:4px;">Override Price</div>
        <p class="text-caption text-secondary" style="margin-bottom:16px;">Lock in a custom selling price and see how the numbers change.</p>
        <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
          <div class="input-group" style="flex:0 0 auto;">
            <label class="input-label" for="manual-price">Custom price</label>
            <div class="input-wrap">
              <span class="input-prefix">${sym}</span>
              <input type="number" id="manual-price" class="input" style="padding-left:28px;max-width:150px;" value="${pricing._manualPrice ? pricing._manualPrice.toFixed(2) : ''}" min="0" step="0.50" placeholder="${price.toFixed(2)}">
            </div>
          </div>
          <button class="btn btn--primary" id="apply-manual-price" type="button">Apply</button>
          ${pricing._manualPrice ? `<button class="btn btn--ghost" id="clear-manual-price" type="button">Reset to recommended</button>` : ''}
        </div>
        <div id="manual-price-impact" style="margin-top:12px;font-size:13px;color:var(--color-text-secondary);"></div>
      </div>`;

    // Draw chart
    requestAnimationFrame(() => {
      const canvas = document.getElementById('breakdown-bar');
      if (canvas) Charts.drawStackedBar(canvas, segments);
    });

    // Manual price override
    const applyBtn = document.getElementById('apply-manual-price');
    if (applyBtn) applyBtn.addEventListener('click', () => {
      const input = document.getElementById('manual-price');
      const val = parseFloat(input.value);
      if (isNaN(val) || val <= 0) return;
      const updated = Calculator.computeForPrice(val, product);
      const impactEl = document.getElementById('manual-price-impact');
      if (impactEl) {
        const color = updated.margin >= 40 ? 'var(--color-teal-600)' : updated.margin >= 20 ? 'var(--color-amber-600)' : 'var(--color-red-500)';
        impactEl.innerHTML = `At ${sym}${val.toFixed(2)}: <span style="color:${color};">${updated.margin.toFixed(1)}% margin</span>, ${sym}${updated.netProfit.toFixed(2)} profit${updated.effectiveHourlyRate ? ', ' + sym + updated.effectiveHourlyRate.toFixed(2) + '/hr' : ''}.`;
      }
      if (!product.pricing) product.pricing = {};
      product.pricing._manualPrice = val;
      product.pricing = Calculator.computeAll(product);
      Store.saveProduct(product);
      EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
      EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
      Toast.show({ type: 'success', title: 'Price updated', duration: 2000 });
    });

    const clearBtn = document.getElementById('clear-manual-price');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      if (!product.pricing) product.pricing = {};
      delete product.pricing._manualPrice;
      product.pricing = Calculator.computeAll(product);
      Store.saveProduct(product);
      EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
      EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
      this.render(product, container);
    });

    // Refresh on calculation update
    const unsub = EventBus.on(EventBus.EVENTS.CALCULATION_COMPLETE, updatedProduct => {
      if (updatedProduct.id !== product.id) return;
      const mainPrice = document.getElementById('bd-main-price');
      if (mainPrice) mainPrice.textContent = sym + ((updatedProduct.pricing && updatedProduct.pricing.sellingPrice) || 0).toFixed(2);
    });
    container._cleanup = unsub;
  },

  _detailRow(label, value, price, sym, color) {
    if (value <= 0) return '';
    const pct = price > 0 ? ((value / price) * 100).toFixed(1) : '0.0';
    return `<tr>
      <td>
        <span class="bd-legend-dot" style="background:${color};display:inline-block;margin-right:6px;vertical-align:middle;"></span>
        <span class="text-body-sm">${label}</span>
      </td>
      <td>${sym}${value.toFixed(2)}</td>
      <td class="text-secondary">${pct}%</td>
    </tr>`;
  }
};
