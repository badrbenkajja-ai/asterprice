const ProductPage = (() => {
  let _product = null;
  let _sectionCleanup = null;

  const SECTIONS = [
    { id: 'materials', label: 'Materials',     icon: 'layers' },
    { id: 'labor',     label: 'Labor',          icon: 'clock' },
    { id: 'packaging', label: 'Packaging',      icon: 'package' },
    { id: 'overhead',  label: 'Overhead',       icon: 'chart-bar' },
    { id: 'fees',      label: 'Fees',           icon: 'percent' },
    { id: 'pricing',   label: 'Pricing Goals',  icon: 'dollar-sign' },
    { id: 'breakdown', label: 'Breakdown',      icon: 'chart-line' },
  ];

  // ─── Products List Page ─────────────────────────────────────────────────────
  function renderList(container) {
    const products = Store.getProducts();
    const sym = Store.get('business.currencySymbol') || '$';

    container.innerHTML = `
      <div class="page-inner">
        <div class="page-list-header">
          <div>
            <h1 class="text-h2">Product Catalog</h1>
            <p class="text-body text-secondary">${products.length} product${products.length !== 1 ? 's' : ''} in your catalog</p>
          </div>
          <div class="page-list-header-actions">
            <button class="btn btn--secondary" id="pl-view-toggle" aria-label="Toggle view">
              ${Icons.html('grid', 16)}
            </button>
            <a href="#/products/new" class="btn btn--primary">${Icons.html('plus', 16)} New Product</a>
          </div>
        </div>

        ${products.length === 0 ? `
          <div class="empty-state" style="min-height:400px;">
            <div class="empty-state-icon">${Icons.html('products', 40)}</div>
            <p class="empty-state-title">Your product catalog is empty.</p>
            <p class="empty-state-body">Create your first product to begin tracking real profitability.</p>
            <a href="#/products/new" class="btn btn--primary btn--lg">Create your first product</a>
          </div>` : `
          <div class="products-grid stagger-children" id="products-grid">
            ${products.map(p => renderProductListCard(p, sym)).join('')}
          </div>`}
      </div>`;

    container.querySelectorAll('[data-product-action="open"]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('[data-product-action="duplicate"]') || e.target.closest('[data-product-action="delete"]')) return;
        Router.navigate('/products/' + el.dataset.productId);
      });
    });
    container.querySelectorAll('[data-product-action="duplicate"]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const copy = Store.duplicateProduct(btn.dataset.productId);
        if (copy) { Toast.show({ type: 'success', title: 'Product duplicated.', body: copy.name, duration: 2000 }); renderList(container); }
      });
    });
    container.querySelectorAll('[data-product-action="delete"]').forEach(btn => {
      let _armed = false;
      let _timer = null;

      btn.addEventListener('click', e => {
        e.stopPropagation();
        if (!_armed) {
          _armed = true;
          const orig = btn.innerHTML;
          btn.innerHTML = Icons.html('trash', 13);
          btn.style.cssText = 'color:var(--color-red-500);background:var(--color-red-50);border-radius:6px;width:32px;height:32px;';
          btn.title = 'Click again to confirm';

          const reset = () => {
            _armed = false;
            clearTimeout(_timer);
            btn.innerHTML = orig;
            btn.style.cssText = '';
            btn.title = 'Delete';
          };

          _timer = setTimeout(reset, 3000);
          const outside = ev => { if (!btn.contains(ev.target)) { reset(); document.removeEventListener('click', outside); } };
          setTimeout(() => document.addEventListener('click', outside), 0);
        } else {
          clearTimeout(_timer);
          Store.deleteProduct(btn.dataset.productId);
          Toast.show({ type: 'info', title: 'Product removed.', body: btn.dataset.productName || '', duration: 2500 });
          renderList(container);
        }
      });
    });
  }

  function renderProductListCard(p, sym) {
    const pricing = p.pricing || {};
    const price = pricing.sellingPrice || pricing.recommendedPrice || 0;
    const margin = pricing.margin || 0;
    const marginClass = margin >= 60 ? 'health-pill--healthy' : margin >= 40 ? 'health-pill--caution' : margin >= 20 ? 'health-pill--warning' : 'health-pill--danger';
    return `<div class="product-card product-card--full hover-lift" data-product-id="${p.id}" data-product-action="open" role="button" tabindex="0" style="cursor:pointer;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
        <div>
          ${p.imageEmoji ? `<span style="font-size:28px;margin-bottom:8px;display:block;">${p.imageEmoji}</span>` : ''}
          <div class="text-h5">${Format.sanitize(p.name)}</div>
          ${p.sku ? `<div class="text-caption text-tertiary" style="margin-top:2px;">${Format.sanitize(p.sku)}</div>` : ''}
        </div>
        <div class="product-card-actions" style="display:flex;gap:4px;opacity:0;transition:opacity 200ms ease;">
          <button class="btn btn--ghost btn--icon" style="width:32px;height:32px;" data-product-action="duplicate" data-product-id="${p.id}" aria-label="Duplicate" title="Duplicate">
            ${Icons.html('duplicate', 14)}
          </button>
          <button class="btn btn--ghost btn--icon" style="width:32px;height:32px;color:var(--color-red-500);" data-product-action="delete" data-product-id="${p.id}" data-product-name="${Format.sanitize(p.name)}" aria-label="Delete" title="Delete">
            ${Icons.html('trash', 14)}
          </button>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div class="text-price-md">${sym}${price.toFixed(2)}</div>
        <span class="health-pill ${marginClass}">${margin.toFixed(0)}%</span>
      </div>
      <div class="text-caption text-tertiary" style="margin-top:8px;">${Format.relativeDate(p.updatedAt)}</div>
    </div>`;
  }

  // ─── Product Detail Page ────────────────────────────────────────────────────
  function renderDetail(container, productId, initialSection) {
    // Clean up previous subscriptions
    if (_sectionCleanup) { _sectionCleanup(); _sectionCleanup = null; }

    const isNew = productId === 'new';
    if (isNew) {
      const defaultRate = Store.get('business.targetHourlyRate') || 18;
      const defaultCraft = Store.get('business.craft') || 'candles';
      const defaultFees = Store.get('settings.defaultEtsyFees') || {};
      _product = Store.createProduct({
        craft: defaultCraft,
        labor: { hours: 0, minutes: 0, hourlyRate: defaultRate },
        fees: {
          platforms: {
            etsy: { enabled: true, listingFee: defaultFees.listingFee || 0.20, transactionFee: defaultFees.transactionFee || 0.065, paymentFee: defaultFees.paymentFee || 0.03, paymentFixed: defaultFees.paymentFixed || 0.25, offsiteAds: null },
            craftFair: { enabled: false, boothFee: 0, productsPerEvent: 10 },
            custom: []
          },
          taxRate: 0, taxInclusive: false
        }
      });
      Store.saveProduct(_product);
      Router.navigate('/products/' + _product.id);
      return;
    }

    _product = Store.getProduct(productId);
    if (!_product) { Router.navigate('/products'); return; }

    Store.set('settings.lastActiveProductId', productId);

    // Determine initial section — explicit param > URL hash > default
    const hash = window.location.hash;
    const sectionMatch = hash.match(/#\/products\/[^/]+\/([a-z]+)/);
    const validSections = ['materials','labor','packaging','overhead','fees','pricing','breakdown'];
    const activeSection = (initialSection && validSections.includes(initialSection))
      ? initialSection
      : (sectionMatch && validSections.includes(sectionMatch[1]) ? sectionMatch[1] : 'materials');

    container.innerHTML = buildDetailShell(_product, activeSection);
    activateSection(activeSection);

    // Bind header interactions
    bindHeader(container);

    // Section nav clicks
    container.querySelectorAll('.section-nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const section = btn.dataset.section;
        container.querySelectorAll('.section-nav-item').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        activateSection(section);
      });
    });

    // Update summary panel
    updateSummaryPanel(_product);

    // Subscribe to calculation updates for this product
    const unsubCalc = EventBus.on(EventBus.EVENTS.CALCULATION_COMPLETE, updatedProduct => {
      if (!updatedProduct || updatedProduct.id !== (_product && _product.id)) return;
      _product = updatedProduct;
      updateSummaryPanel(_product);
    });
    const unsubSummary = EventBus.on(EventBus.EVENTS.SUMMARY_UPDATE, updatedProduct => {
      if (updatedProduct && updatedProduct.id && updatedProduct.id !== _product.id) return;
      if (_product) updateSummaryPanel(_product);
    });
    _sectionCleanup = () => { unsubCalc(); unsubSummary(); };

    // Show summary panel
    document.getElementById('app-shell') && document.getElementById('app-shell').classList.add('panel-open');
    const panel = document.getElementById('summary-panel');
    if (panel) panel.removeAttribute('hidden');
  }

  function buildDetailShell(product, activeSection = 'materials') {
    const navItems = SECTIONS.map(s =>
      `<button class="section-nav-item ${s.id === activeSection ? 'active' : ''}" data-section="${s.id}" type="button">
        ${Icons.html(s.icon, 15)}
        <span>${s.label}</span>
      </button>`
    ).join('');

    const emojiContent = product.imageEmoji
      ? `<span>${product.imageEmoji}</span>`
      : `<span style="color:var(--color-text-tertiary);font-size:18px;">✦</span>`;

    return `
      <!-- Product header -->
      <div class="pd-header">
        <div class="pd-header-left">
          <a href="#/products" class="btn btn--ghost btn--icon pd-back-btn" aria-label="Back to products">
            ${Icons.html('back', 18)}
          </a>
          <button class="pd-emoji-btn" id="product-emoji-btn" title="Change product icon" type="button">
            ${emojiContent}
          </button>
          <div style="min-width:0;flex:1;">
            <input type="text" id="product-name-input" class="pd-name-input"
              value="${Format.sanitize(product.name)}" placeholder="Product name" autocomplete="off">
            ${product.sku ? `<div class="pd-sku">${Format.sanitize(product.sku)}</div>` : ''}
          </div>
        </div>
        <div class="pd-header-actions">
          <button class="btn btn--ghost btn--icon" id="product-duplicate-btn" aria-label="Duplicate product" title="Duplicate">
            ${Icons.html('duplicate', 16)}
          </button>
          <button class="btn btn--ghost btn--icon pd-delete-btn" id="product-delete-btn" aria-label="Delete product" title="Delete">
            ${Icons.html('trash', 16)}
          </button>
        </div>
      </div>

      <!-- Section nav -->
      <nav class="section-nav" aria-label="Product sections">
        ${navItems}
      </nav>

      <!-- Contextual insight banners (populated by updateInsightBanners) -->
      <div id="pd-insights-container" class="pd-insights-container"></div>

      <!-- Section content -->
      <div id="section-content" class="section-content pd-section-body"></div>`;
  }

  function activateSection(sectionId) {
    const container = document.getElementById('section-content');
    if (!container || !_product) return;
    container.innerHTML = '';
    container.classList.remove('page-enter');
    void container.offsetWidth; // force reflow
    container.classList.add('page-enter');

    switch (sectionId) {
      case 'materials':  MaterialsSection.init(_product, container); break;
      case 'labor':      LaborSection.init(_product, container); break;
      case 'packaging':  PackagingSection.init(_product, container); break;
      case 'overhead':   OverheadSection.init(_product, container); break;
      case 'fees':       FeesSection.init(_product, container); break;
      case 'pricing':    PricingSection.init(_product, container); break;
      case 'breakdown':  BreakdownSection.init(_product, container); break;
    }
  }

  function bindHeader(container) {
    // Product name
    const nameInput = document.getElementById('product-name-input');
    if (nameInput) {
      let nameTimer;
      nameInput.addEventListener('input', () => {
        clearTimeout(nameTimer);
        nameTimer = setTimeout(() => {
          _product.name = nameInput.value.trim() || 'New Product';
          Store.saveProduct(_product);
          const panelName = document.getElementById('summary-product-name');
          if (panelName) panelName.textContent = _product.name;
          // Update nav
          const navLink = document.querySelector('[data-nav-product-name]');
          if (navLink) navLink.textContent = Format.truncate(_product.name, 22);
        }, 400);
      });
    }

    // Emoji picker (simple)
    const emojiBtn = document.getElementById('product-emoji-btn');
    if (emojiBtn) {
      const EMOJIS = ['🕯️','🧼','💍','🧶','🍰','🔮','🏺','🪡','🌸','🌿','🎀','✨','🌙','⭐','🌺','🍃','💐','🦋','🎨','🧁'];
      emojiBtn.addEventListener('click', () => {
        const existing = document.querySelector('.emoji-picker-popup');
        if (existing) { existing.remove(); return; }
        const popup = document.createElement('div');
        popup.className = 'emoji-picker-popup';
        popup.style.cssText = 'position:absolute;z-index:200;background:var(--color-surface-raised);border:1px solid var(--color-border-default);border-radius:12px;padding:12px;box-shadow:var(--shadow-raised);display:grid;grid-template-columns:repeat(5,36px);gap:4px;';
        EMOJIS.forEach(em => {
          const btn = document.createElement('button');
          btn.textContent = em; btn.type = 'button';
          btn.style.cssText = 'width:36px;height:36px;font-size:20px;border:none;background:none;cursor:pointer;border-radius:6px;';
          btn.addEventListener('mouseover', () => btn.style.background = 'var(--color-surface-overlay)');
          btn.addEventListener('mouseout', () => btn.style.background = 'none');
          btn.addEventListener('click', () => {
            _product.imageEmoji = em;
            emojiBtn.innerHTML = em;
            Store.saveProduct(_product);
            popup.remove();
          });
          popup.appendChild(btn);
        });
        const rect = emojiBtn.getBoundingClientRect();
        popup.style.top = (rect.bottom + 8) + 'px';
        popup.style.left = rect.left + 'px';
        document.body.appendChild(popup);
        setTimeout(() => document.addEventListener('click', e => { if (!popup.contains(e.target) && e.target !== emojiBtn) popup.remove(); }, { once: true }), 0);
      });
    }

    // Duplicate
    const dupBtn = document.getElementById('product-duplicate-btn');
    if (dupBtn) dupBtn.addEventListener('click', () => {
      const copy = Store.duplicateProduct(_product.id);
      if (copy) {
        Toast.show({ type: 'success', title: 'Product duplicated.', body: copy.name, duration: 2000 });
        Router.navigate('/products/' + copy.id);
      }
    });

    // Delete — inline 2-step confirmation
    const delBtn = document.getElementById('product-delete-btn');
    if (delBtn) {
      let _deleteArmed = false;
      let _deleteTimer = null;

      delBtn.addEventListener('click', () => {
        if (!_deleteArmed) {
          // First click: arm the button
          _deleteArmed = true;
          const origHTML = delBtn.innerHTML;
          delBtn.innerHTML = Icons.html('trash', 14) + '<span style="font-size:12px;font-weight:600;margin-left:4px;">Remove?</span>';
          delBtn.style.cssText = 'width:auto;padding:0 10px;color:var(--color-red-500);border-color:var(--color-red-200);background:var(--color-red-50);';

          const reset = () => {
            _deleteArmed = false;
            clearTimeout(_deleteTimer);
            delBtn.innerHTML = origHTML;
            delBtn.style.cssText = '';
          };

          _deleteTimer = setTimeout(reset, 3000);

          // Cancel on outside click
          const outsideClick = e => {
            if (!delBtn.contains(e.target)) { reset(); document.removeEventListener('click', outsideClick); }
          };
          setTimeout(() => document.addEventListener('click', outsideClick), 0);
        } else {
          // Second click: actually delete
          clearTimeout(_deleteTimer);
          Store.deleteProduct(_product.id);
          document.getElementById('app-shell')?.classList.remove('panel-open');
          Router.navigate('/products');
          Toast.show({ type: 'info', title: 'Product removed.', body: _product.name, duration: 2500 });
        }
      });
    }
  }

  function updateSummaryPanel(product) {
    if (!product || !product.pricing) return;
    const pricing = product.pricing;
    const sym = Store.get('business.currencySymbol') || '$';
    const price = pricing.sellingPrice || pricing.recommendedPrice || 0;
    const margin = pricing.margin || 0;

    // Use the actual IDs from index.html
    const nameEl = document.getElementById('summary-product-name');
    const priceInput = document.getElementById('summary-price');        // <input> in HTML
    const marginEl = document.getElementById('summary-margin-pct');
    const costEl = document.getElementById('summary-cost');
    const feesEl = document.getElementById('summary-fees');
    const profitEl = document.getElementById('summary-profit');
    const hourlyEl = document.getElementById('summary-hourly');
    const etsyEl = document.getElementById('summary-etsy-price');
    const ringFill = document.getElementById('summary-ring-fill');
    const mobilePriceEl = document.getElementById('summary-mobile-price');
    const mobileMarginEl = document.getElementById('summary-mobile-margin');
    const autosaveEl = document.getElementById('summary-autosave');

    const hasData = price > 0 || (pricing.directCost || 0) > 0;

    if (nameEl) nameEl.textContent = Format.truncate(product.name, 24);
    if (priceInput && !priceInput._editing) priceInput.value = price > 0 ? sym + price.toFixed(2) : '—';
    if (marginEl) {
      if (price > 0) {
        marginEl.textContent = margin.toFixed(1) + '%';
        marginEl.style.color = Format.marginColor(margin);
      } else {
        marginEl.textContent = '—';
        marginEl.style.color = '';
      }
    }
    if (costEl) {
      costEl.textContent = (pricing.directCost || 0) > 0 ? sym + (pricing.directCost || 0).toFixed(2) : '—';
    }
    if (feesEl) {
      const fees = pricing.totalFees || 0;
      feesEl.textContent = fees > 0 ? sym + fees.toFixed(2) : price > 0 ? sym + '0.00' : '—';
    }
    if (profitEl) {
      if (price > 0) {
        profitEl.textContent = sym + (pricing.netProfit || 0).toFixed(2);
        profitEl.style.color = (pricing.netProfit || 0) >= 0 ? 'var(--color-teal-500)' : 'var(--color-red-500)';
      } else {
        profitEl.textContent = '—';
        profitEl.style.color = '';
      }
    }
    if (hourlyEl) {
      const rate = pricing.effectiveHourlyRate;
      hourlyEl.textContent = rate !== null && rate !== undefined ? sym + rate.toFixed(2) : '—';
      if (rate !== null && rate !== undefined) {
        const target = Store.get('business.targetHourlyRate') || 18;
        hourlyEl.style.color = rate >= target ? 'var(--color-teal-500)' : 'var(--color-amber-500)';
      } else {
        hourlyEl.style.color = '';
      }
    }
    if (etsyEl) etsyEl.textContent = pricing.etsyListingPrice ? sym + pricing.etsyListingPrice.toFixed(2) : '—';
    if (ringFill) Format.animateRing(ringFill, price > 0 ? margin : 0, 213.63);
    if (mobilePriceEl) mobilePriceEl.textContent = price > 0 ? sym + price.toFixed(2) : '—';
    if (mobileMarginEl) {
      if (price > 0) {
        mobileMarginEl.textContent = margin.toFixed(0) + '%';
        mobileMarginEl.style.color = Format.marginColor(margin);
      } else {
        mobileMarginEl.textContent = '—';
        mobileMarginEl.style.color = '';
      }
    }

    // Contextual insight banners
    updateInsightBanners(product, sym);

    // Live price input override
    if (priceInput && !priceInput._bound) {
      priceInput._bound = true;
      priceInput.addEventListener('focus', () => {
        priceInput._editing = true;
        const current = parseFloat(priceInput.value.replace(/[^0-9.]/g, '')) || 0;
        priceInput.value = current > 0 ? current.toFixed(2) : '';
        priceInput.select();
      });
      priceInput.addEventListener('blur', () => {
        priceInput._editing = false;
        const val = parseFloat(priceInput.value.replace(/[^0-9.]/g, ''));
        if (!isNaN(val) && val > 0 && _product) {
          if (!_product.pricing) _product.pricing = {};
          _product.pricing._manualPrice = val;
          _product.pricing = Calculator.computeAll(_product);
          Store.saveProduct(_product);
          EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, _product);
          EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, _product);
        }
      });
      priceInput.addEventListener('keydown', e => { if (e.key === 'Enter') priceInput.blur(); });
    }
  }

  function updateInsightBanners(product, sym) {
    const container = document.getElementById('pd-insights-container');
    if (!container || !product || !product.pricing) return;

    const pricing = product.pricing;
    const margin = pricing.margin || 0;
    const totalCost = pricing.totalCost || pricing.directCost || 0;
    const laborCost = (pricing.costBreakdown && pricing.costBreakdown.laborCost) || 0;
    const laborPct  = totalCost > 0 ? (laborCost / totalCost * 100) : 0;
    const hourly    = pricing.effectiveHourlyRate;
    const target    = Store.get('business.targetHourlyRate') || 18;

    const banners = [];

    if (pricing.sellingPrice > 0) {
      if (margin >= 55) {
        banners.push({ type: 'success', icon: 'check-circle', text: `Excellent ${margin.toFixed(0)}% margin — your pricing is strong and sustainable.` });
      } else if (margin >= 40) {
        banners.push({ type: 'success', icon: 'check-circle', text: `Good ${margin.toFixed(0)}% margin — within the healthy range for independent sellers.` });
      } else if (margin < 25 && margin >= 0) {
        banners.push({ type: 'warning', icon: 'alert-circle', text: `Low ${margin.toFixed(0)}% margin. Try raising your price by ${sym}${(pricing.sellingPrice * 0.1).toFixed(2)}–${sym}${(pricing.sellingPrice * 0.2).toFixed(2)} to reach 40%.` });
      }
    }

    if (laborPct > 45 && laborCost > 0) {
      banners.push({ type: 'tip', icon: 'clock', text: `Labor is ${laborPct.toFixed(0)}% of total cost. Batching production can significantly improve your hourly rate.` });
    }

    if (hourly !== null && hourly !== undefined && hourly < target && hourly > 0 && pricing.sellingPrice > 0) {
      banners.push({ type: 'warning', icon: 'zap', text: `You're earning ${sym}${hourly.toFixed(2)}/hr on this product — below your ${sym}${target}/hr target.` });
    }

    container.innerHTML = banners.map(b => `
      <div class="pd-insight-banner pd-insight-banner--${b.type}">
        <span class="pd-insight-icon">${Icons.html(b.icon, 15)}</span>
        <span>${Format.sanitize(b.text)}</span>
      </div>`).join('');
  }

  function hidePanel() {
    const shell = document.getElementById('app-shell');
    const panel = document.getElementById('summary-panel');
    if (shell) shell.classList.remove('panel-open');
    if (panel) panel.setAttribute('hidden', '');
    if (_sectionCleanup) { _sectionCleanup(); _sectionCleanup = null; }
    _product = null;
  }

  return { renderList, renderDetail, hidePanel };
})();
