const FeesSection = {
  init(product, container) { this.render(product, container); },

  render(product, container) {
    const f = product.fees || {};
    const p = f.platforms || {};
    const etsy = p.etsy || { enabled: true, listingFee: 0.20, transactionFee: 0.065, paymentFee: 0.03, paymentFixed: 0.25, offsiteAds: null };
    const cf = p.craftFair || { enabled: false, boothFee: 0, productsPerEvent: 10 };
    const custom = p.custom || [];
    const sym = Store.get('business.currencySymbol') || '$';
    const price = (product.pricing && (product.pricing.sellingPrice || product.pricing.recommendedPrice)) || 0;

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:24px;">Configure where you sell and let AsterPrice factor the fees into your pricing.</p>

      <!-- Etsy Platform -->
      <div class="card platform-card">
        <div class="platform-card-header" style="margin-bottom:${etsy.enabled ? '20px' : '0'};">
          <div class="platform-card-identity">
            <span class="platform-card-emoji">🛍️</span>
            <div>
              <div class="text-h5">Etsy</div>
              <div class="text-caption text-secondary">Listing, transaction & payment processing fees</div>
            </div>
          </div>
          <label class="toggle" aria-label="Enable Etsy fees">
            <input type="checkbox" id="etsy-enabled" ${etsy.enabled ? 'checked' : ''}>
            <span class="toggle-track"><span class="toggle-thumb"></span></span>
          </label>
        </div>
        <div id="etsy-details" style="${etsy.enabled ? '' : 'display:none;'}">
          <div class="platform-card-fields">
            <div class="input-group">
              <label class="input-label" for="etsy-listing">Listing fee</label>
              <div class="input-wrap"><span class="input-prefix">${sym}</span><input type="number" id="etsy-listing" class="input" style="padding-left:28px;height:40px;" value="${etsy.listingFee || 0.20}" min="0" step="0.01" placeholder="0.20"></div>
              <span class="input-helper">Per listing (${sym}0.20 standard)</span>
            </div>
            <div class="input-group">
              <label class="input-label" for="etsy-transaction">Transaction fee</label>
              <div class="input-wrap"><input type="number" id="etsy-transaction" class="input" style="height:40px;padding-right:36px;" value="${(etsy.transactionFee * 100).toFixed(1)}" min="0" max="30" step="0.1" placeholder="6.5"><span class="input-suffix">%</span></div>
              <span class="input-helper">6.5% standard</span>
            </div>
            <div class="input-group">
              <label class="input-label" for="etsy-payment-pct">Payment processing %</label>
              <div class="input-wrap"><input type="number" id="etsy-payment-pct" class="input" style="height:40px;padding-right:36px;" value="${(etsy.paymentFee * 100).toFixed(1)}" min="0" max="10" step="0.1" placeholder="3"><span class="input-suffix">%</span></div>
            </div>
            <div class="input-group">
              <label class="input-label" for="etsy-payment-fixed">Payment processing fixed</label>
              <div class="input-wrap"><span class="input-prefix">${sym}</span><input type="number" id="etsy-payment-fixed" class="input" style="padding-left:28px;height:40px;" value="${etsy.paymentFixed || 0.25}" min="0" step="0.01" placeholder="0.25"></div>
            </div>
          </div>
          <div class="input-group" style="margin-top:12px;">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <input type="checkbox" id="etsy-offsite" ${etsy.offsiteAds ? 'checked' : ''} style="width:14px;height:14px;">
              <span class="text-body-sm">Include Offsite Ads fee (15%)</span>
            </label>
          </div>
          <div id="etsy-fee-summary" style="margin-top:12px;">
            ${price > 0 ? this._buildEtsyFeeSummary(price, etsy, sym) : `<p class="text-caption text-tertiary" style="margin:0;padding:4px 0;">Complete your costs and pricing goals to see fee estimates here.</p>`}
          </div>
        </div>
      </div>

      <!-- Craft Fair -->
      <div class="card platform-card">
        <div class="platform-card-header" style="margin-bottom:${cf.enabled ? '20px' : '0'};">
          <div class="platform-card-identity">
            <span class="platform-card-emoji">⛺</span>
            <div>
              <div class="text-h5">Craft Fairs & Markets</div>
              <div class="text-caption text-secondary">Booth fee spread across products</div>
            </div>
          </div>
          <label class="toggle" aria-label="Enable craft fair fees">
            <input type="checkbox" id="cf-enabled" ${cf.enabled ? 'checked' : ''}>
            <span class="toggle-track"><span class="toggle-thumb"></span></span>
          </label>
        </div>
        <div id="cf-details" style="${cf.enabled ? '' : 'display:none;'}">
          <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;">
            <div class="input-group">
              <label class="input-label" for="cf-booth">Booth fee per event</label>
              <div class="input-wrap"><span class="input-prefix">${sym}</span><input type="number" id="cf-booth" class="input" style="padding-left:28px;max-width:130px;" value="${cf.boothFee || 0}" min="0" step="5" placeholder="75"></div>
            </div>
            <div class="input-group">
              <label class="input-label" for="cf-products">Products sold per event</label>
              <input type="number" id="cf-products" class="input input--number" style="max-width:110px;" value="${cf.productsPerEvent || 10}" min="1" placeholder="10">
              <span class="input-helper">Cost per item: ${sym}${cf.productsPerEvent > 0 ? ((cf.boothFee || 0) / cf.productsPerEvent).toFixed(2) : '0.00'}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Custom Platforms -->
      <div class="card" style="padding:20px 24px;margin-bottom:16px;">
        <div class="text-h5" style="margin-bottom:4px;">Other platforms</div>
        <p class="text-caption text-secondary" style="margin-bottom:16px;">Add Shopify, Amazon Handmade, Instagram, etc.</p>
        <div id="custom-platforms-list">
          ${custom.map((c, i) => this._customPlatformRow(c, i, sym)).join('')}
        </div>
        <button class="btn btn--ghost" id="add-custom-platform" type="button" style="font-size:13px;">
          ${Icons.html('plus', 14)} Add platform
        </button>
      </div>

      <!-- Tax -->
      <div class="card" style="padding:20px 24px;">
        <div class="text-h5" style="margin-bottom:16px;">Sales Tax</div>
        <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;">
          <div class="input-group">
            <label class="input-label" for="tax-rate">Tax rate</label>
            <div class="input-wrap"><input type="number" id="tax-rate" class="input input--number" style="max-width:100px;" value="${(f.taxRate || 0) * 100}" min="0" max="30" step="0.1" placeholder="0"><span class="input-suffix">%</span></div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding-bottom:4px;">
            <input type="checkbox" id="tax-inclusive" ${f.taxInclusive ? 'checked' : ''} style="width:14px;height:14px;">
            <span class="text-body-sm">Tax included in price</span>
          </label>
        </div>
      </div>`;

    this._bind(product, etsy, cf, custom, sym);
  },

  _customPlatformRow(c, i, sym) {
    return `<div class="custom-platform-row" data-custom-idx="${i}" style="display:flex;gap:12px;align-items:flex-end;margin-bottom:12px;flex-wrap:wrap;">
      <div class="input-group" style="flex:2;min-width:120px;">
        <label class="input-label">Platform name</label>
        <input type="text" class="input" style="height:36px;" value="${Format.sanitize(c.name||'')}" placeholder="Platform" data-cfield="name">
      </div>
      <div class="input-group" style="flex:1;min-width:90px;">
        <label class="input-label">% fee</label>
        <div class="input-wrap"><input type="number" class="input" style="height:36px;padding-right:28px;" value="${c.percentage||0}" min="0" max="50" step="0.1" placeholder="0" data-cfield="percentage"><span class="input-suffix" style="font-size:11px;">%</span></div>
      </div>
      <div class="input-group" style="flex:1;min-width:90px;">
        <label class="input-label">Fixed fee</label>
        <div class="input-wrap"><span class="input-prefix" style="font-size:11px;">${sym}</span><input type="number" class="input" style="height:36px;padding-left:22px;" value="${c.fixed||0}" min="0" step="0.01" placeholder="0.00" data-cfield="fixed"></div>
      </div>
      <button class="btn btn--ghost btn--icon" style="width:36px;height:36px;flex-shrink:0;" data-remove-custom="${i}" type="button">${Icons.html('x', 12)}</button>
    </div>`;
  },

  _bind(product, etsy, cf, custom, sym) {
    const save = () => {
      product.fees = {
        platforms: { etsy: { ...etsy }, craftFair: { ...cf }, custom: [...custom] },
        taxRate: parseFloat(document.getElementById('tax-rate').value) / 100 || 0,
        taxInclusive: document.getElementById('tax-inclusive').checked
      };
      product.pricing = Calculator.computeAll(product);
      Store.saveProduct(product);
      EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
      EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
      const feeSum = document.getElementById('etsy-fee-summary');
      if (feeSum && etsy.enabled) {
        const updPrice = (product.pricing.sellingPrice || product.pricing.recommendedPrice) || 0;
        feeSum.innerHTML = updPrice > 0
          ? FeesSection._buildEtsyFeeSummary(updPrice, etsy, sym)
          : '<p class="text-caption text-tertiary" style="margin:0;padding:4px 0;">Complete your costs and pricing goals to see fee estimates here.</p>';
      }
    };

    // Etsy toggle
    const etsyEnabled = document.getElementById('etsy-enabled');
    if (etsyEnabled) etsyEnabled.addEventListener('change', () => {
      etsy.enabled = etsyEnabled.checked;
      const det = document.getElementById('etsy-details');
      if (det) det.style.display = etsyEnabled.checked ? '' : 'none';
      save();
    });
    const bindEtsy = (id, field, isPercent) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        etsy[field] = parseFloat(el.value) / (isPercent ? 100 : 1) || 0;
        save();
      });
    };
    bindEtsy('etsy-listing', 'listingFee', false);
    bindEtsy('etsy-transaction', 'transactionFee', true);
    bindEtsy('etsy-payment-pct', 'paymentFee', true);
    bindEtsy('etsy-payment-fixed', 'paymentFixed', false);
    const offsiteEl = document.getElementById('etsy-offsite');
    if (offsiteEl) offsiteEl.addEventListener('change', () => { etsy.offsiteAds = offsiteEl.checked ? 0.15 : null; save(); });

    // Craft Fair toggle
    const cfEnabled = document.getElementById('cf-enabled');
    if (cfEnabled) cfEnabled.addEventListener('change', () => {
      cf.enabled = cfEnabled.checked;
      const det = document.getElementById('cf-details');
      if (det) det.style.display = cfEnabled.checked ? '' : 'none';
      save();
    });
    const cfBooth = document.getElementById('cf-booth');
    const cfProducts = document.getElementById('cf-products');
    if (cfBooth) cfBooth.addEventListener('input', () => { cf.boothFee = parseFloat(cfBooth.value) || 0; save(); });
    if (cfProducts) cfProducts.addEventListener('input', () => { cf.productsPerEvent = parseInt(cfProducts.value) || 1; save(); });

    // Custom platforms
    const addCustom = document.getElementById('add-custom-platform');
    if (addCustom) addCustom.addEventListener('click', () => {
      custom.push({ id: Store.genId('plat'), name: '', percentage: 0, fixed: 0, enabled: true });
      document.getElementById('custom-platforms-list').innerHTML = custom.map((c, i) => this._customPlatformRow(c, i, sym)).join('');
      this._bindCustomRows(custom, save);
    });
    this._bindCustomRows(custom, save);

    // Tax
    const taxRate = document.getElementById('tax-rate');
    const taxIncl = document.getElementById('tax-inclusive');
    if (taxRate) taxRate.addEventListener('input', save);
    if (taxIncl) taxIncl.addEventListener('change', save);
  },

  _buildEtsyFeeSummary(price, e, sym) {
    const listing = e.listingFee || 0;
    const transaction = price * (e.transactionFee || 0);
    const paymentPct = price * (e.paymentFee || 0);
    const paymentFixed = e.paymentFixed || 0;
    const offsite = e.offsiteAds ? price * e.offsiteAds : 0;
    const total = listing + transaction + paymentPct + paymentFixed + offsite;
    const row = (label, val) => val <= 0 ? '' : `
      <div style="display:flex;justify-content:space-between;align-items:center;padding:3px 0;">
        <span class="text-caption text-secondary">${label}</span>
        <span class="text-caption" style="font-variant-numeric:tabular-nums;">${sym}${val.toFixed(2)}</span>
      </div>`;
    return `<div style="background:var(--color-surface-sunken);border-radius:var(--radius-sm);padding:10px 14px;">
      <p class="text-caption text-tertiary" style="margin:0 0 8px 0;">At ${sym}${price.toFixed(2)} selling price:</p>
      ${row('Listing fee', listing)}
      ${row('Transaction fee', transaction)}
      ${paymentPct + paymentFixed > 0 ? row('Payment processing', paymentPct + paymentFixed) : ''}
      ${offsite > 0 ? row('Offsite Ads (15%)', offsite) : ''}
      <div style="border-top:1px solid var(--color-border-default);margin:7px 0 5px;"></div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="text-caption" style="font-weight:600;">Total Etsy fees</span>
        <span class="text-caption" style="font-weight:600;font-variant-numeric:tabular-nums;">${sym}${total.toFixed(2)}</span>
      </div>
    </div>`;
  },

  _bindCustomRows(custom, save) {
    document.querySelectorAll('.custom-platform-row').forEach(row => {
      const idx = parseInt(row.dataset.customIdx);
      row.querySelectorAll('[data-cfield]').forEach(input => {
        input.addEventListener('input', () => {
          const f = input.dataset.cfield;
          if (f === 'name') custom[idx].name = input.value;
          else custom[idx][f] = parseFloat(input.value) || 0;
          save();
        });
      });
      const removeBtn = row.querySelector('[data-remove-custom]');
      if (removeBtn) removeBtn.addEventListener('click', () => {
        custom.splice(idx, 1);
        const list = document.getElementById('custom-platforms-list');
        if (list) { const sym = Store.get('business.currencySymbol') || '$'; list.innerHTML = custom.map((c, i) => this._customPlatformRow(c, i, sym)).join(''); this._bindCustomRows(custom, save); }
        save();
      });
    });
  }
};
