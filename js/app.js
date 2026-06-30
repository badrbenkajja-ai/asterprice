/* AsterPrice Application Entry Point */
const App = (() => {

  // ─── Boot ────────────────────────────────────────────────────────────────────
  function init() {
    try {
      Store.initialize();
      Icons.inject();
      Tooltip.init();
      Shortcuts.init();
      CommandPalette.init();
      applySavedTheme();
      applySavedCraft();
      registerRoutes();
      registerShortcuts();
      setupNavLinks();
      setupGlobalListeners();
    } catch (e) {
      console.error('AsterPrice: init error', e);
    }

    // Splash → onboarding or app
    hideSplash(() => {
      try {
        const onboardingDone = Store.get('settings.onboardingComplete');
        if (!onboardingDone) {
          document.getElementById('app-shell').setAttribute('hidden', '');
          Onboarding.show();
        } else {
          document.getElementById('app-shell').removeAttribute('hidden');
          Router.start();
        }
      } catch (e) {
        console.error('AsterPrice: navigation error', e);
        const shell = document.getElementById('app-shell');
        if (shell) shell.removeAttribute('hidden');
      }
    });

    // Autosave indicator
    EventBus.on(EventBus.EVENTS.STORE_SAVED, () => {
      // Top-bar save indicator
      const indicator = document.getElementById('save-indicator');
      if (indicator) {
        indicator.textContent = '✓ Saved';
        indicator.style.opacity = '1';
        setTimeout(() => { indicator.style.opacity = '0'; }, 2000);
      }

      // Summary panel autosave text
      const autosaveEl = document.getElementById('summary-autosave');
      if (autosaveEl) {
        autosaveEl.textContent = 'Saved just now';
        autosaveEl.style.color = 'var(--color-teal-600)';
        setTimeout(() => {
          autosaveEl.textContent = 'All changes saved';
          autosaveEl.style.color = '';
        }, 3000);
      }
    });

    // Onboarding complete → start router
    EventBus.on(EventBus.EVENTS.ONBOARDING_COMPLETE, () => {
      document.getElementById('app-shell').removeAttribute('hidden');
      setupNavLinks();
      Router.start();
    });
  }

  // ─── Splash ─────────────────────────────────────────────────────────────────
  function hideSplash(callback) {
    const splash = document.getElementById('splash-screen');
    if (!splash) { callback(); return; }
    setTimeout(() => {
      splash.classList.add('splash-exit');
      setTimeout(() => {
        // Force-remove from DOM so no CSS rule (e.g. display:flex) can block it
        splash.style.display = 'none';
        try { splash.remove(); } catch (_) {}
        try { callback(); } catch (e) {
          console.error('AsterPrice: boot callback error', e);
          const shell = document.getElementById('app-shell');
          if (shell) shell.removeAttribute('hidden');
        }
      }, 350);
    }, 1100);
  }

  // ─── Theme ──────────────────────────────────────────────────────────────────
  function applySavedTheme() {
    const theme = Store.get('settings.theme') || 'light';
    document.body.setAttribute('data-theme', theme);
  }

  function toggleTheme() {
    const current = document.body.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    Store.set('settings.theme', next);
    EventBus.emit(EventBus.EVENTS.THEME_CHANGED, next);
  }

  function applySavedCraft() {
    const craft = Store.get('business.craft') || '';
    if (craft) document.body.setAttribute('data-craft', craft);
  }

  // ─── Routes ─────────────────────────────────────────────────────────────────
  function registerRoutes() {
    const main = document.getElementById('page-container');
    if (!main) return;

    // Guard: redirect to onboarding if not done
    Router.beforeEach(route => {
      if (!Store.get('settings.onboardingComplete') && route.path !== '/') {
        return false;
      }
    });

    Router.register('/', () => {
      setActiveNav('home');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      Dashboard.render(main);
    });

    Router.register('/products', () => {
      setActiveNav('products');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      ProductPage.renderList(main);
    });

    Router.register('/products/:id', ctx => {
      setActiveNav('products');
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      ProductPage.renderDetail(main, ctx.params.id);
    });

    Router.register('/products/:id/:section', ctx => {
      setActiveNav('products');
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      ProductPage.renderDetail(main, ctx.params.id, ctx.params.section);
    });

    Router.register('/library', () => {
      setActiveNav('library');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      LibraryPage.render(main);
    });

    Router.register('/insights', () => {
      setActiveNav('insights');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      InsightsPage.render(main);
    });

    Router.register('/simulator', () => {
      setActiveNav('simulator');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      const ctx = Router.getCurrent();
      SimulatorPage.render(main, ctx.query);
    });

    Router.register('/templates', () => {
      setActiveNav('templates');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      TemplatesPage.render(main);
    });

    Router.register('/settings', () => {
      setActiveNav('settings');
      ProductPage.hidePanel();
      main.innerHTML = '';
      main.classList.remove('page-enter');
      void main.offsetWidth;
      main.classList.add('page-enter');
      SettingsPage.render(main);
    });
  }

  // ─── Navigation ─────────────────────────────────────────────────────────────
  function setActiveNav(id) {
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.route === id);
    });
  }

  function setupNavLinks() {
    // Wire up nav "New Product" shortcut in sidebar footer
    const newBtn = document.getElementById('nav-new-product-btn');
    if (newBtn) newBtn.addEventListener('click', () => Router.navigate('/products/new'));

    // Theme toggle in nav
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', toggleTheme);
      EventBus.on(EventBus.EVENTS.THEME_CHANGED, theme => {
        const sunIcon = document.getElementById('theme-icon-sun');
        const moonIcon = document.getElementById('theme-icon-moon');
        if (sunIcon) sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
        if (moonIcon) moonIcon.style.display = theme === 'dark' ? 'none' : 'block';
        themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      });
      // Set initial icon state
      const theme = document.body.getAttribute('data-theme') || 'light';
      const sunIcon = document.getElementById('theme-icon-sun');
      const moonIcon = document.getElementById('theme-icon-moon');
      if (sunIcon) sunIcon.style.display = theme === 'dark' ? 'block' : 'none';
      if (moonIcon) moonIcon.style.display = theme === 'dark' ? 'none' : 'block';
    }

    // Mobile navigation drawer
    const menuBtn    = document.getElementById('mobile-menu-btn');
    const navBackdrop = document.getElementById('nav-backdrop');
    const sidebar    = document.getElementById('nav-sidebar');

    const openMobileNav  = () => document.body.classList.add('nav-open');
    const closeMobileNav = () => document.body.classList.remove('nav-open');

    if (menuBtn)     menuBtn.addEventListener('click', openMobileNav);
    if (navBackdrop) navBackdrop.addEventListener('click', closeMobileNav);

    if (sidebar) {
      // Close drawer when any nav link is tapped on mobile/tablet
      sidebar.querySelectorAll('.nav-item').forEach(link => {
        link.addEventListener('click', () => {
          if (window.innerWidth <= 1024) closeMobileNav();
        });
      });
    }

    // ESC closes mobile nav (supplement to registerShortcuts)
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) closeMobileNav();
    });

    // Mobile summary panel handle (bottom-sheet toggle)
    const mobileHandle = document.getElementById('summary-mobile-handle');
    if (mobileHandle) {
      const toggleSummaryExpanded = () => {
        const shell = document.getElementById('app-shell');
        if (shell) shell.classList.toggle('summary-expanded');
      };
      mobileHandle.addEventListener('click', toggleSummaryExpanded);
      mobileHandle.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSummaryExpanded(); }
      });
    }

    // Summary panel buttons
    const openSimBtn = document.getElementById('summary-simulator-btn');
    if (openSimBtn) openSimBtn.addEventListener('click', () => {
      const lastId = Store.get('settings.lastActiveProductId');
      Router.navigate('/simulator', lastId ? { productId: lastId } : {});
    });

    const breakdownBtn = document.getElementById('summary-breakdown-btn');
    if (breakdownBtn) breakdownBtn.addEventListener('click', () => {
      const lastId = Store.get('settings.lastActiveProductId');
      if (lastId) Router.navigate('/products/' + lastId + '/breakdown');
    });
  }

  // ─── Shortcuts ───────────────────────────────────────────────────────────────
  function registerShortcuts() {
    Shortcuts.register({ key: 'k', meta: true, handler: () => CommandPalette.open(), description: 'Open command palette' });
    Shortcuts.register({ key: 's', meta: true, handler: () => Store.forceSave(), description: 'Save now' });
    Shortcuts.register({ key: 'n', handler: () => {
      // Only if not typing
      Router.navigate('/products/new');
    }, description: 'New product' });
    Shortcuts.register({ key: '/', handler: () => CommandPalette.open(), description: 'Search / command palette' });
    Shortcuts.register({ key: 'escape', handler: () => {
      CommandPalette.close();
      const exportPanel = document.getElementById('export-panel');
      if (exportPanel) exportPanel.remove();
    }, description: 'Close overlay' });
    Shortcuts.register({ key: ',', meta: true, handler: () => Router.navigate('/settings'), description: 'Settings' });
  }

  // ─── Global Listeners ───────────────────────────────────────────────────────
  function setupGlobalListeners() {
    // Export event from EventBus
    EventBus.on('export:open', () => {
      const lastId = Store.get('settings.lastActiveProductId');
      ExportModule.openExportPanel(lastId);
    });

    // Route changed → update page title
    EventBus.on(EventBus.EVENTS.ROUTE_CHANGED, ctx => {
      const titles = { '/': 'Home', '/products': 'Product Catalog', '/library': 'Material Library', '/insights': 'Insights', '/simulator': 'Pricing Simulator', '/templates': 'Templates', '/settings': 'Workspace Settings' };
      const base = titles[ctx.path] || 'AsterPrice';
      document.title = base + ' — AsterPrice';
    });

    // Cmd+K trigger (backup for command palette button in HTML)
    const cpTrigger = document.getElementById('command-palette-trigger');
    if (cpTrigger) cpTrigger.addEventListener('click', () => CommandPalette.open());

    // Handle offline/online events
    window.addEventListener('offline', () => Toast.show({ type: 'warning', title: 'You\'re offline', body: 'AsterPrice works offline — your data is safe locally.', duration: 4000 }));

    // Product updates from sidebar (if any nav badge)
    EventBus.on(EventBus.EVENTS.PRODUCT_CREATED, () => updateProductCount());
    EventBus.on(EventBus.EVENTS.PRODUCT_DELETED, () => updateProductCount());

    // Prevent accidental page leave when changes pending
    window.addEventListener('beforeunload', e => {
      // Only warn if there's a pending save timer — Store handles this
      if (Store.get('_pendingSave')) {
        Store.forceSave();
      }
    });
  }

  function updateProductCount() {
    const countEl = document.getElementById('nav-product-count');
    if (countEl) {
      const count = Store.getProducts().length;
      countEl.textContent = count > 0 ? count : '';
      countEl.style.display = count > 0 ? '' : 'none';
    }
  }

  return { init, toggleTheme };
})();

// ─── Bootstrap ───────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => App.init());
