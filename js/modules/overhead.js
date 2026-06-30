const OverheadSection = {
  init(product, container) { this.render(product, container); },

  render(product, container) {
    const o = product.overhead || { mode: 'simple', monthlyTotal: 0, productsPerMonth: 20, items: [], allocationMethod: 'per-product', allocationPercentage: 10 };
    const sym = Store.get('business.currencySymbol') || '$';
    const alloc = Calculator.computeOverheadAllocation(product, Calculator.computeMaterialCost(product) + Calculator.computeLaborCost(product) + Calculator.computePackagingCost(product));

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Spread your studio costs across every product you make.</p>

      <!-- Mode toggle -->
      <div class="input-group" style="margin-bottom:24px;">
        <label class="input-label">Overhead Mode</label>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <label class="radio-option ${o.mode === 'simple' ? 'radio-option--selected' : ''}">
            <input type="radio" name="oh-mode" value="simple" ${o.mode === 'simple' ? 'checked' : ''}> Simple total
          </label>
          <label class="radio-option ${o.mode === 'detailed' ? 'radio-option--selected' : ''}">
            <input type="radio" name="oh-mode" value="detailed" ${o.mode === 'detailed' ? 'checked' : ''}> Line items
          </label>
          <label class="radio-option ${o.mode === 'percentage' ? 'radio-option--selected' : ''}">
            <input type="radio" name="oh-mode" value="percentage" ${o.mode === 'percentage' ? 'checked' : ''}> % of direct cost
          </label>
        </div>
      </div>

      <!-- Simple mode -->
      <div id="oh-simple" style="${o.mode === 'simple' ? '' : 'display:none;'}">
        <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;margin-bottom:16px;">
          <div class="input-group">
            <label class="input-label" for="oh-total">Monthly overhead total</label>
            <div class="input-wrap">
              <span class="input-prefix">${sym}</span>
              <input type="number" id="oh-total" class="input" style="padding-left:32px;max-width:160px;" value="${o.monthlyTotal || 0}" min="0" step="1" placeholder="0">
            </div>
          </div>
          <div class="input-group">
            <label class="input-label" for="oh-products">Products made per month</label>
            <input type="number" id="oh-products" class="input input--number" style="max-width:120px;" value="${o.productsPerMonth || 20}" min="1" placeholder="20">
          </div>
        </div>
        <div class="chip-list">
          <button class="chip" data-oh-preset="studio">Studio rent ${sym}200</button>
          <button class="chip" data-oh-preset="utilities">Utilities ${sym}80</button>
          <button class="chip" data-oh-preset="etsy">Platform sub ${sym}10</button>
        </div>
      </div>

      <!-- Detailed mode -->
      <div id="oh-detailed" style="${o.mode === 'detailed' ? '' : 'display:none;'}">
        <div class="data-table">
          <table>
            <thead><tr>
              <th>Expense</th>
              <th style="width:130px;" class="cell-number">Monthly Cost</th>
              <th style="width:40px;"></th>
            </tr></thead>
            <tbody id="oh-items-tbody"></tbody>
          </table>
          <div class="table-add-row" id="add-oh-item" role="button" tabindex="0">${Icons.html('plus', 14)} Add expense</div>
          <div class="table-subtotal-row" id="oh-items-total">Monthly total: ${sym}0.00</div>
        </div>
        <div style="margin-top:16px;display:flex;gap:12px;align-items:flex-end;">
          <div class="input-group">
            <label class="input-label" for="oh-products-detail">Products per month</label>
            <input type="number" id="oh-products-detail" class="input input--number" style="max-width:120px;" value="${o.productsPerMonth || 20}" min="1" placeholder="20">
          </div>
        </div>
        <div class="chip-list" style="margin-top:12px;">
          ${['Studio Rent','Electricity','Internet','Subscription','Insurance','Tools & Equipment','Website','Platform Subscription'].map(n => `<button class="chip" data-oh-add="${n}" type="button">${n}</button>`).join('')}
        </div>
      </div>

      <!-- Percentage mode -->
      <div id="oh-pct" style="${o.mode === 'percentage' ? '' : 'display:none;'}">
        <div class="input-group">
          <label class="input-label" for="oh-pct-val">Overhead as % of direct cost</label>
          <div class="input-wrap">
            <input type="number" id="oh-pct-val" class="input input--number" style="max-width:100px;" value="${o.allocationPercentage || 10}" min="0" max="200" placeholder="10">
            <span class="input-suffix">%</span>
          </div>
          <span class="input-helper">Common range: 10–30%</span>
        </div>
        <div class="chip-list">
          <button class="chip" data-oh-pct="10">10% (low)</button>
          <button class="chip" data-oh-pct="20">20% (medium)</button>
          <button class="chip" data-oh-pct="30">30% (high)</button>
        </div>
      </div>

      <!-- Result card -->
      <div class="card result-metric-card" style="margin-top:24px;">
        <div>
          <p class="text-label text-secondary">Overhead per product</p>
          <p class="text-price-md" id="oh-result">${sym}${alloc.toFixed(2)}</p>
        </div>
        <p class="text-caption text-secondary" id="oh-subtext" style="max-width:220px;text-align:right;"></p>
      </div>`;

    this._renderItems(o, sym, product);
    this._bind(product, o, sym);
  },

  _renderItems(o, sym, product) {
    const tbody = document.getElementById('oh-items-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    (o.items || []).forEach((item, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="text" class="input" style="height:36px;font-size:13px;" value="${Format.sanitize(item.name)}" placeholder="Expense name" data-field="name"></td>
        <td class="cell-number"><div class="input-wrap"><span class="input-prefix" style="font-size:12px;">${sym}</span><input type="number" class="input input--number" style="height:36px;width:108px;padding-left:20px;" value="${item.monthlyCost||''}" placeholder="0.00" min="0" step="1" data-field="monthlyCost"></div></td>
        <td class="cell-actions"><button class="btn btn--ghost btn--icon" style="width:32px;height:32px;" type="button">${Icons.html('x', 12)}</button></td>`;
      tr.querySelectorAll('[data-field]').forEach(input => {
        input.addEventListener('input', () => {
          if (input.dataset.field === 'name') o.items[idx].name = input.value;
          else o.items[idx].monthlyCost = parseFloat(input.value) || 0;
          this._updateItemsTotal(o, sym);
          this._updateResult(product, o, sym);
        });
      });
      tr.querySelector('.btn').addEventListener('click', () => {
        o.items.splice(idx, 1);
        this._renderItems(o, sym, product);
        this._updateItemsTotal(o, sym);
        this._updateResult(product, o, sym);
      });
      tbody.appendChild(tr);
    });
    this._updateItemsTotal(o, sym);
  },

  _updateItemsTotal(o, sym) {
    const el = document.getElementById('oh-items-total');
    if (el) el.textContent = 'Monthly total: ' + sym + (o.items || []).reduce((s, i) => s + (i.monthlyCost || 0), 0).toFixed(2);
  },

  _updateResult(product, o, sym) {
    product.overhead = o;
    const directSub = Calculator.computeMaterialCost(product) + Calculator.computeLaborCost(product) + Calculator.computePackagingCost(product);
    const alloc = Calculator.computeOverheadAllocation(product, directSub);
    const el = document.getElementById('oh-result');
    if (el) el.textContent = sym + alloc.toFixed(2);
    const sub = document.getElementById('oh-subtext');
    if (sub) {
      if (o.mode === 'simple' || o.mode === 'detailed') {
        const total = o.mode === 'simple' ? (o.monthlyTotal || 0) : (o.items || []).reduce((s, i) => s + (i.monthlyCost || 0), 0);
        sub.textContent = sym + total.toFixed(2) + ' ÷ ' + (o.productsPerMonth || 20) + ' products';
      } else {
        sub.textContent = (o.allocationPercentage || 10) + '% of ' + sym + directSub.toFixed(2) + ' direct cost';
      }
    }
    product.pricing = Calculator.computeAll(product);
    Store.saveProduct(product);
    EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
    EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
  },

  _bind(product, o, sym) {
    // Mode toggle
    const allRadios = document.querySelectorAll('[name="oh-mode"]');
    allRadios.forEach(radio => {
      radio.addEventListener('change', () => {
        o.mode = radio.value;
        // Update radio option visual state
        allRadios.forEach(r => {
          r.closest('.radio-option')?.classList.toggle('radio-option--selected', r === radio);
        });
        ['oh-simple','oh-detailed','oh-pct'].forEach(id => {
          const el = document.getElementById(id);
          if (el) el.style.display = 'none';
        });
        const showId = radio.value === 'simple' ? 'oh-simple' : radio.value === 'detailed' ? 'oh-detailed' : 'oh-pct';
        const showEl = document.getElementById(showId);
        if (showEl) showEl.style.display = '';
        this._updateResult(product, o, sym);
      });
    });
    // Simple mode inputs
    const ohTotal = document.getElementById('oh-total');
    const ohProducts = document.getElementById('oh-products');
    if (ohTotal) ohTotal.addEventListener('input', () => { o.monthlyTotal = parseFloat(ohTotal.value) || 0; this._updateResult(product, o, sym); });
    if (ohProducts) ohProducts.addEventListener('input', () => { o.productsPerMonth = parseInt(ohProducts.value) || 1; this._updateResult(product, o, sym); });
    // Presets
    document.querySelectorAll('[data-oh-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const vals = { studio: 200, utilities: 80, etsy: 10 };
        o.monthlyTotal = (o.monthlyTotal || 0) + (vals[btn.dataset.ohPreset] || 0);
        if (ohTotal) ohTotal.value = o.monthlyTotal;
        this._updateResult(product, o, sym);
      });
    });
    // Detailed add
    const addItem = document.getElementById('add-oh-item');
    if (addItem) {
      const addRow = () => {
        o.items = o.items || [];
        o.items.push({ name: '', monthlyCost: 0 });
        this._renderItems(o, sym, product);
        this._updateResult(product, o, sym);
      };
      addItem.addEventListener('click', addRow);
      addItem.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && addRow());
    }
    document.querySelectorAll('[data-oh-add]').forEach(chip => {
      chip.addEventListener('click', () => {
        o.items = o.items || [];
        o.items.push({ name: chip.dataset.ohAdd, monthlyCost: 0 });
        this._renderItems(o, sym, product);
        this._updateResult(product, o, sym);
      });
    });
    const ohProductsDetail = document.getElementById('oh-products-detail');
    if (ohProductsDetail) ohProductsDetail.addEventListener('input', () => { o.productsPerMonth = parseInt(ohProductsDetail.value) || 1; this._updateResult(product, o, sym); });
    // Pct mode
    const pctVal = document.getElementById('oh-pct-val');
    if (pctVal) pctVal.addEventListener('input', () => { o.allocationPercentage = parseFloat(pctVal.value) || 0; this._updateResult(product, o, sym); });
    document.querySelectorAll('[data-oh-pct]').forEach(btn => {
      btn.addEventListener('click', () => {
        o.allocationPercentage = parseFloat(btn.dataset.ohPct);
        if (pctVal) pctVal.value = o.allocationPercentage;
        this._updateResult(product, o, sym);
      });
    });
  }
};
