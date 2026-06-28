const SettingsPage = (() => {

  function render(container) {
    const business = Store.get('business') || {};
    const settings = Store.get('settings') || {};
    const sym = business.currencySymbol || '$';
    const CRAFTS = [
      { value:'candles', label:'🕯️ Candles' }, { value:'soap', label:'🧼 Soap' },
      { value:'jewelry', label:'💍 Jewelry' }, { value:'crochet', label:'🧶 Crochet' },
      { value:'bakery', label:'🍰 Bakery' }, { value:'resin', label:'🔮 Resin' },
      { value:'pottery', label:'🏺 Pottery' }, { value:'embroidery', label:'🪡 Embroidery' },
      { value:'other', label:'✨ Other' }
    ];
    const CURRENCIES = [
      { code:'USD', symbol:'$', label:'USD — US Dollar' },
      { code:'EUR', symbol:'€', label:'EUR — Euro' },
      { code:'GBP', symbol:'£', label:'GBP — British Pound' },
      { code:'CAD', symbol:'$', label:'CAD — Canadian Dollar' },
      { code:'AUD', symbol:'$', label:'AUD — Australian Dollar' },
    ];

    container.innerHTML = `
      <div class="page-inner--narrow">
        <h1 class="text-h2" style="margin-bottom:32px;">Workspace Settings</h1>

        <!-- Business Profile -->
        <section class="settings-section" style="margin-bottom:40px;">
          <h2 class="text-h4" style="margin-bottom:4px;">Business Profile</h2>
          <p class="text-body-sm text-secondary" style="margin-bottom:20px;">This information personalises your pricing experience.</p>
          <div style="display:grid;gap:16px;">
            <div class="input-group">
              <label class="input-label" for="s-shop-name">Shop / Business name</label>
              <input type="text" id="s-shop-name" class="input" value="${Format.sanitize(business.name || '')}" placeholder="Your shop name" autocomplete="off">
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
              <div class="input-group">
                <label class="input-label" for="s-craft">Primary craft</label>
                <select id="s-craft" class="input">
                  ${CRAFTS.map(c => `<option value="${c.value}" ${business.craft === c.value ? 'selected' : ''}>${c.label}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label class="input-label" for="s-currency">Currency</label>
                <select id="s-currency" class="input">
                  ${CURRENCIES.map(c => `<option value="${c.code}" data-symbol="${c.symbol}" ${business.currency === c.code ? 'selected' : ''}>${c.label}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="input-group">
              <label class="input-label" for="s-rate">Default hourly rate</label>
              <div class="input-wrap">
                <span class="input-prefix" id="s-rate-sym">${sym}</span>
                <input type="number" id="s-rate" class="input" style="padding-left:32px;max-width:160px;" value="${business.targetHourlyRate || 18}" min="0" step="0.50" placeholder="18">
              </div>
              <span class="input-helper">Used as the default for all new products.</span>
            </div>
          </div>
        </section>

        <!-- Default Marketplace Fees -->
        <section style="margin-bottom:40px;">
          <h2 class="text-h4" style="margin-bottom:4px;">Default Marketplace Fees</h2>
          <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Applied to all new products. Individual products can override these.</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div class="input-group">
              <label class="input-label" for="s-etsy-listing">Listing fee</label>
              <div class="input-wrap"><span class="input-prefix">${sym}</span><input type="number" id="s-etsy-listing" class="input" style="padding-left:28px;" value="${(settings.defaultEtsyFees && settings.defaultEtsyFees.listingFee) || 0.20}" min="0" step="0.01"></div>
            </div>
            <div class="input-group">
              <label class="input-label" for="s-etsy-txn">Transaction fee</label>
              <div class="input-wrap"><input type="number" id="s-etsy-txn" class="input" style="padding-right:28px;" value="${((settings.defaultEtsyFees && settings.defaultEtsyFees.transactionFee) || 0.065) * 100}" min="0" max="30" step="0.1"><span class="input-suffix">%</span></div>
            </div>
            <div class="input-group">
              <label class="input-label" for="s-etsy-pay-pct">Payment processing %</label>
              <div class="input-wrap"><input type="number" id="s-etsy-pay-pct" class="input" style="padding-right:28px;" value="${((settings.defaultEtsyFees && settings.defaultEtsyFees.paymentFee) || 0.03) * 100}" min="0" max="10" step="0.1"><span class="input-suffix">%</span></div>
            </div>
            <div class="input-group">
              <label class="input-label" for="s-etsy-pay-fixed">Payment processing fixed</label>
              <div class="input-wrap"><span class="input-prefix">${sym}</span><input type="number" id="s-etsy-pay-fixed" class="input" style="padding-left:28px;" value="${(settings.defaultEtsyFees && settings.defaultEtsyFees.paymentFixed) || 0.25}" min="0" step="0.01"></div>
            </div>
          </div>
        </section>

        <!-- Appearance -->
        <section style="margin-bottom:40px;">
          <h2 class="text-h4" style="margin-bottom:4px;">Appearance</h2>
          <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Customise how AsterPrice looks.</p>
          <div class="settings-row">
            <div class="settings-row-left">
              <div class="settings-row-title">Dark Mode</div>
              <p class="settings-row-sub">Easier on the eyes in low light.</p>
            </div>
            <div class="settings-row-control">
              <label class="toggle" aria-label="Toggle dark mode">
                <input type="checkbox" id="s-dark-mode" ${settings.theme === 'dark' || document.body.getAttribute('data-theme') === 'dark' ? 'checked' : ''}>
                <span class="toggle-track"><span class="toggle-thumb"></span></span>
              </label>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-left">
              <div class="settings-row-title">Material stale alert</div>
              <p class="settings-row-sub">Warn when materials haven't been updated in this many days.</p>
            </div>
            <div class="settings-row-control">
              <div class="input-wrap" style="max-width:100px;">
                <input type="number" id="s-stale-days" class="input input--number" value="${settings.materialAlertDays || 30}" min="7" max="365">
                <span class="input-suffix">days</span>
              </div>
            </div>
          </div>
        </section>

        <!-- Data Management -->
        <section style="margin-bottom:40px;">
          <h2 class="text-h4" style="margin-bottom:4px;">Data Management</h2>
          <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Your data lives in your browser. Export it to keep a backup.</p>
          <div class="settings-row">
            <div class="settings-row-left">
              <div class="settings-row-title">Export backup</div>
              <p class="settings-row-sub">Download everything as a JSON file.</p>
            </div>
            <div class="settings-row-control">
              <button class="btn btn--secondary" id="s-export-json">${Icons.html('download', 14)} Export</button>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-left">
              <div class="settings-row-title">Import backup</div>
              <p class="settings-row-sub">Restore from a JSON backup file.</p>
            </div>
            <div class="settings-row-control">
              <input type="file" id="s-import-file" accept=".json" style="display:none;">
              <button class="btn btn--secondary" id="s-import-json">${Icons.html('import', 14)} Import</button>
            </div>
          </div>
          <div class="settings-row">
            <div class="settings-row-left">
              <div class="settings-row-title">Export price list</div>
              <p class="settings-row-sub">Download all products as a CSV spreadsheet.</p>
            </div>
            <div class="settings-row-control">
              <button class="btn btn--secondary" id="s-export-csv">${Icons.html('export', 14)} Export CSV</button>
            </div>
          </div>
          <div class="settings-row" style="border-bottom:none;">
            <div class="settings-row-left">
              <div class="settings-row-title" style="color:var(--color-red-600);">Reset all data</div>
              <p class="settings-row-sub">Permanently delete all products, materials and settings.</p>
            </div>
            <div class="settings-row-control">
              <button class="btn btn--destructive" id="s-reset-all">Reset</button>
            </div>
          </div>
        </section>

        <!-- Save button -->
        <div style="display:flex;justify-content:flex-end;gap:12px;">
          <button class="btn btn--primary btn--lg" id="s-save-btn">Save Changes</button>
        </div>

        <p class="text-caption text-tertiary" style="margin-top:24px;text-align:center;">AsterPrice v2.1 · Made with ♥ for independent makers</p>
      </div>`;

    bindSettings(container, business, settings);
  }

  function bindSettings(container, business, settings) {
    // Dark mode toggle
    const darkToggle = document.getElementById('s-dark-mode');
    if (darkToggle) darkToggle.addEventListener('change', () => {
      const theme = darkToggle.checked ? 'dark' : 'light';
      document.body.setAttribute('data-theme', theme);
      Store.set('settings.theme', theme);
      EventBus.emit(EventBus.EVENTS.THEME_CHANGED, theme);
    });

    // Currency change → update symbol preview
    const currencySelect = document.getElementById('s-currency');
    const rateSymEl = document.getElementById('s-rate-sym');
    if (currencySelect && rateSymEl) {
      currencySelect.addEventListener('change', () => {
        const opt = currencySelect.options[currencySelect.selectedIndex];
        rateSymEl.textContent = opt.dataset.symbol || '$';
      });
    }

    // Save
    const saveBtn = document.getElementById('s-save-btn');
    if (saveBtn) saveBtn.addEventListener('click', () => {
      const name = (document.getElementById('s-shop-name').value || '').trim();
      const craft = document.getElementById('s-craft').value;
      const currencyEl = document.getElementById('s-currency');
      const currency = currencyEl.value;
      const symbolMap = { USD:'$', EUR:'€', GBP:'£', CAD:'$', AUD:'$' };
      const sym = symbolMap[currency] || '$';
      const rate = parseFloat(document.getElementById('s-rate').value) || 18;

      Store.set('business.name', name);
      Store.set('business.craft', craft);
      Store.set('business.currency', currency);
      Store.set('business.currencySymbol', sym);
      Store.set('business.targetHourlyRate', rate);
      document.body.setAttribute('data-craft', craft);

      Store.set('settings.defaultEtsyFees', {
        listingFee: parseFloat(document.getElementById('s-etsy-listing').value) || 0.20,
        transactionFee: (parseFloat(document.getElementById('s-etsy-txn').value) || 6.5) / 100,
        paymentFee: (parseFloat(document.getElementById('s-etsy-pay-pct').value) || 3) / 100,
        paymentFixed: parseFloat(document.getElementById('s-etsy-pay-fixed').value) || 0.25,
      });
      Store.set('settings.materialAlertDays', parseInt(document.getElementById('s-stale-days').value) || 30);

      Store.forceSave();
      Toast.show({ type: 'success', title: 'Changes saved.', duration: 2000 });
    });

    // Export / import
    document.getElementById('s-export-json') && document.getElementById('s-export-json').addEventListener('click', () => ExportModule.exportJSON());
    document.getElementById('s-export-csv') && document.getElementById('s-export-csv').addEventListener('click', () => ExportModule.exportCSV());
    const importBtn = document.getElementById('s-import-json');
    const importFile = document.getElementById('s-import-file');
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', () => {
        const file = importFile.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = e => {
          const ok = Store.importJSON(e.target.result);
          if (ok) { Toast.show({ type: 'success', title: 'Data imported', body: 'Reloading…', duration: 2000 }); setTimeout(() => window.location.reload(), 1800); }
          else Toast.show({ type: 'error', title: 'Import failed', body: 'File may be invalid or corrupted.', duration: 4000 });
        };
        reader.readAsText(file);
      });
    }

    // Reset
    document.getElementById('s-reset-all') && document.getElementById('s-reset-all').addEventListener('click', () => {
      if (!confirm('This will permanently delete ALL your products, materials, and settings. This cannot be undone.\n\nAre you sure?')) return;
      Store.reset();
      Toast.show({ type: 'info', title: 'Data cleared', duration: 2000 });
      setTimeout(() => window.location.reload(), 1500);
    });
  }

  return { render };
})();
