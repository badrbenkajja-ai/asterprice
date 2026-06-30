/* AsterPrice Calculator — pure pricing engine, no side effects */
const Calculator = (() => {

  function computeMaterialCost(product) {
    if (!product.materials || !product.materials.length) return 0;
    const globalWaste = 1 + (product._wasteFactor || 0);
    return product.materials.reduce((sum, mat) => {
      let unitCost = mat.unitCost || 0;
      if (mat.totalPurchaseQty && mat.totalPurchaseCost && mat.totalPurchaseQty > 0) {
        unitCost = mat.totalPurchaseCost / mat.totalPurchaseQty;
      }
      const waste = mat.wasteFactor ? (1 + mat.wasteFactor) : globalWaste;
      const qty = mat.quantityUsed || 0;
      return sum + (unitCost * qty * waste);
    }, 0);
  }

  function computeLaborCost(product) {
    const l = product.labor;
    if (!l) return 0;
    const totalHours = (l.hours || 0) + ((l.minutes || 0) / 60);
    return totalHours * (l.hourlyRate || 0);
  }

  function computePackagingCost(product) {
    if (!product.packaging || !product.packaging.length) return 0;
    return product.packaging.reduce((sum, item) => {
      const cost = (item.quantity || 1) * (item.unitCost || 0);
      return sum + cost;
    }, 0);
  }

  function computeOverheadAllocation(product, directCostSoFar = 0) {
    const o = product.overhead;
    if (!o) return 0;
    let total = 0;
    if (o.mode === 'simple') {
      total = o.monthlyTotal || 0;
    } else {
      total = (o.items || []).reduce((s, item) => s + (item.monthlyCost || 0), 0);
    }
    if (o.allocationMethod === 'percentage') {
      return directCostSoFar * ((o.allocationPercentage || 0) / 100);
    }
    const perProduct = o.productsPerMonth > 0 ? total / o.productsPerMonth : 0;
    return perProduct;
  }

  function computeDirectCost(product) {
    const materials = computeMaterialCost(product);
    const labor = computeLaborCost(product);
    const packaging = computePackagingCost(product);
    const subtotal = materials + labor + packaging;
    const overhead = computeOverheadAllocation(product, subtotal);
    return materials + labor + packaging + overhead;
  }

  function computeFees(sellingPrice, product) {
    const fees = product.fees;
    if (!fees) return { etsy: 0, total: 0 };
    const result = { total: 0 };

    if (fees.platforms && fees.platforms.etsy && fees.platforms.etsy.enabled) {
      const e = fees.platforms.etsy;
      const listing = e.listingFee || 0;
      const transaction = sellingPrice * (e.transactionFee || 0);
      const payment = sellingPrice * (e.paymentFee || 0) + (e.paymentFixed || 0);
      const offsite = e.offsiteAds ? sellingPrice * e.offsiteAds : 0;
      const etsyTotal = listing + transaction + payment + offsite;
      result.etsy = etsyTotal;
      result.total += etsyTotal;
    }

    if (fees.platforms && fees.platforms.craftFair && fees.platforms.craftFair.enabled) {
      const cf = fees.platforms.craftFair;
      const perProduct = cf.productsPerEvent > 0 ? (cf.boothFee || 0) / cf.productsPerEvent : 0;
      result.craftFair = perProduct;
      result.total += perProduct;
    }

    if (fees.platforms && fees.platforms.custom) {
      fees.platforms.custom.forEach(p => {
        if (!p.enabled) return;
        const customFee = sellingPrice * ((p.percentage || 0) / 100) + (p.fixed || 0);
        result[p.id || p.name] = customFee;
        result.total += customFee;
      });
    }

    return result;
  }

  function computeRecommendedPrice(product, directCost) {
    const g = product.goals;
    if (!g) return directCost;
    switch (g.method) {
      case 'margin': {
        const m = Math.max(0, Math.min(99, g.targetMarginPct || 50)) / 100;
        // Solve for price where NET margin (after fees) equals the target.
        // Derivation: margin = (price - cost - fees) / price
        //   fees = feeRate × price + feeFixed
        //   → price × (1 − m − feeRate) = cost + feeFixed
        //   → price = (cost + feeFixed) / (1 − m − feeRate)
        let feeRate = 0;
        let feeFixed = 0;
        const fees = product.fees;
        if (fees && fees.platforms) {
          const etsy = fees.platforms.etsy;
          if (etsy && etsy.enabled) {
            feeRate += (etsy.transactionFee || 0) + (etsy.paymentFee || 0) + (etsy.offsiteAds || 0);
            feeFixed += (etsy.listingFee || 0) + (etsy.paymentFixed || 0);
          }
          const cf = fees.platforms.craftFair;
          if (cf && cf.enabled && cf.productsPerEvent > 0) {
            feeFixed += (cf.boothFee || 0) / cf.productsPerEvent;
          }
          if (Array.isArray(fees.platforms.custom)) {
            fees.platforms.custom.forEach(platform => {
              if (!platform.enabled) return;
              feeRate += (platform.percentage || 0) / 100;
              feeFixed += (platform.fixed || 0);
            });
          }
        }
        const denominator = 1 - m - feeRate;
        if (denominator <= 0) return (directCost + feeFixed) * 3;
        return (directCost + feeFixed) / denominator;
      }
      case 'profit':
        return directCost + (g.targetProfitAmt || 0);
      case 'markup':
        return directCost * (1 + (g.targetMarkupPct || 100) / 100);
      default:
        return directCost * 2;
    }
  }

  function computeEtsyListingPrice(targetNetPrice, product) {
    // Solve for P where P - fees(P) = targetNetPrice
    // Iterative approach (Newton's method approximation)
    if (!product.fees || !product.fees.platforms || !product.fees.platforms.etsy || !product.fees.platforms.etsy.enabled) {
      return targetNetPrice;
    }
    const e = product.fees.platforms.etsy;
    const feeRate = (e.transactionFee || 0) + (e.paymentFee || 0) + (e.offsiteAds || 0);
    const feeFixed = (e.listingFee || 0) + (e.paymentFixed || 0);
    // P * (1 - feeRate) - feeFixed = targetNetPrice
    const denominator = 1 - feeRate;
    if (denominator <= 0) return targetNetPrice;
    return (targetNetPrice + feeFixed) / denominator;
  }

  function computeWholesalePrice(product, retailPrice) {
    const g = product.goals;
    if (!g || !g.wholesaleEnabled) return null;
    return retailPrice * (g.wholesaleMultiplier || 0.5);
  }

  function computeEffectiveHourlyRate(netProfit, product) {
    const l = product.labor;
    if (!l) return null;
    const totalHours = (l.hours || 0) + ((l.minutes || 0) / 60);
    if (totalHours <= 0) return null;
    return netProfit / totalHours;
  }

  function computeAll(product) {
    const materials = computeMaterialCost(product);
    const labor = computeLaborCost(product);
    const packaging = computePackagingCost(product);
    const directSubtotal = materials + labor + packaging;
    const overhead = computeOverheadAllocation(product, directSubtotal);
    const directCost = directSubtotal + overhead;

    let recommendedPrice = computeRecommendedPrice(product, directCost);

    // If user has manually set a price, use it for fee/profit calc
    const userPrice = product.pricing && product.pricing._manualPrice
      ? product.pricing._manualPrice
      : recommendedPrice;

    const fees = computeFees(userPrice, product);
    const netProfit = userPrice - directCost - fees.total;
    const margin = userPrice > 0 ? (netProfit / userPrice) * 100 : 0;
    const etsyListingPrice = computeEtsyListingPrice(userPrice, product);
    const wholesalePrice = computeWholesalePrice(product, userPrice);
    const effectiveHourlyRate = computeEffectiveHourlyRate(netProfit, product);

    const costBreakdown = { materials, labor, packaging, overhead, fees: fees.total };

    return {
      materials,
      labor,
      packaging,
      overhead,
      directCost,
      totalCost: directCost,
      recommendedPrice,
      sellingPrice: userPrice,
      etsyListingPrice: Math.max(0, etsyListingPrice),
      wholesalePrice,
      margin: Math.round(margin * 10) / 10,
      netProfit,
      effectiveHourlyRate,
      feesByPlatform: fees,
      totalFees: fees.total,
      breakEvenPrice: directCost,
      costBreakdown,
      _manualPrice: product.pricing && product.pricing._manualPrice
    };
  }

  function computeForPrice(price, product) {
    const directCost = computeDirectCost(product);
    const fees = computeFees(price, product);
    const netProfit = price - directCost - fees.total;
    const margin = price > 0 ? (netProfit / price) * 100 : 0;
    const l = product.labor;
    const totalHours = l ? (l.hours || 0) + ((l.minutes || 0) / 60) : 0;
    const effectiveHourlyRate = totalHours > 0 ? netProfit / totalHours : null;
    const wholesalePrice = computeWholesalePrice(product, price);
    return { price, directCost, netProfit, margin, fees, effectiveHourlyRate, wholesalePrice };
  }

  return {
    computeMaterialCost,
    computeLaborCost,
    computePackagingCost,
    computeOverheadAllocation,
    computeDirectCost,
    computeFees,
    computeRecommendedPrice,
    computeEtsyListingPrice,
    computeWholesalePrice,
    computeEffectiveHourlyRate,
    computeAll,
    computeForPrice
  };
})();
