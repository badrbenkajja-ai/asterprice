const PricingSection = {
  init(product, container) { this.render(product, container); },

  render(product, container) {
    const g = product.goals || { method: 'margin', targetMarginPct: 50, targetProfitAmt: 0, targetMarkupPct: 100, wholesaleEnabled: false, wholesaleMultiplier: 0.5 };
    const sym = Store.get('business.currencySymbol') || '$';
    const directCost = Calculator.computeDirectCost(product);
    const pricing = product.pricing || {};

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Choose how you want to calculate your recommended price.</p>

      <!-- Method selector -->
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px;margin-bottom:28px;">
        ${[
          { value: 'margin', label: 'Target Margin', desc: 'Keep X% of each sale', icon: 'percent' },
          { value: 'profit', label: 'Fixed Profit', desc: 'Make $X per sale', icon: 'dollar-sign' },
          { value: 'markup', label: 'Markup', desc: 'Cost × multiplier', icon: 'trending' },
        ].map(m => `
          <div class="card card--interactive ${g.method === m.value ? 'card--selected' : ''}" data-method="${m.value}" role="button" tabindex="0" style="padding:16px;cursor:pointer;${g.method === m.value ? 'border-color:var(--color-indigo-400);background:var(--color-indigo-50);' : ''}">
            <div style="color:var(--color-indigo-500);margin-bottom:8px;">${Icons.html(m.icon, 20)}</div>
            <div class="text-label-lg">${m.label}</div>
            <div class="text-caption text-secondary" style="margin-top:2px;">${m.desc}</div>
          </div>`).join('')}
      </div>

      <!-- Inputs per method -->
      <div id="pg-margin-input" style="${g.method === 'margin' ? '' : 'display:none;'}">
        <div class="input-group" style="max-width:320px;">
          <label class="input-label" for="margin-target">Target margin</label>
          <div class="input-wrap">
            <input type="range" id="margin-slider" class="range-input" min="10" max="90" step="1" value="${g.targetMarginPct || 50}" style="flex:1;">
            <input type="number" id="margin-target" class="input input--number" style="width:72px;height:40px;" min="1" max="99" value="${g.targetMarginPct || 50}">
            <span class="input-suffix">%</span>
          </div>
          <span class="input-helper" id="margin-help">Margin = profit ÷ selling price</span>
        </div>
        <div class="chip-list" style="margin-top:8px;">
          <button class="chip" data-margin="40">40% — min</button>
          <button class="chip" data-margin="50">50% — standard</button>
          <button class="chip" data-margin="65">65% — premium</button>
          <button class="chip" data-margin="75">75% — luxury</button>
        </div>
      </div>

      <div id="pg-profit-input" style="${g.method === 'profit' ? '' : 'display:none;'}">
        <div class="input-group" style="max-width:200px;">
          <label class="input-label" for="profit-target">Profit per unit</label>
          <div class="input-wrap">
            <span class="input-prefix">${sym}</span>
            <input type="number" id="profit-target" class="input" style="padding-left:28px;" value="${g.targetProfitAmt || 0}" min="0" step="0.50" placeholder="10.00">
          </div>
        </div>
      </div>

      <div id="pg-markup-input" style="${g.method === 'markup' ? '' : 'display:none;'}">
        <div class="input-group" style="max-width:260px;">
          <label class="input-label" for="markup-target">Markup percentage</label>
          <div class="input-wrap">
            <input type="number" id="markup-target" class="input input--number" style="padding-right:36px;" value="${g.targetMarkupPct || 100}" min="1" step="5" placeholder="100">
            <span class="input-suffix">%</span>
          </div>
          <span class="input-helper">Price = cost × (1 + markup%)</span>
        </div>
        <div class="chip-list" style="margin-top:8px;">
          <button class="chip" data-markup="50">1.5× cost</button>
          <button class="chip" data-markup="100">2× cost</button>
          <button class="chip" data-markup="200">3× cost</button>
        </div>
      </div>

      <!-- Result card -->
      <div class="card" style="margin-top:24px;background:var(--color-indigo-50);border-color:var(--color-indigo-200);padding:20px 24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <p class="text-label text-secondary">Recommended price</p>
            <p class="text-price-lg" id="pg-rec-price">${sym}${(pricing.recommendedPrice || 0).toFixed(2)}</p>
          </div>
          <div style="text-align:right;">
            <p class="text-label text-secondary">Your cost</p>
            <p class="text-data">${sym}${directCost.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <!-- Price rounding -->
      <div style="margin-top:24px;">
        <label class="input-label" style="margin-bottom:8px;display:block;">Price rounding</label>
        <div class="chip-list">
          ${[['none','Exact'],['0.99','X.99'],['0.95','X.95'],['dollar','Whole $'],['five','$5 steps']].map(([val, label]) =>
            `<button class="chip ${(g.roundingRule||'none') === val ? 'chip--selected' : ''}" data-round="${val}" type="button">${label}</button>`).join('')}
        </div>
      </div>

      <!-- Wholesale toggle -->
      <div class="card" style="margin-top:24px;padding:20px 24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div class="text-h5">Wholesale Pricing</div>
            <p class="text-caption text-secondary">Auto-calculate a wholesale rate for bulk buyers</p>
          </div>
          <label class="toggle">
            <input type="checkbox" id="wholesale-toggle" ${g.wholesaleEnabled ? 'checked' : ''}>
            <span class="toggle-track"><span class="toggle-thumb"></span></span>
          </label>
        </div>
        <div id="wholesale-details" style="${g.wholesaleEnabled ? 'margin-top:16px;' : 'display:none;margin-top:16px;'}">
          <div class="input-group" style="max-width:200px;">
            <label class="input-label" for="wholesale-mult">Wholesale multiplier</label>
            <div class="input-wrap">
              <input type="number" id="wholesale-mult" class="input input--number" value="${g.wholesaleMultiplier || 0.5}" min="0.1" max="1" step="0.05" placeholder="0.5">
              <span class="input-suffix">×</span>
            </div>
            <span class="input-helper" id="wholesale-price-hint" style="color:var(--color-indigo-600);font-weight:500;"></span>
          </div>
        </div>
      </div>`;

    this._bind(product, g, sym, directCost);
  },

  _bind(product, g, sym, directCost) {
    const save = () => {
      product.goals = { ...g };
      product.pricing = Calculator.computeAll(product);
      const el = document.getElementById('pg-rec-price');
      if (el) el.textContent = sym + (product.pricing.recommendedPrice || 0).toFixed(2);
      // Wholesale hint
      if (g.wholesaleEnabled && product.pricing.wholesalePrice) {
        const hint = document.getElementById('wholesale-price-hint');
        if (hint) hint.textContent = 'Wholesale: ' + sym + product.pricing.wholesalePrice.toFixed(2);
      }
      Store.saveProduct(product);
      EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
      EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
    };

    // Method cards
    document.querySelectorAll('[data-method]').forEach(card => {
      card.addEventListener('click', () => {
        g.method = card.dataset.method;
        document.querySelectorAll('[data-method]').forEach(c => {
          c.classList.remove('card--selected');
          c.style.borderColor = ''; c.style.background = '';
        });
        card.classList.add('card--selected');
        card.style.borderColor = 'var(--color-indigo-400)';
        card.style.background = 'var(--color-indigo-50)';
        ['pg-margin-input','pg-profit-input','pg-markup-input'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
        const showId = g.method === 'margin' ? 'pg-margin-input' : g.method === 'profit' ? 'pg-profit-input' : 'pg-markup-input';
        const el = document.getElementById(showId); if (el) el.style.display = '';
        save();
      });
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') card.click(); });
    });

    // Margin slider + input sync
    const slider = document.getElementById('margin-slider');
    const marginInput = document.getElementById('margin-target');
    if (slider && marginInput) {
      slider.addEventListener('input', () => { marginInput.value = slider.value; g.targetMarginPct = parseFloat(slider.value); save(); });
      marginInput.addEventListener('input', () => { slider.value = marginInput.value; g.targetMarginPct = parseFloat(marginInput.value) || 50; save(); });
    }
    document.querySelectorAll('[data-margin]').forEach(btn => {
      btn.addEventListener('click', () => {
        g.targetMarginPct = parseFloat(btn.dataset.margin);
        if (slider) slider.value = g.targetMarginPct;
        if (marginInput) marginInput.value = g.targetMarginPct;
        save();
      });
    });

    // Profit input
    const profitInput = document.getElementById('profit-target');
    if (profitInput) profitInput.addEventListener('input', () => { g.targetProfitAmt = parseFloat(profitInput.value) || 0; save(); });

    // Markup input
    const markupInput = document.getElementById('markup-target');
    if (markupInput) markupInput.addEventListener('input', () => { g.targetMarkupPct = parseFloat(markupInput.value) || 100; save(); });
    document.querySelectorAll('[data-markup]').forEach(btn => {
      btn.addEventListener('click', () => {
        g.targetMarkupPct = parseFloat(btn.dataset.markup);
        if (markupInput) markupInput.value = g.targetMarkupPct;
        save();
      });
    });

    // Rounding
    document.querySelectorAll('[data-round]').forEach(btn => {
      btn.addEventListener('click', () => {
        g.roundingRule = btn.dataset.round;
        document.querySelectorAll('[data-round]').forEach(b => b.classList.remove('chip--selected'));
        btn.classList.add('chip--selected');
        save();
      });
    });

    // Wholesale
    const wsToggle = document.getElementById('wholesale-toggle');
    if (wsToggle) wsToggle.addEventListener('change', () => {
      g.wholesaleEnabled = wsToggle.checked;
      const det = document.getElementById('wholesale-details');
      if (det) det.style.display = wsToggle.checked ? 'block' : 'none';
      save();
    });
    const wsMult = document.getElementById('wholesale-mult');
    if (wsMult) wsMult.addEventListener('input', () => { g.wholesaleMultiplier = parseFloat(wsMult.value) || 0.5; save(); });
  }
};
