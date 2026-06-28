const Onboarding = (() => {
  // State
  let step = 1;
  let selectedCraft = '';
  let firstProductData = {};

  // Craft definitions with emoji and quick-add chips
  const CRAFTS = {
    candles:    { emoji: '🕯️', label: 'Candles',    chips: ['Soy Wax', 'Fragrance Oil', 'Wick', 'Glass Jar', 'Label', 'Box'] },
    soap:       { emoji: '🧼', label: 'Soap',       chips: ['Lye', 'Carrier Oils', 'Fragrance', 'Mold', 'Label', 'Wrapper'] },
    jewelry:    { emoji: '💍', label: 'Jewelry',    chips: ['Metal Wire', 'Beads', 'Clasps', 'Solder', 'Box', 'Tag'] },
    crochet:    { emoji: '🧶', label: 'Crochet',    chips: ['Yarn', 'Fiberfill', 'Safety Eyes', 'Bag', 'Tag'] },
    bakery:     { emoji: '🍰', label: 'Bakery',     chips: ['Flour', 'Eggs', 'Butter', 'Sugar', 'Box', 'Sticker'] },
    resin:      { emoji: '🔮', label: 'Resin',      chips: ['Resin', 'Hardener', 'Pigment', 'Mold', 'Gloves'] },
    pottery:    { emoji: '🏺', label: 'Pottery',    chips: ['Clay', 'Glaze', 'Kiln Cost', 'Box', 'Tissue Paper'] },
    embroidery: { emoji: '🪡', label: 'Embroidery', chips: ['Fabric', 'Thread', 'Hoop', 'Stabilizer', 'Frame', 'Bag'] },
    other:      { emoji: '✨', label: 'Other',      chips: ['Material 1', 'Material 2', 'Packaging', 'Labels'] },
  };

  function show() {
    const overlay = document.getElementById('onboarding-overlay');
    overlay.removeAttribute('hidden');
    showStep(1);
  }

  function showStep(n) {
    step = n;
    const content = document.getElementById('onboarding-content');
    content.innerHTML = `
      <div class="ob-shell">
        <div class="ob-main">
          ${buildProgress()}
          ${getStepHTML(n)}
        </div>
        <div class="ob-panel">
          ${getPanelHTML(n)}
        </div>
      </div>`;
    bindStep(n);
  }

  // ─── Progress stepper ──────────────────────────────────────────────────────
  function buildProgress() {
    const labels = ['Your craft', 'Your shop', 'First product', 'Price'];
    const steps = [1, 2, 3, 4].map((i, idx) => {
      const done   = i < step;
      const active = i === step;
      const cls    = done ? 'ob-progress-step--done' : active ? 'ob-progress-step--active' : '';
      const dot    = done ? '✓' : i;
      const line   = i < 4 ? '<div class="ob-progress-line"></div>' : '';
      return `
        <div class="ob-progress-step ${cls}">
          <div class="ob-progress-dot">${dot}</div>
          <span class="ob-progress-label">${labels[idx]}</span>
        </div>${line}`;
    }).join('');
    return `<nav class="ob-progress" aria-label="Setup progress">${steps}</nav>`;
  }

  // ─── Right panel per step ──────────────────────────────────────────────────
  function getPanelHTML(n) {
    switch (n) {
      case 1: return getPanelStep1();
      case 2: return getPanelStep2();
      case 3: return getPanelStep3();
      case 4: return getPanelStep4();
      default: return '';
    }
  }

  function getPanelStep1() {
    const emojis = Object.values(CRAFTS).map((c, i) =>
      `<span class="ob-float-emoji" style="animation-delay:${i * 60}ms">${c.emoji}</span>`
    ).join('');
    return `
      <div class="ob-panel-inner ob-panel-brand">
        <div class="ob-brand-wordmark">
          <div class="ob-brand-dot">✦</div>
          <span class="ob-brand-wordmark-text">AsterPrice</span>
        </div>
        <h2 class="ob-panel-headline">Price with<br>confidence.</h2>
        <p class="ob-panel-sub">Built for handmade sellers who are tired of guessing their prices.</p>
        <div class="ob-craft-float-grid">${emojis}</div>
        <div class="ob-panel-stats">
          <div class="ob-panel-stat">
            <span class="ob-stat-num">9</span>
            <span class="ob-stat-label">Craft types</span>
          </div>
          <div class="ob-panel-stat-sep"></div>
          <div class="ob-panel-stat">
            <span class="ob-stat-num">100%</span>
            <span class="ob-stat-label">Offline &amp; private</span>
          </div>
          <div class="ob-panel-stat-sep"></div>
          <div class="ob-panel-stat">
            <span class="ob-stat-num">∞</span>
            <span class="ob-stat-label">Products</span>
          </div>
        </div>
      </div>`;
  }

  function getPanelStep2() {
    const features = [
      ['Know your real costs', 'Materials, labor, packaging — tracked per product, automatically.'],
      ['Prices that pay you fairly', 'Set margin goals and get a recommended price instantly.'],
      ['Marketplace fees included', 'Listing, transaction, and payment processing — all calculated automatically.'],
      ['Works 100% offline', 'Your data never leaves your device. No account needed.'],
    ];
    const rows = features.map(([title, body], i) => `
      <div class="ob-feature-row" style="animation-delay:${i * 60}ms">
        <div class="ob-feature-icon">✓</div>
        <div>
          <div class="ob-feature-title">${title}</div>
          <div class="ob-feature-body">${body}</div>
        </div>
      </div>`).join('');
    return `
      <div class="ob-panel-inner ob-panel-features">
        <p class="ob-panel-eyebrow">What you'll unlock</p>
        <div class="ob-features-list">${rows}</div>
      </div>`;
  }

  function getPanelStep3() {
    const sym = Store.get('business.currencySymbol') || '$';
    return `
      <div class="ob-panel-inner ob-panel-live">
        <p class="ob-panel-eyebrow">Live estimate</p>
        <div class="ob-live-cost-card">
          <div class="ob-live-cost-label">Cost to make one</div>
          <div class="ob-live-cost-value" id="ob-live-cost">${sym}0.00</div>
          <p class="ob-live-cost-sub">Your selling price will be higher.<br>We'll add margin and fees next.</p>
        </div>
        <div class="ob-tip-row">
          <span class="ob-tip-icon">💡</span>
          <span class="ob-tip-text">Enter your costs on the left — this estimate updates in real time.</span>
        </div>
      </div>`;
  }

  function getPanelStep4() {
    const sym        = Store.get('business.currencySymbol') || '$';
    const rate       = Store.get('business.targetHourlyRate') || 18;
    const currency   = Store.get('business.currency') || 'USD';
    const shopName   = Store.get('business.name') || 'Your Shop';
    const craft      = CRAFTS[selectedCraft] || CRAFTS.other;
    const p          = firstProductData.product;
    const pName      = p ? (p.name.length > 20 ? p.name.slice(0, 20) + '…' : p.name) : 'your product';

    return `
      <div class="ob-panel-inner ob-panel-workspace">
        <p class="ob-panel-eyebrow">Your workspace</p>
        <div class="ob-workspace-items">
          <div class="ob-workspace-item">
            <span class="ob-workspace-item-label">Shop</span>
            <span class="ob-workspace-item-val">${Format.sanitize(shopName)}</span>
          </div>
          <div class="ob-workspace-item">
            <span class="ob-workspace-item-label">Craft</span>
            <span class="ob-workspace-item-val">${craft.emoji} ${craft.label}</span>
          </div>
          <div class="ob-workspace-item">
            <span class="ob-workspace-item-label">Currency</span>
            <span class="ob-workspace-item-val">${currency} (${sym})</span>
          </div>
          <div class="ob-workspace-item">
            <span class="ob-workspace-item-label">Hourly rate</span>
            <span class="ob-workspace-item-val">${sym}${rate}/hr</span>
          </div>
          <div class="ob-workspace-item">
            <span class="ob-workspace-item-label">First product</span>
            <span class="ob-workspace-item-val">${Format.sanitize(pName)}</span>
          </div>
        </div>
        <div class="ob-workspace-divider"></div>
        <div class="ob-workspace-status">
          <div class="ob-workspace-status-dot"></div>
          <div>
            <div class="ob-workspace-status-title">Workspace Ready</div>
            <div class="ob-workspace-status-sub">Your pricing data is saved and ready to explore.</div>
          </div>
        </div>
      </div>`;
  }

  // ─── Step 1: Craft Selection ───────────────────────────────────────────────
  function getStep1HTML() {
    const cards = Object.entries(CRAFTS).map(([key, craft]) =>
      `<div class="craft-card" data-craft="${key}" role="button" tabindex="0" aria-label="Select ${craft.label}">
        <div class="craft-card-emoji">${craft.emoji}</div>
        <div class="craft-card-name">${craft.label}</div>
      </div>`
    ).join('');
    return `
      <div class="onboarding-step">
        <div class="ob-step-header">
          <h1 class="ob-heading">What do you make?</h1>
          <p class="ob-sub">We'll personalize your workspace for your craft.</p>
        </div>
        <div class="craft-grid" id="ob-craft-grid">${cards}</div>
        <p class="ob-grid-hint">Select one to continue</p>
      </div>`;
  }

  function bindStep1() {
    let advancing = false;

    document.querySelectorAll('.craft-card').forEach(card => {
      const select = () => {
        if (advancing) return;
        advancing = true;

        document.querySelectorAll('.craft-card').forEach(c =>
          c.classList.remove('craft-card--selected', 'craft-card--confirming')
        );
        card.classList.add('craft-card--selected', 'craft-card--confirming');

        const grid = document.getElementById('ob-craft-grid');
        if (grid) grid.classList.add('craft-grid--confirming');

        selectedCraft = card.dataset.craft;

        setTimeout(() => {
          Store.set('business.craft', selectedCraft);
          document.documentElement.setAttribute('data-craft', selectedCraft);
          showStep(2);
        }, 340);
      };

      card.addEventListener('click', select);
      card.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), select()));
    });
  }

  // ─── Step 2: Business Setup ────────────────────────────────────────────────
  function getStep2HTML() {
    return `
      <div class="onboarding-step">
        <div class="ob-step-header">
          <h1 class="ob-heading">Your shop</h1>
          <p class="ob-sub">This personalizes your pricing workspace.</p>
        </div>
        <div class="ob-form">
          <div class="input-group" style="margin-bottom:20px;">
            <label class="input-label" for="ob-shop-name">Shop or business name</label>
            <input type="text" id="ob-shop-name" class="input" style="font-size:16px;height:48px;" placeholder="e.g. Lavender &amp; Light Co." autocomplete="off">
          </div>
          <div class="input-group" style="margin-bottom:20px;">
            <label class="input-label" for="ob-currency">Currency</label>
            <select id="ob-currency" class="input" style="height:48px;">
              <option value="USD">USD — US Dollar ($)</option>
              <option value="EUR">EUR — Euro (€)</option>
              <option value="GBP">GBP — British Pound (£)</option>
              <option value="CAD">CAD — Canadian Dollar ($)</option>
              <option value="AUD">AUD — Australian Dollar ($)</option>
            </select>
          </div>
          <div class="input-group" style="margin-bottom:12px;">
            <label class="input-label" for="ob-rate">Target hourly rate</label>
            <div class="input-wrap" style="max-width:180px;">
              <span class="input-prefix text-secondary">$</span>
              <input type="number" id="ob-rate" class="input" style="padding-left:32px;height:48px;font-size:16px;" placeholder="18" min="0" max="500" value="18">
            </div>
            <span class="input-helper">What you'd like to earn per hour of making time.</span>
          </div>
          <div class="chip-list" style="margin-bottom:8px;">
            <button class="chip" data-rate="15" type="button">Min. wage $15</button>
            <button class="chip" data-rate="22" type="button">Living wage $22</button>
            <button class="chip" data-rate="35" type="button">Pro rate $35</button>
          </div>
        </div>
        <div class="ob-actions">
          <button class="btn btn--ghost" id="ob-back-2">← Back</button>
          <button class="btn btn--primary btn--lg" id="ob-next-2" disabled>Continue →</button>
        </div>
      </div>`;
  }

  function bindStep2() {
    const nameInput      = document.getElementById('ob-shop-name');
    const nextBtn        = document.getElementById('ob-next-2');
    const rateInput      = document.getElementById('ob-rate');
    const currencySelect = document.getElementById('ob-currency');

    nameInput.focus();
    nameInput.addEventListener('input', () => {
      nextBtn.disabled = !nameInput.value.trim();
    });

    document.querySelectorAll('[data-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        rateInput.value = btn.dataset.rate;
        rateInput.dispatchEvent(new Event('input'));
      });
    });

    document.getElementById('ob-back-2').addEventListener('click', () => showStep(1));

    nextBtn.addEventListener('click', () => {
      const symbolMap = { USD: '$', EUR: '€', GBP: '£', CAD: '$', AUD: '$' };
      const currency  = currencySelect.value;
      Store.set('business.name',            nameInput.value.trim());
      Store.set('business.currency',        currency);
      Store.set('business.currencySymbol',  symbolMap[currency] || '$');
      Store.set('business.targetHourlyRate', parseFloat(rateInput.value) || 18);
      showStep(3);
    });
  }

  // ─── Step 3: First Product (Guided) ───────────────────────────────────────
  function getStep3HTML() {
    const craft = CRAFTS[selectedCraft] || CRAFTS.other;
    const chips = craft.chips.map(c =>
      `<button class="chip" data-chip="${c}" type="button">${c}</button>`
    ).join('');
    return `
      <div class="onboarding-step">
        <div class="ob-step-header">
          <h1 class="ob-heading">Price your first product</h1>
          <p class="ob-sub">Add your materials and time — we'll do the math.</p>
        </div>
        <div class="input-group" style="margin-bottom:24px;">
          <label class="input-label" for="ob-product-name">Product name</label>
          <input type="text" id="ob-product-name" class="input" style="font-size:18px;height:52px;" placeholder="e.g. Lavender Soy Candle" autocomplete="off">
        </div>
        <div style="margin-bottom:20px;">
          <p class="text-label text-secondary" style="margin-bottom:10px;">Quick-add materials</p>
          <div class="chip-list" id="ob-chips">${chips}</div>
        </div>
        <div id="ob-material-rows" style="margin-bottom:8px;"></div>
        <button class="btn btn--ghost" id="ob-add-mat" style="margin-bottom:24px;font-size:13px;" type="button">
          ${Icons.html('plus', 14)} Add ingredient
        </button>
        <div style="margin-bottom:8px;">
          <p class="text-label text-secondary" style="margin-bottom:12px;">How long does it take to make one?</p>
          <div style="display:flex;gap:12px;align-items:center;">
            <div class="input-wrap" style="max-width:110px;">
              <input type="number" id="ob-hours" class="input input--number" placeholder="0" min="0" max="999" value="0">
              <span class="input-suffix">hrs</span>
            </div>
            <div class="input-wrap" style="max-width:110px;">
              <input type="number" id="ob-minutes" class="input input--number" placeholder="0" min="0" max="59" value="0">
              <span class="input-suffix">min</span>
            </div>
          </div>
        </div>
        <div class="ob-actions">
          <button class="btn btn--ghost" id="ob-back-3">← Back</button>
          <button class="btn btn--primary btn--lg" id="ob-next-3" disabled>See your price →</button>
        </div>
      </div>`;
  }

  function bindStep3() {
    const materials  = [];
    const nameInput  = document.getElementById('ob-product-name');
    const nextBtn    = document.getElementById('ob-next-3');
    const sym        = Store.get('business.currencySymbol') || '$';

    nameInput.focus();

    function updateCost() {
      const rate      = Store.get('business.targetHourlyRate') || 18;
      const h         = parseFloat(document.getElementById('ob-hours').value) || 0;
      const m         = parseFloat(document.getElementById('ob-minutes').value) || 0;
      const laborCost = (h + m / 60) * rate;
      const matCost   = materials.reduce((s, mat) => s + (parseFloat(mat.costInput.value) || 0), 0);
      const total     = matCost + laborCost;
      const liveCostEl = document.getElementById('ob-live-cost');
      if (liveCostEl) liveCostEl.textContent = sym + total.toFixed(2);
      firstProductData.totalCost = total;
    }

    function addMaterialRow(name = '') {
      const row = document.createElement('div');
      row.className = 'ob-mat-row';

      const nameEl = document.createElement('input');
      nameEl.type = 'text';
      nameEl.className = 'input';
      nameEl.placeholder = 'Material name';
      nameEl.value = name;
      nameEl.style.flex = '1';

      const costEl = document.createElement('input');
      costEl.type = 'number';
      costEl.className = 'input input--number';
      costEl.placeholder = '0.00';
      costEl.min = '0';
      costEl.step = '0.01';
      costEl.style.width = '110px';

      const removeBtn = document.createElement('button');
      removeBtn.className = 'btn btn--ghost btn--icon';
      removeBtn.style.cssText = 'width:36px;height:36px;flex-shrink:0;';
      removeBtn.innerHTML = Icons.html('x', 14);
      removeBtn.type = 'button';

      removeBtn.addEventListener('click', () => {
        const idx = materials.findIndex(m => m.costInput === costEl);
        if (idx >= 0) materials.splice(idx, 1);
        row.remove();
        updateCost();
      });

      costEl.addEventListener('input', updateCost);
      nameEl.addEventListener('input', () => {
        nextBtn.disabled = !nameInput.value.trim();
      });

      row.append(nameEl, costEl, removeBtn);
      document.getElementById('ob-material-rows').appendChild(row);
      materials.push({ nameInput: nameEl, costInput: costEl });
      costEl.focus();
    }

    document.querySelectorAll('#ob-chips .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        chip.classList.toggle('chip--selected');
        if (chip.classList.contains('chip--selected')) {
          chip.style.background  = 'var(--color-indigo-100)';
          chip.style.borderColor = 'var(--color-indigo-400)';
          chip.style.color       = 'var(--color-indigo-700)';
          addMaterialRow(chip.dataset.chip);
        }
      });
    });

    document.getElementById('ob-add-mat').addEventListener('click', () => addMaterialRow());
    nameInput.addEventListener('input', () => { nextBtn.disabled = !nameInput.value.trim(); });
    document.getElementById('ob-hours').addEventListener('input', updateCost);
    document.getElementById('ob-minutes').addEventListener('input', updateCost);
    document.getElementById('ob-back-3').addEventListener('click', () => showStep(2));

    nextBtn.addEventListener('click', () => {
      const mats  = materials.map(m => ({
        id:           Store.genId('mat'),
        name:         m.nameInput.value || 'Material',
        quantityUsed: 1,
        unit:         'pcs',
        unitCost:     parseFloat(m.costInput.value) || 0,
        wasteFactor:  0,
      }));
      const rate    = Store.get('business.targetHourlyRate') || 18;
      const hours   = parseInt(document.getElementById('ob-hours').value) || 0;
      const minutes = parseInt(document.getElementById('ob-minutes').value) || 0;

      const product = Store.createProduct({
        name:      nameInput.value.trim(),
        craft:     selectedCraft,
        materials: mats,
        labor:     { hours, minutes, hourlyRate: rate },
        fees: {
          platforms: {
            etsy:      { enabled: true, listingFee: 0.20, transactionFee: 0.065, paymentFee: 0.03, paymentFixed: 0.25, offsiteAds: null },
            craftFair: { enabled: false, boothFee: 0, productsPerEvent: 10 },
            custom:    [],
          },
          taxRate: 0, taxInclusive: false,
        },
        goals: {
          method: 'margin', targetMarginPct: 50, targetProfitAmt: 0, targetMarkupPct: 100,
          wholesaleEnabled: false, wholesaleMultiplier: 0.5,
        },
        overhead: {
          mode: 'simple', monthlyTotal: 0, productsPerMonth: 20, items: [],
          allocationMethod: 'per-product', allocationPercentage: 10,
        },
      });

      product.pricing = Calculator.computeAll(product);
      Store.saveProduct(product);
      firstProductData.product = product;
      showStep(4);
    });
  }

  // ─── Step 4: The Reveal ────────────────────────────────────────────────────

  function getHealthLabel(margin) {
    if (margin >= 55) return { label: 'Excellent margin',  cls: 'ob-health-badge--excellent' };
    if (margin >= 40) return { label: 'Healthy margin',    cls: 'ob-health-badge--healthy'   };
    if (margin >= 25) return { label: 'Fair margin',       cls: 'ob-health-badge--fair'      };
    return               { label: 'Thin margin',       cls: 'ob-health-badge--thin'      };
  }

  function getStep4HTML() {
    const p = firstProductData.product;
    if (!p) { finish(); return ''; }

    const pricing     = p.pricing;
    const sym         = Store.get('business.currencySymbol') || '$';
    const rate        = Store.get('business.targetHourlyRate') || 18;
    const recPrice    = pricing.recommendedPrice || 0;
    const cost        = pricing.totalCost || 0;
    const materials   = pricing.materials  || 0;
    const labor       = pricing.labor      || 0;
    const packaging   = pricing.packaging  || 0;
    const overhead    = pricing.overhead   || 0;
    const etsyFees    = (pricing.feesByPlatform && pricing.feesByPlatform.etsy) ? pricing.feesByPlatform.etsy : 0;
    const profit      = pricing.netProfit !== undefined ? pricing.netProfit : recPrice - cost - etsyFees;
    const margin      = pricing.margin || 0;
    const productName = p.name || 'your product';
    const health      = getHealthLabel(margin);

    // Build itemised lines — only show non-zero values
    const lines = [];
    if (materials > 0)  lines.push(['Materials',  materials]);
    if (labor     > 0)  lines.push(['Labor',       labor]);
    if (packaging > 0)  lines.push(['Packaging',   packaging]);
    if (overhead  > 0)  lines.push(['Overhead',    overhead]);

    const breakdownRowsHTML = lines.map(([label, val]) => `
      <div class="ob-breakdown-row">
        <span>${label}</span>
        <span>${sym}${val.toFixed(2)}</span>
      </div>`).join('');

    return `
      <div class="onboarding-step">

        <!-- Success badge -->
        <div class="ob-reveal-success" id="ob-reveal-success" style="opacity:0;transition:opacity 300ms ease;">
          <span class="ob-reveal-success-badge">✓&nbsp;&nbsp;Pricing analysis complete</span>
        </div>

        <!-- Price hero -->
        <div class="ob-reveal-hero">
          <p class="ob-reveal-for-label">Recommended price for <strong>${Format.sanitize(productName)}</strong></p>
          <div class="reveal-price" id="reveal-price">${sym}0.00</div>
          <div class="ob-reveal-price-meta" id="ob-reveal-meta" style="opacity:0;transition:opacity 300ms ease;">
            <span class="ob-health-badge ${health.cls}">${health.label}</span>
            <span class="text-body-sm text-secondary">${margin.toFixed(0)}% margin &middot; ${sym}${profit.toFixed(2)} profit per sale</span>
          </div>
        </div>

        <!-- Why this price -->
        <div class="ob-why-card" id="ob-why-card" style="opacity:0;transition:opacity 300ms ease;">
          <p class="ob-why-title">How we calculated this</p>
          <div class="ob-why-row">
            <span class="ob-why-icon">✓</span>
            <span class="ob-why-text"><strong>Production cost</strong>&ensp;${sym}${cost.toFixed(2)}</span>
          </div>
          <div class="ob-why-row">
            <span class="ob-why-icon">✓</span>
            <span class="ob-why-text"><strong>Marketplace fees</strong>&ensp;included in the calculation</span>
          </div>
          <div class="ob-why-row">
            <span class="ob-why-icon">✓</span>
            <span class="ob-why-text"><strong>Hourly rate</strong>&ensp;${sym}${rate}/hr target</span>
          </div>
          <div class="ob-why-row">
            <span class="ob-why-icon">✓</span>
            <span class="ob-why-text"><strong>Margin goal</strong>&ensp;${p.goals ? (p.goals.targetMarginPct || 50) : 50}%</span>
          </div>
        </div>

        <!-- Full cost breakdown -->
        <div class="ob-breakdown-card" id="ob-breakdown-card" style="opacity:0;transition:opacity 300ms ease;">
          ${breakdownRowsHTML}
          <div class="ob-breakdown-divider"></div>
          <div class="ob-breakdown-row ob-breakdown-row--total">
            <span>Total Production Cost</span>
            <span>${sym}${cost.toFixed(2)}</span>
          </div>
          <div class="ob-breakdown-row">
            <span>Marketplace Fees</span>
            <span>${sym}${etsyFees.toFixed(2)}</span>
          </div>
          <div class="ob-breakdown-divider"></div>
          <div class="ob-breakdown-row ob-breakdown-row--profit">
            <span>Your Profit</span>
            <span>${sym}${profit.toFixed(2)}</span>
          </div>
        </div>

        <!-- Current price comparison -->
        <div class="ob-compare-section" id="ob-compare-section" style="opacity:0;transition:opacity 300ms ease;">
          <p class="ob-compare-label-top">What do you currently charge for this?</p>
          <div class="input-wrap" style="max-width:172px;">
            <span class="input-prefix">${sym}</span>
            <input type="number" id="ob-current-price" class="input" style="padding-left:32px;" placeholder="0.00" min="0" step="0.01">
          </div>
          <div class="ob-compare-cols" id="ob-compare-cols" style="display:none;"></div>
          <p id="ob-gap-msg" class="ob-gap-msg" style="display:none;"></p>
        </div>

        <!-- CTAs -->
        <div class="ob-actions ob-actions--column" id="ob-cta-section" style="opacity:0;transition:opacity 300ms ease;">
          <button class="btn btn--primary btn--lg" id="ob-finish" style="width:100%;max-width:360px;">Open my workspace →</button>
          <button class="btn btn--ghost" id="ob-explore" style="width:100%;max-width:360px;">Explore pricing details first</button>
        </div>

      </div>`;
  }

  function bindStep4() {
    const p = firstProductData.product;
    if (!p) return;

    const pricing  = p.pricing;
    const sym      = Store.get('business.currencySymbol') || '$';
    const recPrice = pricing.recommendedPrice || 0;
    const reduced  = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function revealAt(id, delay) {
      if (reduced) {
        const el = document.getElementById(id);
        if (el) el.style.opacity = '1';
      } else {
        setTimeout(() => {
          const el = document.getElementById(id);
          if (el) el.style.opacity = '1';
        }, delay);
      }
    }

    // Price count-up
    const priceEl = document.getElementById('reveal-price');
    if (priceEl) {
      if (reduced) {
        priceEl.textContent = sym + recPrice.toFixed(2);
      } else {
        setTimeout(() => Format.countUp(priceEl, recPrice, 780, sym), 120);
      }
    }

    // Staggered cascade
    revealAt('ob-reveal-success',  200);
    revealAt('ob-reveal-meta',    1020);
    revealAt('ob-why-card',       1080);
    revealAt('ob-breakdown-card', 1200);
    revealAt('ob-compare-section',1320);
    revealAt('ob-cta-section',    1420);

    // Live price comparison
    const currentInput = document.getElementById('ob-current-price');
    if (currentInput) {
      currentInput.addEventListener('input', () => {
        const val         = parseFloat(currentInput.value) || 0;
        const msg         = document.getElementById('ob-gap-msg');
        const compareCols = document.getElementById('ob-compare-cols');
        if (!msg || !compareCols) return;

        if (val > 0) {
          const diff      = val - recPrice;
          const diffAbs   = Math.abs(diff).toFixed(2);
          const sign      = diff >= 0 ? '+' : '−';
          const diffColor = diff >= 0 ? 'var(--color-teal-600)' : 'var(--color-amber-600)';

          compareCols.innerHTML = `
            <div class="ob-compare-col">
              <div class="ob-compare-col-label">Currently</div>
              <div class="ob-compare-col-val">${sym}${val.toFixed(2)}</div>
            </div>
            <div class="ob-compare-arrow">→</div>
            <div class="ob-compare-col">
              <div class="ob-compare-col-label">Recommended</div>
              <div class="ob-compare-col-val ob-compare-col-val--rec">${sym}${recPrice.toFixed(2)}</div>
            </div>
            <div class="ob-compare-col">
              <div class="ob-compare-col-label">Difference</div>
              <div class="ob-compare-col-val" style="color:${diffColor}">${sign}${sym}${diffAbs}</div>
            </div>`;
          compareCols.style.display = 'flex';

          if (val < recPrice) {
            const pct     = ((recPrice - val) / recPrice * 100).toFixed(0);
            msg.textContent   = `You're underpricing by ${pct}% — that's ${sym}${(recPrice - val).toFixed(2)} per sale left behind.`;
            msg.style.color   = 'var(--color-amber-600)';
          } else if (val > recPrice * 1.1) {
            msg.textContent   = `You're pricing above the recommendation — great if your market supports it.`;
            msg.style.color   = 'var(--color-teal-600)';
          } else {
            msg.textContent   = `You're already in a healthy price range.`;
            msg.style.color   = 'var(--color-teal-600)';
          }
          msg.style.display = 'block';
        } else {
          compareCols.style.display = 'none';
          msg.style.display         = 'none';
        }
      });
    }

    document.getElementById('ob-finish').addEventListener('click', () => {
      finish();
      Router.navigate('/products/' + p.id);
    });

    document.getElementById('ob-explore').addEventListener('click', () => {
      finish();
      Router.navigate('/');
    });
  }

  // ─── Finish ────────────────────────────────────────────────────────────────
  function finish() {
    Store.set('settings.onboardingComplete', true);
    Store.set('settings.lastActiveProductId', firstProductData.product && firstProductData.product.id);
    Store.forceSave();
    document.getElementById('onboarding-overlay').setAttribute('hidden', '');
    document.getElementById('app-shell').removeAttribute('hidden');
    EventBus.emit(EventBus.EVENTS.ONBOARDING_COMPLETE);
  }

  // ─── Dispatch helpers ──────────────────────────────────────────────────────
  function getStepHTML(n) {
    switch (n) {
      case 1: return getStep1HTML();
      case 2: return getStep2HTML();
      case 3: return getStep3HTML();
      case 4: return getStep4HTML();
      default: return '';
    }
  }

  function bindStep(n) {
    switch (n) {
      case 1: bindStep1(); break;
      case 2: bindStep2(); break;
      case 3: bindStep3(); break;
      case 4: bindStep4(); break;
    }
  }

  return { show };
})();
