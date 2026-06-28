const LaborSection = {
  init(product, container) {
    this.render(product, container);
  },

  render(product, container) {
    const l         = product.labor || { hours: 0, minutes: 0, hourlyRate: 18 };
    const target    = Store.get('business.targetHourlyRate') || 18;
    const sym       = Store.get('business.currencySymbol') || '$';
    const laborCost = Calculator.computeLaborCost(product);

    container.innerHTML = `
      <p class="text-body-sm text-secondary" style="margin-bottom:20px;">Your time is your most valuable ingredient.</p>

      <div style="display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap;margin-bottom:24px;">
        <div class="input-group">
          <label class="input-label" for="labor-hours">Hours</label>
          <input type="number" id="labor-hours" class="input input--number" style="width:90px;"
            value="${l.hours || 0}" min="0" max="999" placeholder="0">
        </div>
        <div class="input-group">
          <label class="input-label" for="labor-minutes">Minutes</label>
          <input type="number" id="labor-minutes" class="input input--number" style="width:90px;"
            value="${l.minutes || 0}" min="0" max="59" placeholder="0">
        </div>
        <div class="input-group" style="flex:1;min-width:180px;">
          <label class="input-label" for="labor-rate">Hourly rate</label>
          <div class="input-wrap">
            <span class="input-prefix">${sym}</span>
            <input type="number" id="labor-rate" class="input" style="padding-left:32px;"
              value="${l.hourlyRate || target}" min="0" max="500" step="0.50" placeholder="${target}">
          </div>
        </div>
      </div>

      <div class="chip-list" style="margin-bottom:20px;">
        <button class="chip" data-rate="${target}" type="button">My Target: ${sym}${target}</button>
        <button class="chip" data-rate="15"        type="button">Min. Wage ${sym}15</button>
        <button class="chip" data-rate="35"        type="button">Pro Rate ${sym}35</button>
      </div>

      <div class="card result-metric-card">
        <div>
          <p class="text-label text-secondary">Total Time</p>
          <p class="text-h5" id="labor-time-display">${Format.hours(l.hours, l.minutes)}</p>
        </div>
        <div style="text-align:right;">
          <p class="text-label text-secondary">Labor Cost</p>
          <p class="text-price-md" id="labor-cost-display">${sym}${laborCost.toFixed(2)}</p>
        </div>
      </div>

      <p class="text-caption text-tertiary" id="labor-effective-rate" style="margin-top:12px;"></p>`;

    // ─── Bind ─────────────────────────────────────────────────────────────────

    const hoursEl = document.getElementById('labor-hours');
    const minEl   = document.getElementById('labor-minutes');
    const rateEl  = document.getElementById('labor-rate');

    const update = () => {
      let h = parseInt(hoursEl.value) || 0;
      let m = parseInt(minEl.value)   || 0;

      // Carry overflow minutes into hours
      if (m > 59) {
        h += Math.floor(m / 60);
        m  = m % 60;
        hoursEl.value = h;
        minEl.value   = m;
      }

      const rate = parseFloat(rateEl.value) || 0;
      product.labor = { hours: h, minutes: m, hourlyRate: rate };

      const cost = Calculator.computeLaborCost(product);
      document.getElementById('labor-time-display').textContent = Format.hours(h, m);
      document.getElementById('labor-cost-display').textContent = sym + cost.toFixed(2);

      product.pricing = Calculator.computeAll(product);

      const effRate = product.pricing.effectiveHourlyRate;
      const effEl   = document.getElementById('labor-effective-rate');
      if (effEl && effRate !== null && effRate !== undefined) {
        const color = effRate >= target
          ? 'var(--color-teal-600)'
          : effRate >= target * 0.7
            ? 'var(--color-amber-600)'
            : 'var(--color-red-500)';
        effEl.innerHTML = `<span style="color:${color}">At your current price, you earn ${sym}${effRate.toFixed(2)}/hr.</span> Your target is ${sym}${target}/hr.`;
      }

      Store.saveProduct(product);
      EventBus.emit(EventBus.EVENTS.CALCULATION_COMPLETE, product);
      EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE, product);
    };

    [hoursEl, minEl, rateEl].forEach(el => el && el.addEventListener('input', update));

    document.querySelectorAll('[data-rate]').forEach(btn => {
      btn.addEventListener('click', () => {
        rateEl.value = btn.dataset.rate;
        update();
      });
    });
  },
};
