/* AsterPrice Toast + Tooltip System */

// ─── Toast ───────────────────────────────────────────────────────────────────
const Toast = (() => {
  let container = null;

  function getContainer() {
    if (!container) container = document.getElementById('toast-container');
    return container;
  }

  function show({ type = 'info', title = '', body = '', duration = 4000, action = null }) {
    const c = getContainer();
    if (!c) return;

    const icons = {
      autosave: 'check-circle', info: 'info', success: 'check-circle',
      warning: 'alert-triangle', error: 'x-circle'
    };
    const iconColors = {
      autosave: 'var(--color-teal-600)',  info: 'var(--color-indigo-500)',
      success: 'var(--color-teal-600)',   warning: 'var(--color-amber-600)',
      error: 'var(--color-red-500)'
    };

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
      <div class="toast-icon" style="color:${iconColors[type] || 'var(--color-indigo-500)'}">
        ${Icons.html(icons[type] || 'info', 18)}
      </div>
      <div class="toast-body">
        <div class="toast-title">${Format.sanitize(title)}</div>
        ${body ? `<div class="toast-message">${Format.sanitize(body)}</div>` : ''}
        ${action ? `<button class="toast-action btn btn--ghost btn--sm" style="margin-top:6px;padding:0 8px;">${Format.sanitize(action.label)}</button>` : ''}
      </div>
      <button class="toast-close" aria-label="Dismiss">
        ${Icons.html('x', 14)}
      </button>`;

    if (action) {
      toast.querySelector('.toast-action').addEventListener('click', () => {
        action.fn && action.fn();
        dismiss(toast);
      });
    }
    toast.querySelector('.toast-close').addEventListener('click', () => dismiss(toast));

    c.appendChild(toast);

    if (duration > 0) {
      setTimeout(() => dismiss(toast), duration);
    }
    return toast;
  }

  function dismiss(toast) {
    if (!toast || !toast.parentNode) return;
    toast.style.animation = 'toast-out 150ms var(--ease-exit) forwards';
    setTimeout(() => toast.parentNode && toast.parentNode.removeChild(toast), 160);
  }

  function autosave() {
    show({ type: 'autosave', title: 'Saved', duration: 2000 });
  }

  return { show, dismiss, autosave };
})();

// ─── Tooltip ─────────────────────────────────────────────────────────────────
const Tooltip = (() => {
  let tooltipEl = null;

  function getEl() {
    if (!tooltipEl) {
      tooltipEl = document.createElement('div');
      tooltipEl.id = 'tooltip';
      tooltipEl.style.cssText = `
        position:fixed;z-index:500;background:var(--color-surface-raised);
        color:var(--color-text-primary);font-size:12px;line-height:1.5;
        padding:8px 12px;border-radius:8px;max-width:240px;pointer-events:none;
        box-shadow:var(--shadow-raised);border:1px solid var(--color-border-default);
        opacity:0;transition:opacity 150ms ease;display:none;
      `;
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function init() {
    document.addEventListener('mouseover', e => {
      const target = e.target.closest('[data-tooltip]');
      if (!target) return;
      const el = getEl();
      el.textContent = target.dataset.tooltip;
      el.style.display = 'block';
      requestAnimationFrame(() => { el.style.opacity = '1'; });
      position(target, el);
    });
    document.addEventListener('mouseout', e => {
      if (!e.target.closest('[data-tooltip]')) return;
      const el = getEl();
      el.style.opacity = '0';
      setTimeout(() => { el.style.display = 'none'; }, 150);
    });
    document.addEventListener('mousemove', e => {
      const target = e.target.closest('[data-tooltip]');
      if (!target || !tooltipEl) return;
      position(target, tooltipEl);
    });
  }

  function position(target, el) {
    const r = target.getBoundingClientRect();
    const tw = el.offsetWidth || 120;
    let left = r.left + r.width / 2 - tw / 2;
    let top = r.top - el.offsetHeight - 8;
    if (top < 8) top = r.bottom + 8;
    if (left < 8) left = 8;
    if (left + tw > window.innerWidth - 8) left = window.innerWidth - tw - 8;
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  return { init };
})();
