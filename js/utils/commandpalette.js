/* AsterPrice Command Palette */
const CommandPalette = (() => {
  let isOpen = false;
  let selectedIndex = 0;
  let currentItems = [];

  const staticActions = [
    { id: 'new-product',     label: 'New Product',              icon: 'plus',        shortcut: 'N', action: () => Router.navigate('/products/new') },
    { id: 'go-home',         label: 'Go to Home',               icon: 'home',        action: () => Router.navigate('/') },
    { id: 'go-products',     label: 'Go to Products',           icon: 'products',    action: () => Router.navigate('/products') },
    { id: 'go-library',      label: 'Go to Library',            icon: 'library',     action: () => Router.navigate('/library') },
    { id: 'go-insights',     label: 'Go to Insights',           icon: 'insights',    action: () => Router.navigate('/insights') },
    { id: 'go-simulator',    label: 'Go to Simulator',          icon: 'simulator',   action: () => Router.navigate('/simulator') },
    { id: 'go-templates',    label: 'Browse Templates',         icon: 'templates',   action: () => Router.navigate('/templates') },
    { id: 'go-settings',     label: 'Settings',                 icon: 'settings',    shortcut: ',', action: () => Router.navigate('/settings') },
    { id: 'toggle-theme',    label: 'Toggle Dark Mode',         icon: 'moon',        action: () => App.toggleTheme() },
    { id: 'export',          label: 'Export Current Product',   icon: 'export',      action: () => EventBus.emit('export:open') },
    { id: 'force-save',      label: 'Save Now',                 icon: 'save',        shortcut: 'S', action: () => Store.forceSave() },
  ];

  function open() {
    if (isOpen) return;
    isOpen = true;
    const el = document.getElementById('command-palette');
    el.removeAttribute('hidden');
    el.setAttribute('aria-hidden', 'false');
    const input = document.getElementById('cp-input');
    input.value = '';
    render('');
    requestAnimationFrame(() => input.focus());
    document.getElementById('cp-backdrop').addEventListener('click', close);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    const el = document.getElementById('command-palette');
    el.setAttribute('hidden', '');
    el.setAttribute('aria-hidden', 'true');
    document.getElementById('cp-input').value = '';
  }

  function render(query) {
    const q = query.toLowerCase().trim();
    const results = document.getElementById('cp-results');
    if (!results) return;

    // Build item list
    const products = Store.getProducts().slice(0, 5).map(p => ({
      id: 'product-' + p.id,
      label: p.name,
      icon: 'products',
      meta: Format.currency(p.pricing ? p.pricing.sellingPrice : 0),
      section: 'Recent Products',
      action: () => Router.navigate('/products/' + p.id)
    }));

    const allItems = [
      ...staticActions.map(a => ({ ...a, section: 'Actions' })),
      ...products
    ];

    // Filter
    currentItems = q
      ? allItems.filter(item => item.label.toLowerCase().includes(q))
      : allItems;

    selectedIndex = 0;

    if (currentItems.length === 0) {
      results.innerHTML = `<div class="empty-state" style="min-height:80px;padding:24px;"><p class="text-body-sm text-secondary">No results for "${Format.sanitize(query)}"</p></div>`;
      return;
    }

    // Group by section
    const sections = {};
    currentItems.forEach(item => {
      const s = item.section || 'Actions';
      if (!sections[s]) sections[s] = [];
      sections[s].push(item);
    });

    let html = '';
    let globalIdx = 0;
    Object.entries(sections).forEach(([section, items]) => {
      html += `<div class="cp-section-header">${Format.sanitize(section)}</div>`;
      items.forEach((item, i) => {
        const idx = globalIdx++;
        const shortcut = item.shortcut ? `<kbd class="cp-item-shortcut">⌘${item.shortcut}</kbd>` : '';
        const meta = item.meta ? `<span class="cp-item-shortcut text-data">${Format.sanitize(item.meta)}</span>` : '';
        const highlighted = q ? item.label.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), '<mark>$1</mark>') : item.label;
        html += `<div class="cp-item" role="option" data-idx="${idx}" ${idx === 0 ? 'aria-selected="true"' : ''}>
          <span class="cp-item-icon">${Icons.html(item.icon || 'arrow-right', 16)}</span>
          <span class="cp-item-label">${highlighted}</span>
          ${meta}${shortcut}
        </div>`;
      });
    });

    results.innerHTML = html;

    // Bind clicks
    results.querySelectorAll('.cp-item').forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.idx);
        activate(idx);
      });
      el.addEventListener('mouseenter', () => {
        selectedIndex = parseInt(el.dataset.idx);
        updateSelected();
      });
    });
  }

  function updateSelected() {
    const items = document.querySelectorAll('.cp-item');
    items.forEach((el, i) => {
      el.setAttribute('aria-selected', i === selectedIndex ? 'true' : 'false');
      if (i === selectedIndex) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function activate(idx) {
    if (currentItems[idx]) {
      close();
      setTimeout(() => currentItems[idx].action && currentItems[idx].action(), 50);
    }
  }

  function init() {
    const input = document.getElementById('cp-input');
    if (!input) return;

    input.addEventListener('input', e => render(e.target.value));

    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, currentItems.length - 1);
        updateSelected();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, 0);
        updateSelected();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        activate(selectedIndex);
      } else if (e.key === 'Escape') {
        close();
      }
    });
  }

  return { open, close, init };
})();
