const LibraryPage = (() => {
  let _search = '';
  let _sortBy = 'name';

  function render(container) {
    const materials = Store.getMaterials();
    const sym = Store.get('business.currencySymbol') || '$';

    container.innerHTML = `
      <div class="page-inner">
        <div class="page-list-header">
          <div>
            <h1 class="text-h2">Material Library</h1>
            <p class="text-body text-secondary">${materials.length} material${materials.length !== 1 ? 's' : ''} · shared across all products</p>
          </div>
          <div class="page-list-header-actions">
            <button class="btn btn--primary" id="add-lib-material">${Icons.html('plus', 16)} Add Material</button>
          </div>
        </div>

        <!-- Search + filter bar -->
        <div class="lib-toolbar">
          <div class="input-search-wrap lib-search-wrap">
            <span class="input-search-icon">${Icons.html('search', 16)}</span>
            <input type="text" id="lib-search" class="input" placeholder="Search materials…" value="${Format.sanitize(_search)}">
          </div>
          <select id="lib-sort" class="input lib-sort-select">
            <option value="name" ${_sortBy === 'name' ? 'selected' : ''}>Sort: Name</option>
            <option value="cost" ${_sortBy === 'cost' ? 'selected' : ''}>Sort: Unit Cost</option>
            <option value="updated" ${_sortBy === 'updated' ? 'selected' : ''}>Sort: Last Updated</option>
            <option value="stale" ${_sortBy === 'stale' ? 'selected' : ''}>Sort: Stale First</option>
          </select>
        </div>

        <!-- Stale alert banner -->
        ${renderStaleBanner(materials, sym)}

        <!-- Materials list -->
        <div id="lib-materials-list">${renderMaterialsList(materials, sym)}</div>
      </div>

      <!-- Material detail modal (hidden) -->
      <div id="lib-material-modal" hidden class="modal-root" aria-modal="true" role="dialog" aria-label="Edit Material">
        <div class="modal-backdrop" id="lib-modal-backdrop"></div>
        <div class="modal-dialog" style="max-width:560px;max-height:85vh;overflow-y:auto;">
          <div id="lib-modal-content"></div>
        </div>
      </div>`;

    // Bind search
    const searchEl = document.getElementById('lib-search');
    if (searchEl) {
      let searchTimer;
      searchEl.addEventListener('input', () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
          _search = searchEl.value;
          const list = document.getElementById('lib-materials-list');
          if (list) list.innerHTML = renderMaterialsList(getFilteredMaterials(), sym);
          bindListActions(container, sym);
        }, 200);
      });
    }

    // Sort
    const sortEl = document.getElementById('lib-sort');
    if (sortEl) sortEl.addEventListener('change', () => {
      _sortBy = sortEl.value;
      const list = document.getElementById('lib-materials-list');
      if (list) list.innerHTML = renderMaterialsList(getFilteredMaterials(), sym);
      bindListActions(container, sym);
    });

    // Add material
    const addBtn = document.getElementById('add-lib-material');
    if (addBtn) addBtn.addEventListener('click', () => openMaterialModal(null, container, sym));

    // Modal backdrop
    document.getElementById('lib-modal-backdrop') && document.getElementById('lib-modal-backdrop').addEventListener('click', () => closeMaterialModal());

    bindListActions(container, sym);
  }

  function getFilteredMaterials() {
    let mats = Store.getMaterials();
    if (_search) {
      const q = _search.toLowerCase();
      mats = mats.filter(m => m.name.toLowerCase().includes(q) || (m.supplier || '').toLowerCase().includes(q) || (m.category || '').toLowerCase().includes(q));
    }
    switch (_sortBy) {
      case 'cost': mats = [...mats].sort((a, b) => (b.currentUnitCost || 0) - (a.currentUnitCost || 0)); break;
      case 'updated': mats = [...mats].sort((a, b) => new Date(b.lastUpdatedAt) - new Date(a.lastUpdatedAt)); break;
      case 'stale': mats = [...mats].sort((a, b) => Format.daysSince(a.lastUpdatedAt) - Format.daysSince(b.lastUpdatedAt)).reverse(); break;
      default: mats = [...mats].sort((a, b) => a.name.localeCompare(b.name));
    }
    return mats;
  }

  function renderStaleBanner(materials, sym) {
    const stale = materials.filter(m => Format.daysSince(m.lastUpdatedAt) > 30);
    if (!stale.length) return '';
    return `<div class="card insight-card--warning" style="margin-bottom:16px;padding:14px 16px;display:flex;align-items:center;gap:12px;">
      <span style="color:var(--color-amber-500);">${Icons.html('alert-triangle', 18)}</span>
      <span class="text-body-sm">${stale.length} material${stale.length > 1 ? 's' : ''} haven't been updated in 30+ days. Consider refreshing prices from your supplier.</span>
    </div>`;
  }

  function renderMaterialsList(materials, sym) {
    if (!materials.length) {
      return `<div class="empty-state">
        <div class="empty-state-icon">${Icons.html('library', 36)}</div>
        <p class="empty-state-title">No materials yet</p>
        <p class="empty-state-body">Add materials to your library to sync costs across all products automatically.</p>
      </div>`;
    }
    return `<div class="data-table">
      <table>
        <thead><tr>
          <th>Material</th>
          <th>Category</th>
          <th style="width:80px;">Unit</th>
          <th style="width:120px;" class="cell-number">Unit Cost</th>
          <th style="width:100px;">Used In</th>
          <th style="width:100px;">Updated</th>
          <th style="width:80px;"></th>
        </tr></thead>
        <tbody>
          ${materials.map(m => {
            const stale = Format.daysSince(m.lastUpdatedAt) > 30;
            const usedIn = (m.usedInProductIds || []).length;
            return `<tr class="${stale ? 'row-stale' : ''}" data-mat-id="${m.id}" style="cursor:pointer;" role="button">
              <td>
                <div style="display:flex;align-items:center;gap:8px;">
                  ${m.isFavorite ? `<span style="color:var(--color-amber-500);">${Icons.html('star', 14)}</span>` : ''}
                  <span class="text-body-sm" style="font-weight:500;">${Format.sanitize(m.name)}</span>
                  ${stale ? `<span class="health-pill health-pill--warning" style="font-size:10px;padding:1px 6px;">Stale</span>` : ''}
                </div>
                ${m.supplier ? `<div class="text-caption text-tertiary">${Format.sanitize(m.supplier)}</div>` : ''}
              </td>
              <td class="text-body-sm text-secondary">${Format.sanitize(m.category || '—')}</td>
              <td class="text-body-sm text-secondary">${Format.sanitize(m.unit || 'pcs')}</td>
              <td class="cell-number text-data">${sym}${(m.currentUnitCost || 0).toFixed(3)}</td>
              <td class="text-body-sm text-secondary">${usedIn > 0 ? usedIn + ' product' + (usedIn > 1 ? 's' : '') : '—'}</td>
              <td class="text-body-sm text-secondary">${Format.relativeDate(m.lastUpdatedAt)}</td>
              <td class="cell-actions" style="display:flex;gap:4px;">
                <button class="btn btn--ghost btn--icon" style="width:30px;height:30px;" data-edit-mat="${m.id}" aria-label="Edit">${Icons.html('edit', 13)}</button>
                <button class="btn btn--ghost btn--icon" style="width:30px;height:30px;color:var(--color-red-500);" data-delete-mat="${m.id}" aria-label="Delete">${Icons.html('trash', 13)}</button>
              </td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>
    </div>`;
  }

  function bindListActions(container, sym) {
    container.querySelectorAll('[data-mat-id]').forEach(row => {
      row.addEventListener('click', e => {
        if (e.target.closest('[data-edit-mat]') || e.target.closest('[data-delete-mat]')) return;
        openMaterialModal(row.dataset.matId, container, sym);
      });
    });
    container.querySelectorAll('[data-edit-mat]').forEach(btn => {
      btn.addEventListener('click', () => openMaterialModal(btn.dataset.editMat, container, sym));
    });
    container.querySelectorAll('[data-delete-mat]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const mat = Store.getMaterial(btn.dataset.deleteMat);
        if (!mat) return;
        if (mat.usedInProductIds && mat.usedInProductIds.length > 0) {
          if (!confirm(`"${mat.name}" is used in ${mat.usedInProductIds.length} product(s). Delete anyway?`)) return;
        }
        Store.deleteMaterial(btn.dataset.deleteMat);
        render(container);
        Toast.show({ type: 'info', title: 'Material deleted', duration: 2000 });
      });
    });
  }

  function openMaterialModal(matId, container, sym) {
    const mat = matId ? Store.getMaterial(matId) : Store.createMaterial();
    if (!mat) return;
    const history = mat.priceHistory || [];
    const isNew = !matId;
    const CATEGORIES = ['Raw Material','Packaging','Fragrance','Colorant','Hardware','Tool','Consumable','Other'];

    const modalContent = document.getElementById('lib-modal-content');
    if (!modalContent) return;
    modalContent.innerHTML = `
      <div class="modal-header">
        <h2 class="modal-title">${isNew ? 'New Material' : 'Edit Material'}</h2>
        <button class="modal-close" id="lib-modal-close" aria-label="Close">${Icons.html('x', 18)}</button>
      </div>
      <div class="modal-body">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-4);margin-bottom:var(--space-4);">
          <div class="input-group" style="grid-column:1/-1;">
            <label class="input-label" for="mat-name">Material name *</label>
            <input type="text" id="mat-name" class="input" value="${Format.sanitize(mat.name)}" placeholder="e.g. Soy Wax" autocomplete="off">
          </div>
          <div class="input-group">
            <label class="input-label" for="mat-category">Category</label>
            <select id="mat-category" class="input">
              ${CATEGORIES.map(c => `<option ${mat.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="input-group">
            <label class="input-label" for="mat-unit">Unit</label>
            <select id="mat-unit" class="input">
              ${['g','kg','oz','lb','ml','L','fl oz','cup','tsp','tbsp','m','cm','inch','yard','pcs','sheets','rolls','packs','bags','sets'].map(u =>
                `<option value="${u}" ${mat.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
            </select>
          </div>
          <div class="input-group">
            <label class="input-label" for="mat-cost">Cost per unit</label>
            <div class="input-wrap">
              <span class="input-prefix">${sym}</span>
              <input type="number" id="mat-cost" class="input" value="${mat.currentUnitCost || ''}" min="0" step="0.001" placeholder="0.00">
            </div>
          </div>
          <div class="input-group">
            <label class="input-label" for="mat-supplier">Supplier</label>
            <input type="text" id="mat-supplier" class="input" value="${Format.sanitize(mat.supplier || '')}" placeholder="e.g. CandleScience">
          </div>
          <div class="input-group" style="grid-column:1/-1;">
            <label class="input-label" for="mat-notes">Notes</label>
            <input type="text" id="mat-notes" class="input" value="${Format.sanitize(mat.notes || '')}" placeholder="Any notes…">
          </div>
          <div style="grid-column:1/-1;display:flex;align-items:center;gap:var(--space-2);">
            <input type="checkbox" id="mat-fav" ${mat.isFavorite ? 'checked' : ''} style="width:14px;height:14px;accent-color:var(--color-indigo-500);">
            <label class="input-label" for="mat-fav" style="cursor:pointer;margin:0;">Mark as favourite</label>
          </div>
        </div>

        ${history.length > 0 ? `
        <div style="margin-bottom:var(--space-4);">
          <p class="text-label text-secondary" style="margin-bottom:var(--space-2);">Price History</p>
          <div style="display:flex;flex-direction:column;gap:var(--space-1);max-height:120px;overflow-y:auto;">
            ${history.slice(0, 8).map(h => `
              <div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid var(--color-border-default);">
                <span class="text-secondary">${Format.shortDate(h.date)}</span>
                <span class="text-data">${sym}${(h.unitCost || 0).toFixed(3)}</span>
              </div>`).join('')}
          </div>
        </div>` : ''}
      </div>
      <div class="modal-footer">
        <button class="btn btn--ghost" id="lib-modal-cancel" type="button">Cancel</button>
        <button class="btn btn--primary" id="lib-modal-save" type="button">Save Material</button>
      </div>`;

    document.getElementById('lib-material-modal').removeAttribute('hidden');

    document.getElementById('lib-modal-close').addEventListener('click', closeMaterialModal);
    document.getElementById('lib-modal-cancel').addEventListener('click', closeMaterialModal);
    document.getElementById('lib-modal-save').addEventListener('click', () => {
      const name = document.getElementById('mat-name').value.trim();
      if (!name) { document.getElementById('mat-name').focus(); return; }
      mat.name = name;
      mat.category = document.getElementById('mat-category').value;
      mat.unit = document.getElementById('mat-unit').value;
      mat.currentUnitCost = parseFloat(document.getElementById('mat-cost').value) || 0;
      mat.supplier = document.getElementById('mat-supplier').value.trim();
      mat.notes = document.getElementById('mat-notes').value.trim();
      mat.isFavorite = document.getElementById('mat-fav').checked;
      Store.saveMaterial(mat);
      closeMaterialModal();
      render(container);
      Toast.show({ type: 'success', title: isNew ? 'Material added' : 'Material updated', duration: 2000 });
    });
  }

  function closeMaterialModal() {
    const modal = document.getElementById('lib-material-modal');
    if (modal) modal.setAttribute('hidden', '');
  }

  return { render };
})();
