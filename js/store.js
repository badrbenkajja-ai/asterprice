/* AsterPrice Store — localStorage persistence layer */
const Store = (() => {
  const STORAGE_KEY = 'asterlabs_suite';
  const VERSION = '2.1';
  let state = null;
  let _saveTimer = null;

  // ─── Factory Functions ──────────────────────────────────────────────────────

  function genId(prefix = 'id') {
    return prefix + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
  }

  function createBusiness(overrides = {}) {
    return {
      name: '', craft: 'candles', currency: 'USD', currencySymbol: '$',
      targetHourlyRate: 18, logo: null, ...overrides
    };
  }

  function createSettings(overrides = {}) {
    return {
      theme: 'light', autosaveInterval: 800, materialAlertDays: 30,
      onboardingComplete: false, lastActiveProductId: null,
      defaultEtsyFees: {
        listingFee: 0.20, transactionFee: 0.065,
        paymentFee: 0.03, paymentFixed: 0.25, offsiteAds: null
      },
      ...overrides
    };
  }

  function createProduct(overrides = {}) {
    const id = genId('prod');
    const now = new Date().toISOString();
    return {
      id,
      name: 'New Product',
      category: '',
      description: '',
      sku: generateSKU(overrides.craft || 'gen'),
      tags: [],
      season: 'all',
      imageEmoji: null,
      craft: 'candles',
      createdAt: now,
      updatedAt: now,
      lockedPrice: null,
      materials: [],
      labor: { hours: 0, minutes: 0, hourlyRate: 18 },
      packaging: [],
      overhead: {
        mode: 'simple', monthlyTotal: 0, productsPerMonth: 20,
        items: [], allocationMethod: 'per-product', allocationPercentage: 10
      },
      fees: {
        platforms: {
          etsy: { enabled: true, listingFee: 0.20, transactionFee: 0.065, paymentFee: 0.03, paymentFixed: 0.25, offsiteAds: null },
          craftFair: { enabled: false, boothFee: 0, productsPerEvent: 10 },
          custom: []
        },
        taxRate: 0,
        taxInclusive: false
      },
      goals: {
        method: 'margin', targetMarginPct: 50,
        targetProfitAmt: 0, targetMarkupPct: 100,
        wholesaleEnabled: false, wholesaleMultiplier: 0.5
      },
      pricing: {
        totalCost: 0, breakEvenPrice: 0, recommendedPrice: 0,
        etsyListingPrice: 0, wholesalePrice: 0,
        margin: 0, netProfit: 0, effectiveHourlyRate: 0,
        feesByPlatform: {}
      },
      ...overrides,
      id
    };
  }

  function createMaterial(overrides = {}) {
    return {
      id: genId('mat'),
      name: '', category: 'Raw Material', unit: 'g',
      currentUnitCost: 0, supplier: '', supplierUrl: '',
      notes: '', isFavorite: false,
      lastUpdatedAt: new Date().toISOString(),
      priceHistory: [],
      usedInProductIds: [],
      ...overrides
    };
  }

  function generateSKU(craft) {
    const prefixes = { candles:'CND', soap:'SOP', jewelry:'JWL', crochet:'CRC', bakery:'BKY', resin:'RSN', pottery:'POT', embroidery:'EMB', other:'PRD' };
    const prefix = prefixes[craft] || 'PRD';
    return prefix + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }

  // ─── Default State ──────────────────────────────────────────────────────────

  function defaultState() {
    return {
      _version: VERSION,
      _suite: 'asterlabs',
      business: createBusiness(),
      settings: createSettings(),
      products: [],
      materialLibrary: [],
      priceHistory: {},
      ui: { dismissedInsights: [] }
    };
  }

  // ─── Migrations ─────────────────────────────────────────────────────────────

  function migrate(loaded) {
    if (!loaded._version) loaded._version = '1.0';
    // Future migrations go here
    loaded._version = VERSION;
    return loaded;
  }

  // ─── Core API ───────────────────────────────────────────────────────────────

  function initialize() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = migrate({ ...defaultState(), ...parsed });
        // Ensure nested objects have all required keys
        state.business = { ...createBusiness(), ...state.business };
        state.settings = { ...createSettings(), ...state.settings };
        if (!state.ui) state.ui = { dismissedInsights: [] };
        if (!state.priceHistory) state.priceHistory = {};
      } else {
        state = defaultState();
      }
    } catch (e) {
      console.warn('AsterPrice: Failed to load saved data, starting fresh.', e);
      state = defaultState();
    }
  }

  function get(path) {
    if (!path) return state;
    return path.split('.').reduce((obj, key) => {
      return obj != null ? obj[key] : undefined;
    }, state);
  }

  function set(path, value) {
    const keys = path.split('.');
    let obj = state;
    for (let i = 0; i < keys.length - 1; i++) {
      if (obj[keys[i]] == null) obj[keys[i]] = {};
      obj = obj[keys[i]];
    }
    obj[keys[keys.length - 1]] = value;
    _onChange();
  }

  // ─── Products ───────────────────────────────────────────────────────────────

  function getProduct(id) {
    return state.products.find(p => p.id === id) || null;
  }

  function getProducts() {
    return state.products;
  }

  function saveProduct(product) {
    product.updatedAt = new Date().toISOString();
    const idx = state.products.findIndex(p => p.id === product.id);
    if (idx >= 0) {
      state.products[idx] = product;
    } else {
      state.products.unshift(product);
      EventBus.emit(EventBus.EVENTS.PRODUCT_CREATED, product);
    }
    EventBus.emit(EventBus.EVENTS.PRODUCT_UPDATED, product);
    _onChange();
  }

  function deleteProduct(id) {
    state.products = state.products.filter(p => p.id !== id);
    if (state.priceHistory) delete state.priceHistory[id];
    EventBus.emit(EventBus.EVENTS.PRODUCT_DELETED, { id });
    _onChange();
  }

  function duplicateProduct(id) {
    const original = getProduct(id);
    if (!original) return null;
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = genId('prod');
    copy.name = original.name + ' (Copy)';
    copy.sku = generateSKU(original.craft);
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    copy.lockedPrice = null;
    state.products.splice(state.products.indexOf(original) + 1, 0, copy);
    EventBus.emit(EventBus.EVENTS.PRODUCT_CREATED, copy);
    _onChange();
    return copy;
  }

  // ─── Material Library ───────────────────────────────────────────────────────

  function getMaterial(id) {
    return state.materialLibrary.find(m => m.id === id) || null;
  }

  function getMaterials() {
    return state.materialLibrary;
  }

  function saveMaterial(material) {
    const existing = state.materialLibrary.find(m => m.id === material.id);
    if (existing && existing.currentUnitCost !== material.currentUnitCost && existing.currentUnitCost > 0) {
      material.priceHistory = material.priceHistory || [];
      material.priceHistory.unshift({
        date: new Date().toISOString(),
        unitCost: existing.currentUnitCost
      });
      if (material.priceHistory.length > 20) material.priceHistory.pop();
    }
    material.lastUpdatedAt = new Date().toISOString();

    const idx = state.materialLibrary.findIndex(m => m.id === material.id);
    if (idx >= 0) {
      state.materialLibrary[idx] = material;
    } else {
      state.materialLibrary.push(material);
    }

    // Update usedInProductIds
    syncMaterialUsage(material.id);
    EventBus.emit(EventBus.EVENTS.MATERIAL_UPDATED, material);
    _onChange();
  }

  function deleteMaterial(id) {
    state.materialLibrary = state.materialLibrary.filter(m => m.id !== id);
    _onChange();
  }

  function syncMaterialUsage(matId) {
    const mat = getMaterial(matId);
    if (!mat) return;
    const usedIn = [];
    state.products.forEach(p => {
      if (p.materials && p.materials.some(m => m.libraryId === matId)) {
        usedIn.push(p.id);
      }
    });
    mat.usedInProductIds = usedIn;
  }

  // ─── Price History ──────────────────────────────────────────────────────────

  function getPriceHistory(productId) {
    return state.priceHistory[productId] || [];
  }

  function addPriceSnapshot(productId, snapshot) {
    if (!state.priceHistory[productId]) state.priceHistory[productId] = [];
    state.priceHistory[productId].unshift({
      date: new Date().toISOString(),
      ...snapshot
    });
    _onChange();
  }

  // ─── Persistence ────────────────────────────────────────────────────────────

  function _onChange() {
    EventBus.emit(EventBus.EVENTS.STORE_CHANGED, state);
    clearTimeout(_saveTimer);
    const interval = (state && state.settings) ? state.settings.autosaveInterval : 800;
    _saveTimer = setTimeout(_save, interval);
    EventBus.emit(EventBus.EVENTS.SUMMARY_UPDATE);
  }

  function _save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      EventBus.emit(EventBus.EVENTS.STORE_SAVED);
    } catch (e) {
      console.warn('AsterPrice: Could not save to localStorage.', e);
      Toast && Toast.show({ type: 'error', title: 'Could not save', body: 'Storage may be full. Try exporting your data.' });
    }
  }

  function forceSave() {
    clearTimeout(_saveTimer);
    _save();
  }

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed._suite !== 'asterlabs') return false;
      state = migrate({ ...defaultState(), ...parsed });
      _save();
      return true;
    } catch (e) {
      return false;
    }
  }

  function reset() {
    state = defaultState();
    localStorage.removeItem(STORAGE_KEY);
    EventBus.emit(EventBus.EVENTS.STORE_CHANGED, state);
  }

  return {
    initialize, get, set,
    getProduct, getProducts, saveProduct, deleteProduct, duplicateProduct,
    getMaterial, getMaterials, saveMaterial, deleteMaterial, syncMaterialUsage,
    getPriceHistory, addPriceSnapshot,
    forceSave, exportJSON, importJSON, reset,
    createProduct, createMaterial, genId
  };
})();
