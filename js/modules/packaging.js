const PackagingSection = {
  _items: [],

  init(product, container) {
    this._items = JSON.parse(JSON.stringify(product.packaging || []));
    this.render(container, product);
  },

  render(container, product) {
    const sym = Store.get('business.currencySymbol') || '$';

    const CHIPS = {
      candles:    ['Box', 'Label', 'Tissue Paper', 'Thank-You Card', 'Ribbon', 'Sticker'],
      soap:       ['Wrapper', 'Label', 'Bag', 'Sticker', 'Thank-You Card'],
      jewelry:    ['Jewelry Box', 'Pouch', 'Price Tag', 'Thank-You Card', 'Bag'],
      crochet:    ['Bag', 'Tag', 'Tissue', 'Thank-You Card'],
      bakery:     ['Box', 'Bag', 'Label', 'Ribbon', 'Insert Card'],
      resin:      ['Box', 'Bubble Wrap', 'Pouch', 'Label'],
      pottery:    ['Box', 'Bubble Wrap', 'Tissue', 'Label'],
      embroidery: ['Frame', 'Tissue', 'Box', 'Label'],
      other:      ['Box', 'Bag', 'Label', 'Tissue', 'Thank-You Card'],
    };

    const craft = product.craft || Store.get('business.craft') || 'other';
    const chips = (CHIPS[craft] || CHIPS.other)
      .map(c => `<button class="chip" data-pkg="${c}" type="button">${c}</button>`)
      .join('');

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:16px;">How does your product arrive to the customer?</p>
      <div class="chip-list" style="margin-bottom:16px;">${chips}</div>
      <div class="data-table">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th style="width:80px;"  class="cell-number">Qty</th>
              <th style="width:110px;" class="cell-number">Unit Cost</th>
              <th style="width:90px;"  class="cell-number">Total</th>
              <th style="width:100px;" style="text-align:center;">Per Order</th>
              <th style="width:40px;"></th>
            </tr>
          </thead>
          <tbody id="pkg-tbody"></tbody>
        </table>
        <div class="table-add-row" id="add-pkg-row" role="button" tabindex="0">
          ${Icons.html('plus', 14)} Add packaging item
        </div>
        <div class="table-subtotal-row" id="pkg-subtotal">${sym}0.00</div>
      </div>`;

    this.renderRows(product, sym);

    // Chip quick-add
    container.querySelectorAll('[data-pkg]').forEach(chip => {
      chip.addEventListener('click', () => this.addRow(chip.dataset.pkg, product));
    });

    // Add row button
    const addRowEl = document.getElementById('add-pkg-row');
    if (addRowEl) {
      addRowEl.addEventListener('click',   ()  => this.addRow('', product));
      addRowEl.addEventListener('keydown', e   => (e.key === 'Enter' || e.key === ' ') && this.addRow('', product));
    }
  },

  renderRows(product, sym) {
    sym = sym || Store.get('business.currencySymbol') || '$';
    const tbody = document.getElementById('pkg-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    this._items.forEach((item, idx) => {
      const total = (item.quantity || 1) * (item.unitCost || 0);
      const tr    = document.createElement('tr');

      tr.innerHTML = `
        <td>
          <input type="text" class="input" style="height:36px;font-size:13px;"
            value="${Format.sanitize(item.name)}" placeholder="Item name" data-field="name">
        </td>
        <td class="cell-number">
          <input type="number" class="input input--number" style="height:36px;width:64px;"
            value="${item.quantity || 1}" min="1" data-field="quantity">
        </td>
        <td class="cell-number">
          <div class="input-wrap">
            <span class="input-prefix" style="font-size:12px;">${sym}</span>
            <input type="number" class="input input--number" style="height:36px;width:88px;padding-left:20px;"
              value="${item.unitCost || ''}" placeholder="0.00" min="0" step="0.01" data-field="unitCost">
          </div>
        </td>
        <td class="cell-total text-data">${sym}${total.toFixed(2)}</td>
        <td style="text-align:center;">
          <input type="checkbox" ${item.perOrder ? 'checked' : ''} data-field="perOrder"
            style="width:16px;height:16px;" aria-label="Per order">
        </td>
        <td class="cell-actions">
          <button class="btn btn--ghost btn--icon" style="width:32px;height:32px;" type="button"
            aria-label="Remove item">
            ${Icons.html('x', 12)}
          </button>
        </td>`;

      // Bind fields
      tr.querySelectorAll('[data-field]').forEach(input => {
        const ev = input.type === 'checkbox' ? 'change' : 'input';
        input.addEventListener(ev, () => {
          if (input.type === 'checkbox') {
            this._items[idx].perOrder = input.checked;
          } else if (input.dataset.field === 'name') {
            this._items[idx].name = input.value;
          } else {
            this._items[idx][input.dataset.field] = parseFloat(input.value) ||
              (input.dataset.field === 'quantity' ? 1 : 0);
          }
          const t = (this._items[idx].quantity || 1) * (this._items[idx].unitCost || 0);
          tr.querySelector('.cell-total').textContent = sym + t.toFixed(2);
          this.updateSubtotal(sym);
          this.saveToProduct(product);
        });
      });

      // Remove button
      tr.querySelector('.btn').addEventListener('click', () => {
        this._items.splice(idx, 1);
        this.renderRows(product, sym);
        this.saveToProduct(product);
      });

      tbody.appendChild(tr);
    });

    this.updateSubtotal(sym);
  },

  updateSubtotal(sym) {
    sym = sym || Store.get('business.currencySymbol') || '$';
    const el    = document.getElementById('pkg-subtotal');
    const total = this._items.reduce((s, i) => s + (i.quantity || 1) * (i.unitCost || 0), 0);
    if (el) el.textContent = 'Packaging: ' + sym + total.toFixed(2);
  },

  addRow(name = '', product) {
    this._items.push({
      id:       Store.genId('pkg'),
      name,
      quantity: 1,
      unitCost: 0,
      perOrder: false,
    });
    this.renderRows(product);
    this.saveToProduct(product);
  },

  saveToProduct(product) {
    product.packaging = JSON.parse(JSON.stringify(this._items));
    product.pricing   = Calculator.computeAll(product);
    Store.saveProduct(product);
    EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
    EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
  },
};
