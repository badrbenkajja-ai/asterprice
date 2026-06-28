const TemplatesPage = (() => {

  /* Per-template icon config: emoji (universally supported) + gradient colors */
  const ICON_STYLE = {
    'soy-candle-8oz':    { emoji: '🕯️', c1: '#FFE29A', c2: '#FFB300' },
    'cold-process-soap': { emoji: '🧼', c1: '#B2F0E8', c2: '#2EC4B6' },
    'stud-earrings':     { emoji: '💎', c1: '#DDD9FB', c2: '#6C63FF' },
    'amigurumi':         { emoji: '🧸', c1: '#FFD9B3', c2: '#FF8C42' },
    'birthday-cake':     { emoji: '🎂', c1: '#FFB3C6', c2: '#D63070' },
    'resin-coasters':    { emoji: '🌀', c1: '#E0C3FC', c2: '#9B59B6' },
    'hand-built-mug':    { emoji: '☕', c1: '#FFCBA4', c2: '#A0522D' },
    'embroidered-hoop':  { emoji: '🌸', c1: '#C8EDCE', c2: '#27AE60' },
  };

  function craftIcon(templateId) {
    const s = ICON_STYLE[templateId] || { emoji: '✦', c1: '#E0E0E0', c2: '#888' };
    return `<div class="tmpl-icon" style="background:linear-gradient(135deg,${s.c1} 0%,${s.c2} 100%);">${s.emoji}</div>`;
  }

  const TEMPLATES = [
    {
      id: 'soy-candle-8oz', craft: 'candles', name: '8oz Soy Candle', emoji: '🕯️',
      desc: 'Classic soy wax candle with fragrance and cotton wick.',
      materials: [
        { name: 'Soy Wax', quantityUsed: 230, unit: 'g', unitCost: 0.012 },
        { name: 'Fragrance Oil', quantityUsed: 15, unit: 'ml', unitCost: 0.05 },
        { name: 'Cotton Wick', quantityUsed: 1, unit: 'pcs', unitCost: 0.15 },
        { name: 'Glass Jar 8oz', quantityUsed: 1, unit: 'pcs', unitCost: 1.80 },
      ],
      labor: { hours: 0, minutes: 30, hourlyRate: 18 },
      packaging: [{ name: 'Label', quantity: 1, unitCost: 0.20 }, { name: 'Box', quantity: 1, unitCost: 0.75 }],
    },
    {
      id: 'cold-process-soap', craft: 'soap',     name: 'Cold Process Soap Bar', emoji: '🧼',
      desc: '4oz cold-process soap with essential oils.',
      materials: [
        { name: 'Olive Oil', quantityUsed: 140, unit: 'g', unitCost: 0.008 },
        { name: 'Coconut Oil', quantityUsed: 80, unit: 'g', unitCost: 0.006 },
        { name: 'Lye', quantityUsed: 30, unit: 'g', unitCost: 0.004 },
        { name: 'Essential Oil', quantityUsed: 8, unit: 'ml', unitCost: 0.08 },
      ],
      labor: { hours: 0, minutes: 45, hourlyRate: 18 },
      packaging: [{ name: 'Kraft Wrapper', quantity: 1, unitCost: 0.10 }, { name: 'Label', quantity: 1, unitCost: 0.12 }],
    },
    {
      id: 'stud-earrings', craft: 'jewelry',   name: 'Silver Stud Earrings', emoji: '💎',
      desc: 'Handmade sterling silver stud earrings.',
      materials: [
        { name: 'Sterling Silver Wire', quantityUsed: 5, unit: 'g', unitCost: 0.90 },
        { name: 'Earring Backs', quantityUsed: 2, unit: 'pcs', unitCost: 0.15 },
        { name: 'Solder', quantityUsed: 1, unit: 'g', unitCost: 0.20 },
      ],
      labor: { hours: 1, minutes: 0, hourlyRate: 22 },
      packaging: [{ name: 'Jewelry Box', quantity: 1, unitCost: 0.90 }, { name: 'Tissue', quantity: 1, unitCost: 0.05 }],
    },
    {
      id: 'amigurumi', craft: 'crochet',   name: 'Amigurumi Plush', emoji: '🧸',
      desc: 'Small crocheted stuffed animal (4" size).',
      materials: [
        { name: 'Yarn', quantityUsed: 30, unit: 'g', unitCost: 0.03 },
        { name: 'Fiberfill', quantityUsed: 15, unit: 'g', unitCost: 0.02 },
        { name: 'Safety Eyes 8mm', quantityUsed: 2, unit: 'pcs', unitCost: 0.08 },
      ],
      labor: { hours: 2, minutes: 30, hourlyRate: 18 },
      packaging: [{ name: 'Organza Bag', quantity: 1, unitCost: 0.30 }, { name: 'Tag', quantity: 1, unitCost: 0.08 }],
    },
    {
      id: 'birthday-cake', craft: 'bakery', name: '6" Birthday Cake', emoji: '🎂',
      desc: 'Custom frosted birthday cake, serves 8.',
      materials: [
        { name: 'Flour', quantityUsed: 300, unit: 'g', unitCost: 0.002 },
        { name: 'Butter', quantityUsed: 250, unit: 'g', unitCost: 0.01 },
        { name: 'Eggs', quantityUsed: 3, unit: 'pcs', unitCost: 0.40 },
        { name: 'Sugar', quantityUsed: 300, unit: 'g', unitCost: 0.002 },
        { name: 'Cream Cheese Frosting', quantityUsed: 200, unit: 'g', unitCost: 0.008 },
      ],
      labor: { hours: 2, minutes: 0, hourlyRate: 20 },
      packaging: [{ name: 'Cake Box', quantity: 1, unitCost: 2.50 }],
    },
    {
      id: 'resin-coasters', craft: 'resin',    name: 'Resin Coaster Set (4)', emoji: '🌀',
      desc: 'Set of 4 resin coasters with pigment swirls.',
      materials: [
        { name: 'Epoxy Resin', quantityUsed: 200, unit: 'ml', unitCost: 0.04 },
        { name: 'Pigment Powder', quantityUsed: 4, unit: 'g', unitCost: 0.30 },
        { name: 'Silicone Mold', quantityUsed: 1, unit: 'pcs', unitCost: 0.50 },
      ],
      labor: { hours: 1, minutes: 30, hourlyRate: 18 },
      packaging: [{ name: 'Gift Box', quantity: 1, unitCost: 1.20 }, { name: 'Velvet Bag', quantity: 1, unitCost: 0.60 }],
    },
    {
      id: 'hand-built-mug', craft: 'pottery', name: 'Hand-built Ceramic Mug', emoji: '☕',
      desc: '12oz ceramic mug, wheel thrown and glazed.',
      materials: [
        { name: 'Stoneware Clay', quantityUsed: 400, unit: 'g', unitCost: 0.004 },
        { name: 'Glaze', quantityUsed: 30, unit: 'ml', unitCost: 0.02 },
        { name: 'Kiln Electricity', quantityUsed: 1, unit: 'pcs', unitCost: 0.80 },
      ],
      labor: { hours: 2, minutes: 0, hourlyRate: 20 },
      packaging: [{ name: 'Box', quantity: 1, unitCost: 1.50 }, { name: 'Tissue', quantity: 2, unitCost: 0.10 }],
    },
    {
      id: 'embroidered-hoop', craft: 'embroidery', name: 'Embroidered Hoop Art (5")', emoji: '🌸',
      desc: 'Hand-embroidered floral hoop art, 5-inch hoop.',
      materials: [
        { name: 'Cotton Fabric', quantityUsed: 0.1, unit: 'yard', unitCost: 6.00 },
        { name: 'Embroidery Floss', quantityUsed: 5, unit: 'g', unitCost: 0.20 },
        { name: 'Wooden Hoop 5"', quantityUsed: 1, unit: 'pcs', unitCost: 1.20 },
      ],
      labor: { hours: 4, minutes: 0, hourlyRate: 20 },
      packaging: [{ name: 'Cellophane Bag', quantity: 1, unitCost: 0.20 }, { name: 'Tag', quantity: 1, unitCost: 0.08 }],
    },
  ];

  function render(container) {
    const craft = Store.get('business.craft') || 'all';
    const crafts = [...new Set(TEMPLATES.map(t => t.craft))];

    container.innerHTML = `
      <div class="page-inner">
        <div class="page-module-header">
          <h1 class="text-h2">Product Templates</h1>
          <p class="text-body text-secondary">Start with a real-world template, then customize it for your materials and prices.</p>
        </div>

        <!-- Filter chips -->
        <div class="chip-list page-module-filters" id="template-filters">
          <button class="chip ${craft === 'all' ? 'chip--selected' : ''}" data-craft-filter="all" type="button">All Crafts</button>
          ${crafts.map(c => `<button class="chip ${craft === c ? 'chip--selected' : ''}" data-craft-filter="${c}" type="button">${TEMPLATES.find(t => t.craft === c)?.emoji || ''} ${c.charAt(0).toUpperCase() + c.slice(1)}</button>`).join('')}
        </div>

        <div id="template-grid" class="template-grid stagger-children">
          ${renderTemplateCards(TEMPLATES, craft)}
        </div>
      </div>`;

    // Filter chips
    container.querySelectorAll('[data-craft-filter]').forEach(chip => {
      chip.addEventListener('click', () => {
        const filter = chip.dataset.craftFilter;
        container.querySelectorAll('[data-craft-filter]').forEach(c => c.classList.remove('chip--selected'));
        chip.classList.add('chip--selected');
        const grid = document.getElementById('template-grid');
        if (grid) {
          const filtered = filter === 'all' ? TEMPLATES : TEMPLATES.filter(t => t.craft === filter);
          grid.innerHTML = renderTemplateCards(filtered, filter);
          bindTemplateCards(container);
        }
      });
    });

    bindTemplateCards(container);
  }

  function renderTemplateCards(templates, activeCraft) {
    const sym = Store.get('business.currencySymbol') || '$';
    return templates.map(t => {
      const fakeProd = { materials: t.materials.map(m => ({ ...m, wasteFactor: 0 })), labor: t.labor, packaging: t.packaging || [], overhead: { mode:'simple', monthlyTotal:0, productsPerMonth:20, allocationMethod:'per-product' }, fees: { platforms:{ etsy:{ enabled:true, listingFee:0.20, transactionFee:0.065, paymentFee:0.03, paymentFixed:0.25 } }, taxRate:0 }, goals: { method:'margin', targetMarginPct:50 } };
      const pricing = Calculator.computeAll(fakeProd);
      const craftLabel = t.craft.charAt(0).toUpperCase() + t.craft.slice(1);
      return `<div class="card card--interactive template-card hover-lift" data-template-id="${t.id}" role="button" tabindex="0">
        <div class="tmpl-card-top">
          ${craftIcon(t.id)}
          <span class="tmpl-craft-badge">${craftLabel}</span>
        </div>
        <div class="tmpl-card-body">
          <div class="text-h5 tmpl-name">${Format.sanitize(t.name)}</div>
          <p class="text-body-sm text-secondary tmpl-desc">${Format.sanitize(t.desc)}</p>
        </div>
        <div class="tmpl-stats">
          <div class="tmpl-stat">
            <span class="tmpl-stat-label">Est. price</span>
            <span class="tmpl-stat-value">${sym}${pricing.recommendedPrice.toFixed(2)}</span>
          </div>
          <div class="tmpl-stat tmpl-stat--right">
            <span class="tmpl-stat-label">Labor</span>
            <span class="tmpl-stat-value">${Format.hours(t.labor.hours, t.labor.minutes)}</span>
          </div>
        </div>
        <button class="btn btn--primary btn--full" data-use-template="${t.id}">Use This Template</button>
      </div>`;
    }).join('');
  }

  function bindTemplateCards(container) {
    container.querySelectorAll('[data-use-template]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const t = TEMPLATES.find(tmpl => tmpl.id === btn.dataset.useTemplate);
        if (!t) return;
        useTemplate(t);
      });
    });
    container.querySelectorAll('.template-card').forEach(card => {
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') card.querySelector('[data-use-template]').click(); });
    });
  }

  function useTemplate(template) {
    const defaultRate = Store.get('business.targetHourlyRate') || 18;
    const product = Store.createProduct({
      name: template.name,
      imageEmoji: template.emoji,
      craft: template.craft,
      materials: template.materials.map(m => ({ id: Store.genId('mat'), wasteFactor: 0, libraryId: null, ...m })),
      labor: { ...template.labor, hourlyRate: template.labor.hourlyRate || defaultRate },
      packaging: (template.packaging || []).map(p => ({ id: Store.genId('pkg'), perOrder: false, ...p })),
    });
    product.pricing = Calculator.computeAll(product);
    Store.saveProduct(product);
    Toast.show({ type: 'success', title: 'Template applied.', body: product.name, duration: 2500 });
    Router.navigate('/products/' + product.id);
  }

  return { render };
})();
