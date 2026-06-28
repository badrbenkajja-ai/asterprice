/* AsterPrice Charts — canvas-based, no external library */
const Charts = (() => {

  const SEG_COLORS = {
    materials: '#9E98F2',  // indigo-300
    labor:     '#FF6B6B',  // coral-500
    packaging: '#FFD93D',  // amber-500
    overhead:  '#8FE0DF',  // teal-300
    fees:      '#94A3B8',  // slate
    profit:    '#4ECDC4',  // teal-500
  };

  // Draw stacked horizontal bar chart
  function drawStackedBar(canvas, segments, opts = {}) {
    if (!canvas) return;
    const { height = 48, gap = 2 } = opts;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.offsetWidth || canvas.width / dpr;
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const total = segments.reduce((s, seg) => s + (seg.value || 0), 0);
    if (total <= 0) return;

    const radius = height / 2;
    let x = 0;
    const filtered = segments.filter(s => s.value > 0);

    filtered.forEach((seg, i) => {
      const segW = Math.max(4, (seg.value / total) * (w - gap * (filtered.length - 1)));
      ctx.fillStyle = seg.color || SEG_COLORS[seg.id] || '#ccc';
      ctx.beginPath();

      if (i === 0 && i === filtered.length - 1) {
        roundRect(ctx, x, 0, segW, height, radius);
      } else if (i === 0) {
        roundRect(ctx, x, 0, segW, height, [radius, 0, 0, radius]);
      } else if (i === filtered.length - 1) {
        roundRect(ctx, x, 0, segW, height, [0, radius, radius, 0]);
      } else {
        ctx.rect(x, 0, segW, height);
      }
      ctx.fill();
      seg._x = x;
      seg._w = segW;
      x += segW + gap;
    });

    // Store segments for hit-testing
    canvas._segments = filtered;
    return canvas;
  }

  function roundRect(ctx, x, y, w, h, radii) {
    if (typeof radii === 'number') radii = [radii, radii, radii, radii];
    const [tl, tr, br, bl] = radii;
    ctx.moveTo(x + tl, y);
    ctx.lineTo(x + w - tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
    ctx.lineTo(x + w, y + h - br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
    ctx.lineTo(x + bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
    ctx.lineTo(x, y + tl);
    ctx.quadraticCurveTo(x, y, x + tl, y);
    ctx.closePath();
  }

  function attachBarTooltip(canvas, segments, tooltipEl, sym = '$') {
    canvas.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const segs = canvas._segments || segments;
      let found = null;
      for (const seg of segs) {
        if (mouseX >= seg._x && mouseX <= seg._x + seg._w) { found = seg; break; }
      }
      if (found && tooltipEl) {
        const total = segs.reduce((s, sg) => s + sg.value, 0);
        const pct = total > 0 ? ((found.value / total) * 100).toFixed(1) : 0;
        tooltipEl.innerHTML = `<strong>${found.label}</strong><br>${sym}${found.value.toFixed(2)} (${pct}%)`;
        tooltipEl.style.display = 'block';
        tooltipEl.style.left = (rect.left + found._x + found._w / 2) + 'px';
        tooltipEl.style.top = (rect.top - 48) + 'px';
      } else if (tooltipEl) {
        tooltipEl.style.display = 'none';
      }
    });
    canvas.addEventListener('mouseleave', () => {
      if (tooltipEl) tooltipEl.style.display = 'none';
    });
  }

  // Draw simple line chart
  function drawLineChart(canvas, dataPoints, opts = {}) {
    if (!canvas || !dataPoints || dataPoints.length < 2) return;
    const { height = 160, lineColor = '#6C63FF', areaColor = 'rgba(108,99,255,0.08)' } = opts;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.offsetWidth || 400;
    canvas.width = w * dpr;
    canvas.height = height * dpr;
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const padL = 48, padR = 16, padT = 16, padB = 32;
    const chartW = w - padL - padR;
    const chartH = height - padT - padB;

    const values = dataPoints.map(d => d.value);
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const range = maxV - minV || 1;

    function xPos(i) { return padL + (i / (dataPoints.length - 1)) * chartW; }
    function yPos(v) { return padT + chartH - ((v - minV) / range) * chartH; }

    // Grid lines
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    const textColor = isDark ? '#555B6E' : '#94A3B8';
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      const label = '$' + (maxV - (range * i / 4)).toFixed(0);
      ctx.fillStyle = textColor;
      ctx.font = '10px var(--font-mono, monospace)';
      ctx.textAlign = 'right';
      ctx.fillText(label, padL - 6, y + 4);
    }

    // Area fill
    ctx.beginPath();
    ctx.moveTo(xPos(0), yPos(values[0]));
    dataPoints.forEach((d, i) => i > 0 && ctx.lineTo(xPos(i), yPos(d.value)));
    ctx.lineTo(xPos(dataPoints.length - 1), padT + chartH);
    ctx.lineTo(xPos(0), padT + chartH);
    ctx.closePath();
    ctx.fillStyle = areaColor;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.moveTo(xPos(0), yPos(values[0]));
    dataPoints.forEach((d, i) => i > 0 && ctx.lineTo(xPos(i), yPos(d.value)));
    ctx.stroke();

    // Points + x-axis labels
    dataPoints.forEach((d, i) => {
      ctx.beginPath();
      ctx.arc(xPos(i), yPos(d.value), 4, 0, Math.PI * 2);
      ctx.fillStyle = lineColor;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      if (d.label) {
        ctx.fillStyle = textColor;
        ctx.font = '10px var(--font-text, sans-serif)';
        ctx.textAlign = 'center';
        ctx.fillText(d.label, xPos(i), padT + chartH + 18);
      }
    });
  }

  return { drawStackedBar, attachBarTooltip, drawLineChart, SEG_COLORS };
})();
