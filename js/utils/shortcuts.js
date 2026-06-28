/* AsterPrice Keyboard Shortcuts */
const Shortcuts = (() => {
  const registry = [];

  function register({ key, meta = false, ctrl = false, shift = false, handler, description, scope = 'global' }) {
    registry.push({ key: key.toLowerCase(), meta, ctrl, shift, handler, description, scope });
  }

  function init() {
    document.addEventListener('keydown', e => {
      const key = e.key.toLowerCase();
      const isMeta = e.metaKey || e.ctrlKey;
      const isShift = e.shiftKey;
      const tag = document.activeElement && document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      for (const s of registry) {
        const modOk = s.meta ? isMeta : !isMeta || s.shift;
        const shiftOk = s.shift ? isShift : true;
        if (s.key !== key) continue;
        if (s.meta && !isMeta) continue;
        if (!s.meta && isMeta) continue;
        if (s.shift && !isShift) continue;

        // Allow Cmd+S even when typing
        if (isTyping && !(s.meta && (s.key === 's' || s.key === 'k'))) continue;

        e.preventDefault();
        s.handler(e);
        return;
      }
    });
  }

  function list() { return registry.map(s => ({ key: s.key, meta: s.meta, description: s.description })); }

  function formatShortcut(s) {
    const isMac = navigator.platform.toUpperCase().includes('MAC');
    const mod = isMac ? '⌘' : 'Ctrl';
    return (s.meta ? mod + '+' : '') + (s.shift ? 'Shift+' : '') + s.key.toUpperCase();
  }

  return { register, init, list, formatShortcut };
})();
