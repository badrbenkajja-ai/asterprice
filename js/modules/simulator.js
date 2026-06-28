const SimulatorPage = (() => {
  let _product = null;
  let _currentPrice = 0;

  function render(container, queryParams) {
    const products = Store.getProducts().filter(p => p.pricing);
    const sym = Store.get('business.currencySymbol') || '$';

    // Pre-select product if query param passed
    const preselect = queryParams && queryParams.productId;
    if (preselect) _product = Store.getProduct(preselect);
    if (!_product && products.length) _product = products[0];

    container.innerHTML = `
      <div class="page-inner">
        <div class="page-module-header">
          <h1 class="text-h2">Pricing Simulator</h1>
          <p class="text-body text-secondary">Drag the price slider and see every number update in real time.</p>
        </div>

        <!-- Product selector -->
        <div class="input-group" style="margin-bottom:28px;max-width:360px;">
          <label class="input-label" for="sim-product-select">Product</label>
          <select id="sim-product-select" class="input" ${!products.length ? 'disabled' : ''}>
            ${products.length === 0 ? '<option>No products yet — create one first</option>' :
              products.map(p => `<option value="${p.id}" ${_product && _product.id === p.id ? 'selected' : ''}>${Format.sanitize(p.name)}</option>`).join('')}
          </select>
        </div>

        ${!_product ? `
          <div class="empty-state">
            <div class="empty-state-icon">${Icons.html('simulator', 36)}</div>
            <p class="empty-state-title">No products to simulate</p>
            <p class="empty-state-body">Create and price a product first, then come back to explore scenarios.</p>
            <a href="#/products/new" class="btn btn--primary">Create a product</a>
          </div>` : renderSimulatorBody(sym)}
      </div>`;

    // Bind product select
    const sel = document.getElementById('sim-product-select');
    if (sel) sel.addEventListener('change', () => {
      _product = Store.getProduct(sel.value);
      render(container, null);
    });

    if (_product) bindSimulator(container, sym);
  }

  function renderSimulatorBody(sym) {
    if (!_product) return '';
    const pricing = _product.pricing || Calculator.computeAll(_product);
    const directCost = pricing.directCost || pricing.totalCost || 0;
    const recPrice = pricing.recommendedPrice || directCost * 2;
    _currentPrice = pricing.sellingPrice || recPrice;
    const maxPrice = Math.max(_currentPrice * 2.5, recPrice * 3, 100);
    const target = Store.get('business.targetHourlyRate') || 18;

    return `
      <!-- Main slider -->
      <div class="card sim-slider-card">
        <div class="sim-slider-header">
          <div>
            <p class="text-label text-secondary">Selling Price</p>
            <span class="text-price-display" id="sim-price-display">${sym}${_currentPrice.toFixed(2)}</span>
          </div>
          <div class="sim-slider-info">
            <p class="text-caption text-tertiary">Recommended: <span class="text-data">${sym}${recPrice.toFixed(2)}</span></p>
            <p class="text-caption text-tertiary">Break-even: <span class="text-data">${sym}${directCost.toFixed(2)}</span></p>
          </div>
        </div>
        <input type="range" id="sim-slider" class="range-input" min="${directCost}" max="${maxPrice.toFixed(2)}" step="0.25" value="${_currentPrice.toFixed(2)}" style="width:100%;">
        <div style="display:flex;justify-content:space-between;margin-top:var(--space-1);">
          <span class="text-caption text-tertiary">Break-even: ${sym}${directCost.toFixed(2)}</span>
          <span class="text-caption text-tertiary">Max: ${sym}${maxPrice.toFixed(2)}</span>
        </div>
        <div class="chip-list" style="margin-top:var(--space-4);">
          <button class="chip" data-sim-price="${directCost.toFixed(2)}">Break-even</button>
          <button class="chip" data-sim-price="${(recPrice * 0.8).toFixed(2)}">80% rec.</button>
          <button class="chip" data-sim-price="${recPrice.toFixed(2)}">Recommended</button>
          <button class="chip" data-sim-price="${(recPrice * 1.25).toFixed(2)}">125%</button>
          <button class="chip" data-sim-price="${(recPrice * 1.5).toFixed(2)}">1.5\xD7</button>
        </div>
      </div>

      <!-- Metrics grid -->
      <div class="sim-metrics-grid">
        <div class="card sim-metric-card">
          <p class="text-caption text-secondary">Margin</p>
          <p class="text-price-sm" id="sim-margin" style="color:var(--color-teal-500);">0%</p>
          <p class="text-caption text-tertiary" id="sim-margin-label"></p>
        </div>
        <div class="card sim-metric-card">
          <p class="text-caption text-secondary">Net Profit</p>
          <p class="text-price-sm" id="sim-profit">${sym}0.00</p>
        </div>
        <div class="card sim-metric-card">
          <p class="text-caption text-secondary">Total Fees</p>
          <p class="text-price-sm text-secondary" id="sim-fees">${sym}0.00</p>
        </div>
        <div class="card sim-metric-card">
          <p class="text-caption text-secondary">Hourly Rate</p>
          <p class="text-price-sm" id="sim-hourly">—</p>
        </div>
      </div>

      <!-- Cost stacked bar -->
      <div class="card sim-chart-card">
        <div class="text-h5" style="margin-bottom:var(--space-3);">Price Breakdown at this Price</div>
        <canvas id="sim-bar" style="width:100%;height:40px;display:block;"></canvas>
        <div id="sim-bar-legend" class="sim-bar-legend"></div>
      </div>

      <!-- What-if table -->
      <div class="card sim-table-card">
        <div class="text-h5" style="margin-bottom:var(--space-3);">Scenario Comparison</div>
        <div style="overflow-x:auto;">
          <table id="sim-scenario-table" class="sim-scenario-table">
            <thead>
              <tr>
                <th>Price</th>
                <th>Margin</th>
                <th>Profit</th>
                <th>$/hr</th>
                <th>Fees</th>
              </tr>
            </thead>
            <tbody id="sim-scenario-tbody"></tbody>
          </table>
        </div>
        <button class="btn btn--ghost" id="sim-apply-price" style="margin-top:var(--space-4);">Apply this price to product</button>
      </div>`;
  }

  function bindSimulator(container, sym) {
    const slider = document.getElementById('sim-slider');
    if (!slider) return;

    function update(price) {
      _currentPrice = price;
      const result = Calculator.computeForPrice(price, _product);

      // Price display
      const priceDisplay = document.getElementById('sim-price-display');
      if (priceDisplay) priceDisplay.textContent = sym + price.toFixed(2);

      // Metrics
      const marginEl = document.getElementById('sim-margin');
      const marginLabel = document.getElementById('sim-margin-label');
      const profitEl = document.getElementById('sim-profit');
      const feesEl = document.getElementById('sim-fees');
      const hourlyEl = document.getElementById('sim-hourly');
      const target = Store.get('business.targetHourlyRate') || 18;

      if (marginEl) {
        marginEl.textContent = result.margin.toFixed(1) + '%';
        marginEl.style.color = Format.marginColor(result.margin);
      }
      if (marginLabel) marginLabel.textContent = Format.marginLabel(result.margin);
      if (profitEl) {
        profitEl.textContent = sym + result.netProfit.toFixed(2);
        profitEl.style.color = result.netProfit >= 0 ? 'var(--color-teal-600)' : 'var(--color-red-500)';
      }
      if (feesEl) feesEl.textContent = sym + result.fees.total.toFixed(2);
      if (hourlyEl && result.effectiveHourlyRate !== null) {
        hourlyEl.textContent = sym + result.effectiveHourlyRate.toFixed(2);
        hourlyEl.style.color = result.effectiveHourlyRate >= target ? 'var(--color-teal-600)' : 'var(--color-amber-600)';
      } else if (hourlyEl) {
        hourlyEl.textContent = '—';
        hourlyEl.style.color = '';
      }

      // Stacked bar
      const canvas = document.getElementById('sim-bar');
      const legend = document.getElementById('sim-bar-legend');
      if (canvas) {
        const directCost = result.directCost || 0;
        const totalFees = result.fees.total || 0;
        const profit = result.netProfit > 0 ? result.netProfit : 0;
        const segments = [
          { id: 'cost', label: 'Cost', value: directCost, color: '#9E98F2' },
          { id: 'fees', label: 'Fees', value: totalFees, color: '#94A3B8' },
          { id: 'profit', label: 'Profit', value: profit, color: '#4ECDC4' },
        ].filter(s => s.value > 0);
        Charts.drawStackedBar(canvas, segments);
        if (legend) {
          legend.innerHTML = segments.map(seg => {
            const pct = price > 0 ? ((seg.value / price) * 100).toFixed(0) : 0;
            return `<div class="sim-bar-legend-item"><span style="width:8px;height:8px;border-radius:2px;background:${seg.color};display:inline-block;flex-shrink:0;"></span><span class="text-secondary">${seg.label}:</span><span class="text-data">${sym}${seg.value.toFixed(2)} (${pct}%)</span></div>`;
          }).join('');
        }
      }

      // Scenario table
      updateScenarioTable(price, sym);
    }

    slider.addEventListener('input', () => update(parseFloat(slider.value)));

    // Quick chips
    container.querySelectorAll('[data-sim-price]').forEach(chip => {
      chip.addEventListener('click', () => {
        const p = parseFloat(chip.dataset.simPrice);
        slider.value = p;
        update(p);
      });
    });

    // Apply price
    const applyBtn = document.getElementById('sim-apply-price');
    if (applyBtn) applyBtn.addEventListener('click', () => {
      if (!_product) return;
      if (!_product.pricing) _product.pricing = {};
      _product.pricing._manualPrice = _currentPrice;
      _product.pricing = Calculator.computeAll(_product);
      Store.saveProduct(_product);
      Toast.show({ type: 'success', title: 'Price applied', body: Format.currency(_currentPrice, sym), duration: 2500 });
    });

    // Initial render
    update(_currentPrice);
  }

  function updateScenarioTable(currentPrice, sym) {
    const tbody = document.getElementById('sim-scenario-tbody');
    if (!tbody || !_product) return;
    const scenarios = [0.7, 0.85, 1.0, 1.15, 1.3].map(mult => {
      const p = (_product.pricing && _product.pricing.recommendedPrice || currentPrice) * mult;
      return Calculator.computeForPrice(p, _product);
    });
    const target = Store.get('business.targetHourlyRate') || 18;

    tbody.innerHTML = scenarios.map(s => {
      const isCurrent = Math.abs(s.price - currentPrice) < 0.26;
      const rowStyle = isCurrent ? 'background:var(--color-indigo-50);font-weight:600;' : '';
      const marginColor = Format.marginColor(s.margin);
      return `<tr style="border-bottom:1px solid var(--color-border-default);${rowStyle}" data-sim-row="${s.price.toFixed(2)}">
        <td style="padding:8px 0;">${isCurrent ? '→ ' : ''}${sym}${s.price.toFixed(2)}</td>
        <td style="padding:8px 12px;text-align:right;color:${marginColor};">${s.margin.toFixed(0)}%</td>
        <td style="padding:8px 12px;text-align:right;color:${s.netProfit >= 0 ? 'var(--color-teal-600)' : 'var(--color-red-500)'};">${sym}${s.netProfit.toFixed(2)}</td>
        <td style="padding:8px 12px;text-align:right;color:${s.effectiveHourlyRate !== null && s.effectiveHourlyRate >= target ? 'var(--color-teal-600)' : 'var(--color-amber-600)'};">${s.effectiveHourlyRate !== null ? sym + s.effectiveHourlyRate.toFixed(2) : '—'}</td>
        <td style="padding:8px 12px;text-align:right;" class="text-secondary">${sym}${s.fees.total.toFixed(2)}</td>
      </tr>`;
    }).join('');

    tbody.querySelectorAll('[data-sim-row]').forEach(row => {
      row.addEventListener('click', () => {
        const p = parseFloat(row.dataset.simRow);
        const slider = document.getElementById('sim-slider');
        if (slider) { slider.value = p; slider.dispatchEvent(new Event('input')); }
      });
    });
  }

  return { render };
})();
