/* AsterPrice Router — hash-based client-side router */
const Router = (() => {
  const routes = [];
  let current = { path: '/', params: {}, query: {} };
  let _beforeEach = null;

  function register(pattern, handler) {
    routes.push({ pattern, regex: patternToRegex(pattern), keys: extractKeys(pattern), handler });
  }

  function patternToRegex(pattern) {
    const escaped = pattern.replace(/\//g, '\\/').replace(/:([^/]+)/g, '([^/]+)');
    return new RegExp('^' + escaped + '$');
  }

  function extractKeys(pattern) {
    const keys = [];
    const rx = /:([^/]+)/g;
    let m;
    while ((m = rx.exec(pattern)) !== null) keys.push(m[1]);
    return keys;
  }

  function parseHash() {
    const hash = window.location.hash.slice(1) || '/';
    const [pathPart, queryPart] = hash.split('?');
    const query = {};
    if (queryPart) {
      queryPart.split('&').forEach(pair => {
        const [k, v] = pair.split('=');
        if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    return { path: pathPart || '/', query };
  }

  function navigate(path, query = {}) {
    const qs = Object.keys(query).length
      ? '?' + Object.entries(query).map(([k,v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')
      : '';
    window.location.hash = path + qs;
  }

  function resolve() {
    const { path, query } = parseHash();
    current = { path, params: {}, query };

    for (const route of routes) {
      const match = path.match(route.regex);
      if (match) {
        const params = {};
        route.keys.forEach((key, i) => { params[key] = match[i + 1]; });
        current = { path, params, query };

        if (_beforeEach) {
          const result = _beforeEach(current);
          if (result === false) return;
          if (typeof result === 'string') { navigate(result); return; }
        }

        route.handler(current);
        EventBus.emit(EventBus.EVENTS.ROUTE_CHANGED, current);
        return;
      }
    }

    // Fallback to home
    navigate('/');
  }

  function start() {
    window.addEventListener('hashchange', resolve);
    resolve();
  }

  function beforeEach(fn) { _beforeEach = fn; }

  function getCurrent() { return current; }

  return { register, navigate, start, beforeEach, getCurrent };
})();
