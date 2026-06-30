const MaterialsSection = {
  _materials:   [],
  _wasteFactor: 0,
  _product:     null,

  init(product, container) {
    this._materials   = JSON.parse(JSON.stringify(product.materials || []));
    this._wasteFactor = product._wasteFactor || 0;
    this._product     = product;
    this.render(container, product);
  },

  render(container, product) {
    const sym = (Store.get('business') || {}).currencySymbol || '$';

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:16px;">Include everything — even small amounts of supplies add up.</p>
      <div class="data-table" id="materials-table-wrap">
        <table id="materials-table">
          <thead>
            <tr>
              <th style="width:24px;"></th>
              <th>Material</th>
              <th style="width:80px;"  class="cell-number">Qty Used</th>
              <th style="width:90px;">Unit</th>
              <th style="width:110px;" class="cell-number">Cost/Unit</th>
              <th style="width:110px;" class="cell-number">Total</th>
              <th style="width:40px;"></th>
            </tr>
          </thead>
          <tbody id="materials-tbody"></tbody>
        </table>
        <div class="table-add-row" id="add-material-row" role="button" tabindex="0" aria-label="Add material">
          ${Icons.html('plus', 14)} Add material
        </div>
        <div class="table-subtotal-row" id="materials-subtotal">${sym}0.00</div>
      </div>

      <div style="margin-top:12px;display:flex;align-items:center;gap:12px;">
        <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:var(--color-text-secondary);">
          <input type="checkbox" id="waste-toggle" ${this._wasteFactor > 0 ? 'checked' : ''} style="width:14px;height:14px;">
          Add waste factor
        </label>
        <div id="waste-input-wrap" style="${this._wasteFactor > 0 ? '' : 'display:none;'}align-items:center;gap:6px;">
          <input type="number" id="waste-pct" class="input input--number" style="width:70px;height:36px;" min="0" max="50" value="${(this._wasteFactor * 100).toFixed(0)}" placeholder="10">
          <span class="text-label text-secondary">%</span>
        </div>
      </div>

      <div class="chip-list" style="margin-top:12px;" id="material-quick-chips"></div>
    `;

    this.renderChips(product.craft || Store.get('business.craft'));
    this.renderRows(product);
    this.bindTable(product);
  },

  renderChips(craft) {
    const CHIPS = {
      candles:    ['Soy Wax', 'Fragrance Oil', 'Wick', 'Glass Jar', 'Dye', 'Label'],
      soap:       ['Lye', 'Coconut Oil', 'Olive Oil', 'Castor Oil', 'Fragrance', 'Colorant'],
      jewelry:    ['Sterling Wire', 'Beads', 'Clasps', 'Head Pins', 'Jump Rings', 'Solder'],
      crochet:    ['Yarn', 'Fiberfill', 'Safety Eyes', 'Wire Frame', 'Buttons'],
      bakery:     ['Flour', 'Eggs', 'Butter', 'Sugar', 'Vanilla', 'Cream Cheese'],
      resin:      ['Resin Part A', 'Hardener Part B', 'Pigment Powder', 'Glitter', 'Mold Release'],
      pottery:    ['Stoneware Clay', 'Glaze', 'Kiln Electricity', 'Kiln Wash'],
      embroidery: ['Cotton Fabric', 'Embroidery Floss', 'Stabilizer', 'Interfacing'],
      other:      ['Material 1', 'Material 2', 'Material 3'],
    };
    const chips = CHIPS[craft] || CHIPS.other;
    const el = document.getElementById('material-quick-chips');
    if (!el) return;
    el.innerHTML = chips.map(c =>
      `<button class="chip" data-quick-mat="${c}" type="button">${c}</button>`
    ).join('');
    el.querySelectorAll('.chip').forEach(chip => {
      chip.addEventListener('click', () => this.addRow({ name: chip.dataset.quickMat }));
    });
  },

  renderRows(product) {
    const tbody = document.getElementById('materials-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    this._materials.forEach((mat, idx) => this.renderRow(mat, idx, tbody, product));
    this.updateSubtotal();
  },

  renderRow(mat, idx, tbody, product) {
    const sym   = (Store.get('business') || {}).currencySymbol || '$';
    const units = [
      'g', 'kg', 'oz', 'lb',
      'ml', 'L', 'fl oz', 'cup', 'tsp', 'tbsp',
      'm', 'cm', 'inch', 'yard', 'foot',
      'pcs', 'sheets', 'rolls', 'packs', 'bags', 'sets',
    ];
    const unitOptions = units.map(u =>
      `<option value="${u}" ${mat.unit === u ? 'selected' : ''}>${u}</option>`
    ).join('');
    const lineTotal = (mat.unitCost || 0) * (mat.quantityUsed || 0) * (1 + (this._wasteFactor || 0));

    const tr = document.createElement('tr');
    tr.dataset.matIdx = idx;
    tr.innerHTML = `
      <td style="cursor:grab;color:var(--color-text-tertiary);opacity:0;">${Icons.html('drag-handle', 14)}</td>
      <td>
        <input type="text" class="input" style="height:36px;font-size:13px;"
          value="${Format.sanitize(mat.name)}" placeholder="Material name" data-field="name">
      </td>
      <td class="cell-number">
        <input type="number" class="input input--number" style="height:36px;width:72px;"
          value="${mat.quantityUsed || ''}" placeholder="0" min="0" step="any" data-field="quantityUsed">
      </td>
      <td>
        <select class="input" style="height:36px;font-size:13px;padding:0 28px 0 8px;" data-field="unit">
          ${unitOptions}
        </select>
      </td>
      <td class="cell-number">
        <div class="input-wrap">
          <span class="input-prefix text-tertiary" style="font-size:12px;">${sym}</span>
          <input type="number" class="input input--number" style="height:36px;width:90px;padding-left:20px;"
            value="${mat.unitCost || ''}" placeholder="0.00" min="0" step="0.01" data-field="unitCost">
        </div>
      </td>
      <td class="cell-total text-data">${sym}${lineTotal.toFixed(2)}</td>
      <td class="cell-actions">
        <button class="btn btn--ghost btn--icon" style="width:32px;height:32px;" data-remove="${idx}" aria-label="Remove material" type="button">
          ${Icons.html('x', 12)}
        </button>
      </td>`;

    // Bind inputs
    tr.querySelectorAll('input, select').forEach(input => {
      input.addEventListener('input', () => {
        const field = input.dataset.field;
        if (!field) return;
        if (field === 'name') {
          this._materials[idx].name = input.value;
        } else if (field === 'unit') {
          this._materials[idx].unit = input.value;
        } else {
          this._materials[idx][field] = parseFloat(input.value) || 0;
        }
        this.recalcRow(tr, idx, sym);
        this.updateSubtotal();
        this.saveToProduct(product);
      });
    });

    tr.querySelector('[data-remove]').addEventListener('click', () => {
      this._materials.splice(idx, 1);
      this.renderRows(product);
      this.updateSubtotal();
      this.saveToProduct(product);
    });

    // Library autocomplete on name focus
    const nameInput = tr.querySelector('[data-field="name"]');
    nameInput.addEventListener('focus', () => this.showLibraryAutocomplete(nameInput, idx, tr, product));

    // Drag handle visibility
    const handle = tr.firstElementChild;
    tr.addEventListener('mouseenter', () => { handle.style.opacity = '1'; });
    tr.addEventListener('mouseleave', () => { handle.style.opacity = '0'; });

    tbody.appendChild(tr);
  },

  recalcRow(tr, idx, sym) {
    const mat   = this._materials[idx];
    const waste = 1 + (this._wasteFactor || 0);
    const total = (mat.unitCost || 0) * (mat.quantityUsed || 0) * waste;
    const totalCell = tr.querySelector('.cell-total');
    if (totalCell) totalCell.textContent = sym + total.toFixed(2);
  },

  updateSubtotal() {
    const el  = document.getElementById('materials-subtotal');
    if (!el) return;
    const sym   = (Store.get('business') || {}).currencySymbol || '$';
    const waste = 1 + (this._wasteFactor || 0);
    const total = this._materials.reduce(
      (s, m) => s + (m.unitCost || 0) * (m.quantityUsed || 0) * waste,
      0
    );
    el.textContent = 'Materials: ' + sym + total.toFixed(2);
  },

  addRow(defaults = {}) {
    const mat = {
      id: Store.genId('mat'),
      name: defaults.name || '',
      quantityUsed: 0,
      unit: 'pcs',
      unitCost: 0,
      wasteFactor: 0,
      libraryId: null,
      ...defaults,
    };
    this._materials.push(mat);
    const tbody = document.getElementById('materials-tbody');
    this.renderRow(mat, this._materials.length - 1, tbody, this._product);
    // Focus name field of new row
    const rows    = tbody.querySelectorAll('tr');
    const lastRow = rows[rows.length - 1];
    if (lastRow) {
      const inp = lastRow.querySelector('[data-field="name"]');
      if (inp) inp.focus();
    }
  },

  showLibraryAutocomplete(input, idx, tr, product) {
    const existing = document.querySelector('.lib-autocomplete');
    if (existing) existing.remove();

    const q = input.value.toLowerCase();
    if (!q) return;

    const matches = Store.getMaterials()
      .filter(m => m.name.toLowerCase().includes(q))
      .slice(0, 5);
    if (!matches.length) return;

    const sym      = (Store.get('business') || {}).currencySymbol || '$';
    const dropdown = document.createElement('div');
    dropdown.className = 'lib-autocomplete';
    dropdown.style.cssText = [
      'position:absolute',
      'z-index:200',
      'background:var(--color-surface-raised)',
      'border:1px solid var(--color-border-default)',
      'border-radius:8px',
      'box-shadow:var(--shadow-raised)',
      'min-width:240px',
      'overflow:hidden',
    ].join(';');

    matches.forEach(m => {
      const item = document.createElement('div');
      item.style.cssText = 'padding:10px 14px;cursor:pointer;font-size:13px;display:flex;justify-content:space-between;';
      item.innerHTML = `
        <span>${Format.sanitize(m.name)}</span>
        <span class="text-data text-secondary">${sym}${(m.currentUnitCost || 0).toFixed(2)}/${m.unit}</span>`;

      item.addEventListener('mousedown', e => {
        e.preventDefault();
        this._materials[idx] = {
          ...this._materials[idx],
          name:      m.name,
          unitCost:  m.currentUnitCost,
          unit:      m.unit,
          libraryId: m.id,
        };
        this.renderRows(product);
        this.saveToProduct(product);
        dropdown.remove();
      });
      item.addEventListener('mouseover', () => { item.style.background = 'var(--color-indigo-50)'; });
      item.addEventListener('mouseout',  () => { item.style.background = ''; });
      dropdown.appendChild(item);
    });

    const rect         = input.getBoundingClientRect();
    dropdown.style.top  = (rect.bottom + window.scrollY + 4) + 'px';
    dropdown.style.left = (rect.left + window.scrollX) + 'px';
    document.body.appendChild(dropdown);

    setTimeout(() => document.addEventListener('click', () => dropdown.remove(), { once: true }), 0);
  },

  bindTable(product) {
    const addRow = document.getElementById('add-material-row');
    if (addRow) {
      addRow.addEventListener('click',   ()  => this.addRow());
      addRow.addEventListener('keydown', e   => (e.key === 'Enter' || e.key === ' ') && this.addRow());
    }

    const wasteToggle = document.getElementById('waste-toggle');
    const wasteWrap   = document.getElementById('waste-input-wrap');
    const wastePct    = document.getElementById('waste-pct');

    if (wasteToggle) {
      wasteToggle.addEventListener('change', () => {
        if (wasteWrap) wasteWrap.style.display = wasteToggle.checked ? 'flex' : 'none';
        if (!wasteToggle.checked) {
          this._wasteFactor = 0;
          this.renderRows(product);
          this.saveToProduct(product);
        }
      });
    }

    if (wastePct) {
      wastePct.addEventListener('input', () => {
        this._wasteFactor = (parseFloat(wastePct.value) || 0) / 100;
        this.renderRows(product);
        this.saveToProduct(product);
      });
    }
  },

  saveToProduct(product) {
    product.materials    = JSON.parse(JSON.stringify(this._materials));
    product._wasteFactor = this._wasteFactor;
    product.pricing      = Calculator.computeAll(product);
    Store.saveProduct(product);
    EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
    EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
  },

  getData() {
    return { materials: this._materials, wasteFactor: this._wasteFactor };
  },
};
