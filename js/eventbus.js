/* AsterPrice EventBus — lightweight pub/sub */
const EventBus = (() => {
  const listeners = {};

  const EVENTS = {
    STORE_CHANGED:        'store:changed',
    STORE_SAVED:          'store:saved',
    PRODUCT_UPDATED:      'product:updated',
    PRODUCT_CREATED:      'product:created',
    PRODUCT_DELETED:      'product:deleted',
    MATERIAL_UPDATED:     'material:updated',
    CALCULATION_COMPLETE: 'calculation:complete',
    ROUTE_CHANGED:        'route:changed',
    THEME_CHANGED:        'theme:changed',
    ONBOARDING_COMPLETE:  'onboarding:complete',
    TOAST_SHOW:           'toast:show',
    MODAL_OPEN:           'modal:open',
    MODAL_CLOSE:          'modal:close',
    PANEL_TOGGLE:         'panel:toggle',
    SUMMARY_UPDATE:       'summary:update',
  };

  function on(event, handler) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(handler);
    return () => off(event, handler);
  }

  function once(event, handler) {
    const wrapper = (data) => { handler(data); off(event, wrapper); };
    return on(event, wrapper);
  }

  function off(event, handler) {
    if (!listeners[event]) return;
    listeners[event] = listeners[event].filter(h => h !== handler);
  }

  function emit(event, data) {
    if (!listeners[event]) return;
    listeners[event].slice().forEach(h => h(data));
  }

  function clear(event) {
    if (event) delete listeners[event];
    else Object.keys(listeners).forEach(k => delete listeners[k]);
  }

  return { on, once, off, emit, clear, EVENTS };
})();
