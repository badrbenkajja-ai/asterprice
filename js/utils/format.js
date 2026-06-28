/* AsterPrice Format utilities */
const Format = (() => {

  function currency(value, symbol = '$') {
    if (value == null || isNaN(value)) return symbol + '0.00';
    return symbol + Math.abs(value).toFixed(2);
  }

  function currencyFull(value, symbol = '$') {
    if (value == null || isNaN(value)) return symbol + '0.00';
    const neg = value < 0 ? '-' : '';
    return neg + symbol + Math.abs(value).toFixed(2);
  }

  function pct(value, decimals = 1) {
    if (value == null || isNaN(value)) return '0%';
    return value.toFixed(decimals) + '%';
  }

  function hours(h, m) {
    h = parseInt(h) || 0;
    m = parseInt(m) || 0;
    if (h === 0 && m === 0) return '—';
    if (h === 0) return m + 'm';
    if (m === 0) return h + 'h';
    return h + 'h ' + m + 'm';
  }

  function relativeDate(isoString) {
    if (!isoString) return '—';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffDays = Math.floor(diffMs / 86400000);
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return diffDays + ' days ago';
    if (diffDays < 30) return Math.floor(diffDays / 7) + ' weeks ago';
    if (diffDays < 365) return Math.floor(diffDays / 30) + ' months ago';
    return Math.floor(diffDays / 365) + ' years ago';
  }

  function shortDate(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function daysSince(isoString) {
    if (!isoString) return Infinity;
    return Math.floor((Date.now() - new Date(isoString)) / 86400000);
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function sanitize(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function truncate(str, max = 40) {
    if (!str) return '';
    return str.length > max ? str.slice(0, max) + '…' : str;
  }

  const _reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function countUp(el, target, duration = 600, prefix = '$', decimals = 2) {
    el.dataset.value = target;
    // Skip animation when user prefers reduced motion
    if (_reducedMotion.matches) {
      el.textContent = prefix + target.toFixed(decimals);
      return;
    }
    const start = parseFloat(el.dataset.prevValue || '0') || 0;
    el.dataset.prevValue = target;
    const startTime = performance.now();
    const range = target - start;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / Math.min(duration, 800), 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = prefix + (start + range * eased).toFixed(decimals);
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = prefix + target.toFixed(decimals);
    }
    requestAnimationFrame(step);
  }

  function animateRing(fillEl, pct, totalLength = 213.63) {
    const clampedPct = Math.max(0, Math.min(100, pct || 0));
    const offset = totalLength * (1 - clampedPct / 100);

    // Semantic ring colors matching design tokens
    let color = 'var(--color-teal-500)';      // ≥ 60%
    if (clampedPct < 20)       color = 'var(--color-red-500)';
    else if (clampedPct < 40)  color = 'var(--color-amber-600)';
    else if (clampedPct < 60)  color = 'var(--color-amber-500)';

    if (_reducedMotion.matches) {
      fillEl.style.transition = 'none';
    }
    fillEl.style.strokeDashoffset = offset;
    fillEl.style.stroke = color;
    return color;
  }

  function marginColor(pct) {
    if (pct >= 60) return 'var(--color-teal-500)';
    if (pct >= 40) return 'var(--color-amber-500)';
    if (pct >= 20) return 'var(--color-amber-600)';
    return 'var(--color-red-500)';
  }

  function marginLabel(pct) {
    if (pct >= 60) return 'Healthy';
    if (pct >= 40) return 'Acceptable';
    if (pct >= 20) return 'Tight';
    return 'Needs attention';
  }

  function healthGrade(score) {
    if (score >= 90) return 'A';
    if (score >= 75) return 'B';
    if (score >= 60) return 'C';
    if (score >= 45) return 'D';
    return 'F';
  }

  function healthColor(score) {
    if (score >= 75) return 'var(--color-teal-500)';
    if (score >= 60) return 'var(--color-amber-500)';
    if (score >= 45) return 'var(--color-amber-600)';
    return 'var(--color-red-500)';
  }

  function roundPrice(price, rule) {
    if (!rule || rule === 'none') return price;
    if (rule === '.99') return Math.ceil(price) - 0.01;
    if (rule === '.95') return Math.ceil(price) - 0.05;
    if (rule === 'dollar') return Math.round(price);
    if (rule === 'five') return Math.round(price / 5) * 5;
    return price;
  }

  function el(tag, cls = '', content = '') {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (content) e.innerHTML = content;
    return e;
  }

  return {
    currency, currencyFull, pct, hours, relativeDate, shortDate,
    daysSince, greeting, sanitize, truncate,
    countUp, animateRing, marginColor, marginLabel,
    healthGrade, healthColor, roundPrice, el
  };
})();
