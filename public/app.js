// ─── State ───
let currentSymbol = 'RELIANCE';
let currentInterval = '5m';
let currentRange = '1d';
let mainChart, volumeChart, rsiChart;
let candleSeries, ema9Series, ema21Series, sma20Series, bbUpperSeries, bbLowerSeries, vwapSeries;
let volumeSeries, rsiSeries, rsiUpperLine, rsiLowerLine;
let refreshTimer = null;

// ─── Initialize ───
document.addEventListener('DOMContentLoaded', () => {
  checkMarketStatus();
  loadIndices();
  loadWatchlist();
  initCharts();
  loadStockData(currentSymbol);
  startAutoRefresh();

  document.querySelectorAll('.interval-btns button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.interval-btns button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentInterval = btn.dataset.interval;
      if (btn.dataset.range) currentRange = btn.dataset.range;
      else currentRange = '1d';
      loadStockData(currentSymbol);
    });
  });
});

function startAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    loadStockData(currentSymbol);
    loadIndices();
  }, 30000);
}

// ─── Market Status ───
function checkMarketStatus() {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const h = ist.getHours();
  const m = ist.getMinutes();
  const day = ist.getDay();
  const totalMin = h * 60 + m;
  const isOpen = day >= 1 && day <= 5 && totalMin >= 555 && totalMin <= 930; // 9:15 AM - 3:30 PM
  const el = document.getElementById('marketStatus');
  if (isOpen) {
    el.textContent = 'Market Open';
    el.className = 'market-status market-open';
  } else {
    el.textContent = 'Market Closed';
    el.className = 'market-status market-closed';
  }
}

// ─── Indices ───
async function loadIndices() {
  try {
    const res = await fetch('/api/indices');
    const data = await res.json();
    const bar = document.getElementById('indicesBar');
    bar.innerHTML = data.map(idx => {
      const color = idx.change >= 0 ? 'var(--green)' : 'var(--red)';
      const sign = idx.change >= 0 ? '+' : '';
      return `<div class="index-item">
        <span class="name">${idx.name}</span>
        <span class="price" style="color:${color}">${fmt(idx.price)}</span>
        <span class="change" style="color:${color}">${sign}${fmt(idx.change)} (${sign}${idx.changePercent?.toFixed(2)}%)</span>
      </div>`;
    }).join('');
  } catch {
    document.getElementById('indicesBar').innerHTML = '<div class="index-item"><span class="name">Failed to load indices</span></div>';
  }
}

// ─── Watchlist ───
async function loadWatchlist() {
  try {
    const res = await fetch('/api/stocks');
    const stocks = await res.json();
    const container = document.getElementById('watchlist');
    container.innerHTML = stocks.map(s =>
      `<div class="stock-item ${s === currentSymbol ? 'active' : ''}" data-symbol="${s}" onclick="selectStock('${s}')">
        <div class="symbol">${s}</div>
        <div class="price-row">
          <span class="stock-price" id="wp-${s}">--</span>
          <span class="stock-change" id="wc-${s}">--</span>
        </div>
      </div>`
    ).join('');
    // Load prices in background
    loadWatchlistPrices(stocks);
  } catch {
    document.getElementById('watchlist').innerHTML = '<div style="padding:16px;color:var(--text-secondary)">Failed to load</div>';
  }
}

async function loadWatchlistPrices(stocks) {
  for (const symbol of stocks) {
    try {
      const res = await fetch(`/api/stock/${symbol}?interval=5m&range=1d`);
      const data = await res.json();
      if (data.quotes && data.quotes.length > 0) {
        const last = data.quotes[data.quotes.length - 1];
        const prev = data.previousClose || data.quotes[0].open;
        const change = last.close - prev;
        const changePct = (change / prev) * 100;
        const priceEl = document.getElementById(`wp-${symbol}`);
        const changeEl = document.getElementById(`wc-${symbol}`);
        if (priceEl) priceEl.textContent = fmt(last.close);
        if (changeEl) {
          const sign = change >= 0 ? '+' : '';
          changeEl.textContent = `${sign}${changePct.toFixed(2)}%`;
          changeEl.style.background = change >= 0 ? 'rgba(38,166,154,0.15)' : 'rgba(239,83,80,0.15)';
          changeEl.style.color = change >= 0 ? 'var(--green)' : 'var(--red)';
        }
      }
    } catch { /* skip */ }
  }
}

function selectStock(symbol) {
  currentSymbol = symbol;
  document.querySelectorAll('.stock-item').forEach(el => {
    el.classList.toggle('active', el.dataset.symbol === symbol);
  });
  loadStockData(symbol);
}

// ─── Charts ───
function initCharts() {
  const chartOptions = {
    layout: { background: { color: '#0f1117' }, textColor: '#8b8fa3' },
    grid: { vertLines: { color: '#1a1d29' }, horzLines: { color: '#1a1d29' } },
    crosshair: { mode: 0 },
    timeScale: { timeVisible: true, secondsVisible: false, borderColor: '#2a2e3f' },
    rightPriceScale: { borderColor: '#2a2e3f' },
  };

  // Main chart
  mainChart = LightweightCharts.createChart(document.getElementById('main-chart'), {
    ...chartOptions,
    rightPriceScale: { ...chartOptions.rightPriceScale, scaleMargins: { top: 0.05, bottom: 0.05 } },
  });

  candleSeries = mainChart.addCandlestickSeries({
    upColor: '#26a69a', downColor: '#ef5350',
    borderUpColor: '#26a69a', borderDownColor: '#ef5350',
    wickUpColor: '#26a69a', wickDownColor: '#ef5350',
  });

  ema9Series = mainChart.addLineSeries({ color: '#ffb74d', lineWidth: 1, title: 'EMA9' });
  ema21Series = mainChart.addLineSeries({ color: '#42a5f5', lineWidth: 1, title: 'EMA21' });
  sma20Series = mainChart.addLineSeries({ color: '#ab47bc', lineWidth: 1, title: 'SMA20', lineStyle: 2 });
  bbUpperSeries = mainChart.addLineSeries({ color: 'rgba(171,71,188,0.4)', lineWidth: 1, lineStyle: 2 });
  bbLowerSeries = mainChart.addLineSeries({ color: 'rgba(171,71,188,0.4)', lineWidth: 1, lineStyle: 2 });
  vwapSeries = mainChart.addLineSeries({ color: '#ffd54f', lineWidth: 2, title: 'VWAP', lineStyle: 0 });

  // Volume chart
  volumeChart = LightweightCharts.createChart(document.getElementById('volume-chart'), {
    ...chartOptions,
    rightPriceScale: { ...chartOptions.rightPriceScale, scaleMargins: { top: 0.1, bottom: 0 } },
  });
  volumeSeries = volumeChart.addHistogramSeries({
    priceFormat: { type: 'volume' },
    priceScaleId: 'right',
  });

  // RSI chart
  rsiChart = LightweightCharts.createChart(document.getElementById('rsi-chart'), {
    ...chartOptions,
    rightPriceScale: { ...chartOptions.rightPriceScale, scaleMargins: { top: 0.1, bottom: 0.1 } },
  });
  rsiSeries = rsiChart.addLineSeries({ color: '#5b6cf7', lineWidth: 2, title: 'RSI 14' });
  rsiUpperLine = rsiChart.addLineSeries({ color: 'rgba(239,83,80,0.4)', lineWidth: 1, lineStyle: 2 });
  rsiLowerLine = rsiChart.addLineSeries({ color: 'rgba(38,166,154,0.4)', lineWidth: 1, lineStyle: 2 });

  // Sync crosshair
  syncCharts([mainChart, volumeChart, rsiChart]);

  // Resize
  const resizeObserver = new ResizeObserver(() => {
    const mainEl = document.getElementById('main-chart');
    const volEl = document.getElementById('volume-chart');
    const rsiEl = document.getElementById('rsi-chart');
    mainChart.applyOptions({ width: mainEl.clientWidth, height: mainEl.clientHeight });
    volumeChart.applyOptions({ width: volEl.clientWidth, height: volEl.clientHeight });
    rsiChart.applyOptions({ width: rsiEl.clientWidth, height: rsiEl.clientHeight });
  });
  resizeObserver.observe(document.querySelector('.charts-container'));
}

function syncCharts(charts) {
  charts.forEach((chart, idx) => {
    chart.timeScale().subscribeVisibleLogicalRangeChange(range => {
      if (range) {
        charts.forEach((c, i) => {
          if (i !== idx) c.timeScale().setVisibleLogicalRange(range);
        });
      }
    });
  });
}

// ─── Load Data & Calculate Indicators ───
async function loadStockData(symbol) {
  document.getElementById('chartTitle').textContent = symbol;
  try {
    const res = await fetch(`/api/stock/${symbol}?interval=${currentInterval}&range=${currentRange}`);
    const data = await res.json();

    if (!data.quotes || data.quotes.length === 0) return;

    const quotes = data.quotes;
    const closes = quotes.map(q => q.close);
    const highs = quotes.map(q => q.high);
    const lows = quotes.map(q => q.low);
    const volumes = quotes.map(q => q.volume);

    // Candle data
    const candleData = quotes.map(q => ({
      time: Math.floor(new Date(q.date).getTime() / 1000),
      open: q.open, high: q.high, low: q.low, close: q.close,
    }));
    candleSeries.setData(candleData);

    // Volume
    const volData = quotes.map(q => ({
      time: Math.floor(new Date(q.date).getTime() / 1000),
      value: q.volume,
      color: q.close >= q.open ? 'rgba(38,166,154,0.5)' : 'rgba(239,83,80,0.5)',
    }));
    volumeSeries.setData(volData);

    // EMA 9
    const ema9 = calcEMA(closes, 9);
    ema9Series.setData(mapToTimeSeries(quotes, ema9, 9));

    // EMA 21
    const ema21 = calcEMA(closes, 21);
    ema21Series.setData(mapToTimeSeries(quotes, ema21, 21));

    // SMA 20
    const sma20 = calcSMA(closes, 20);
    sma20Series.setData(mapToTimeSeries(quotes, sma20, 20));

    // Bollinger Bands
    const bb = calcBollingerBands(closes, 20, 2);
    bbUpperSeries.setData(mapToTimeSeries(quotes, bb.upper, 20));
    bbLowerSeries.setData(mapToTimeSeries(quotes, bb.lower, 20));

    // VWAP
    const vwap = calcVWAP(quotes);
    vwapSeries.setData(vwap.map((v, i) => ({
      time: Math.floor(new Date(quotes[i].date).getTime() / 1000),
      value: v,
    })).filter(d => d.value != null));

    // RSI
    const rsi = calcRSI(closes, 14);
    const rsiData = mapToTimeSeries(quotes, rsi, 14);
    rsiSeries.setData(rsiData);
    // RSI levels
    const rsiTimes = rsiData.map(d => d.time);
    rsiUpperLine.setData(rsiTimes.map(t => ({ time: t, value: 70 })));
    rsiLowerLine.setData(rsiTimes.map(t => ({ time: t, value: 30 })));

    // MACD
    const macd = calcMACD(closes);

    // Update LTP
    const last = quotes[quotes.length - 1];
    const prev = data.previousClose || quotes[0].open;
    const change = last.close - prev;
    const changePct = (change / prev) * 100;
    const sign = change >= 0 ? '+' : '';

    document.getElementById('chartLTP').textContent = fmt(last.close);
    document.getElementById('chartLTP').style.color = change >= 0 ? 'var(--green)' : 'var(--red)';
    const changeEl = document.getElementById('chartChange');
    changeEl.textContent = `${sign}${fmt(change)} (${sign}${changePct.toFixed(2)}%)`;
    changeEl.style.color = change >= 0 ? 'var(--green)' : 'var(--red)';

    // Update indicator panel
    updateIndicatorPanel(quotes, closes, highs, lows, volumes, ema9, ema21, sma20, bb, vwap, rsi, macd, prev);

    // Fit content
    mainChart.timeScale().fitContent();
    volumeChart.timeScale().fitContent();
    rsiChart.timeScale().fitContent();

  } catch (err) {
    console.error('Error loading stock data:', err);
  }
}

// ─── Technical Indicators ───

function calcSMA(data, period) {
  const result = [];
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += data[j];
    result.push(sum / period);
  }
  return result;
}

function calcEMA(data, period) {
  const result = [];
  const k = 2 / (period + 1);
  let ema = data[0];
  for (let i = 0; i < data.length; i++) {
    if (i === 0) { result.push(ema); continue; }
    ema = data[i] * k + ema * (1 - k);
    result.push(i >= period - 1 ? ema : null);
  }
  return result;
}

function calcRSI(data, period) {
  const result = [null];
  let gains = 0, losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = data[i] - data[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
    result.push(null);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;
  const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  result[period] = 100 - 100 / (1 + rs);

  for (let i = period + 1; i < data.length; i++) {
    const diff = data[i] - data[i - 1];
    avgGain = (avgGain * (period - 1) + Math.max(diff, 0)) / period;
    avgLoss = (avgLoss * (period - 1) + Math.max(-diff, 0)) / period;
    const rs2 = avgLoss === 0 ? 100 : avgGain / avgLoss;
    result.push(100 - 100 / (1 + rs2));
  }
  return result;
}

function calcMACD(data) {
  const ema12 = calcEMAFull(data, 12);
  const ema26 = calcEMAFull(data, 26);
  const macdLine = ema12.map((v, i) => (v != null && ema26[i] != null) ? v - ema26[i] : null);
  const signalLine = calcEMAFull(macdLine.filter(v => v != null), 9);
  // Pad signal line
  const offset = macdLine.findIndex(v => v != null);
  const paddedSignal = new Array(offset).fill(null);
  let si = 0;
  for (let i = offset; i < macdLine.length; i++) {
    paddedSignal.push(si < signalLine.length ? signalLine[si++] : null);
  }
  const histogram = macdLine.map((v, i) => (v != null && paddedSignal[i] != null) ? v - paddedSignal[i] : null);
  return { macd: macdLine, signal: paddedSignal, histogram };
}

function calcEMAFull(data, period) {
  if (data.length === 0) return [];
  const result = [];
  const k = 2 / (period + 1);
  let ema = data[0];
  for (let i = 0; i < data.length; i++) {
    if (i === 0) { result.push(ema); continue; }
    ema = data[i] * k + ema * (1 - k);
    result.push(ema);
  }
  return result;
}

function calcBollingerBands(data, period, mult) {
  const sma = calcSMA(data, period);
  const upper = [], lower = [];
  for (let i = 0; i < data.length; i++) {
    if (sma[i] == null) { upper.push(null); lower.push(null); continue; }
    let sumSq = 0;
    for (let j = i - period + 1; j <= i; j++) sumSq += (data[j] - sma[i]) ** 2;
    const std = Math.sqrt(sumSq / period);
    upper.push(sma[i] + mult * std);
    lower.push(sma[i] - mult * std);
  }
  return { upper, middle: sma, lower };
}

function calcVWAP(quotes) {
  const result = [];
  let cumVol = 0, cumTP = 0;
  for (const q of quotes) {
    const tp = (q.high + q.low + q.close) / 3;
    cumVol += q.volume || 0;
    cumTP += tp * (q.volume || 0);
    result.push(cumVol > 0 ? cumTP / cumVol : null);
  }
  return result;
}

function calcPivotPoints(high, low, close) {
  const pp = (high + low + close) / 3;
  return {
    pp,
    r1: 2 * pp - low,
    r2: pp + (high - low),
    r3: high + 2 * (pp - low),
    s1: 2 * pp - high,
    s2: pp - (high - low),
    s3: low - 2 * (high - pp),
  };
}

// ─── Update Panel ───
function updateIndicatorPanel(quotes, closes, highs, lows, volumes, ema9, ema21, sma20, bb, vwap, rsi, macd, prevClose) {
  const last = quotes[quotes.length - 1];
  const n = closes.length - 1;

  // Price Info
  document.getElementById('valOpen').textContent = fmt(last.open);
  document.getElementById('valHigh').textContent = fmt(Math.max(...highs));
  document.getElementById('valLow').textContent = fmt(Math.min(...lows));
  document.getElementById('valClose').textContent = fmt(last.close);
  document.getElementById('valVolume').textContent = formatVolume(volumes.reduce((a, b) => a + (b || 0), 0));
  document.getElementById('valVWAP').textContent = fmt(vwap[vwap.length - 1]);

  // Moving Averages
  const lastEma9 = lastValid(ema9);
  const lastEma21 = lastValid(ema21);
  const lastSma20 = lastValid(sma20);
  document.getElementById('valEMA9').textContent = fmt(lastEma9);
  document.getElementById('valEMA21').textContent = fmt(lastEma21);
  document.getElementById('valSMA20').textContent = fmt(lastSma20);

  let maSignalText, maSignalClass;
  if (lastEma9 > lastEma21 && last.close > lastEma9) {
    maSignalText = 'BUY'; maSignalClass = 'signal-buy';
  } else if (lastEma9 < lastEma21 && last.close < lastEma9) {
    maSignalText = 'SELL'; maSignalClass = 'signal-sell';
  } else {
    maSignalText = 'NEUTRAL'; maSignalClass = 'signal-neutral';
  }
  document.getElementById('maSignal').innerHTML = `<span class="signal-badge ${maSignalClass}">${maSignalText}</span>`;

  // RSI
  const lastRsi = lastValid(rsi);
  document.getElementById('valRSI').textContent = lastRsi?.toFixed(2) || '--';
  let rsiSignalText, rsiSignalClass;
  if (lastRsi > 70) { rsiSignalText = 'OVERBOUGHT'; rsiSignalClass = 'signal-sell'; }
  else if (lastRsi < 30) { rsiSignalText = 'OVERSOLD'; rsiSignalClass = 'signal-buy'; }
  else { rsiSignalText = 'NEUTRAL'; rsiSignalClass = 'signal-neutral'; }
  document.getElementById('rsiSignal').innerHTML = `<span class="signal-badge ${rsiSignalClass}">${rsiSignalText}</span>`;

  // MACD
  const lastMACD = lastValid(macd.macd);
  const lastMACDSig = lastValid(macd.signal);
  const lastHist = lastValid(macd.histogram);
  document.getElementById('valMACD').textContent = lastMACD?.toFixed(2) || '--';
  document.getElementById('valMACDSignal').textContent = lastMACDSig?.toFixed(2) || '--';
  document.getElementById('valMACDHist').textContent = lastHist?.toFixed(2) || '--';

  let macdSigText, macdSigClass;
  if (lastMACD > lastMACDSig) { macdSigText = 'BUY'; macdSigClass = 'signal-buy'; }
  else { macdSigText = 'SELL'; macdSigClass = 'signal-sell'; }
  document.getElementById('macdSignalBadge').innerHTML = `<span class="signal-badge ${macdSigClass}">${macdSigText}</span>`;

  // Bollinger Bands
  const lastBBUpper = lastValid(bb.upper);
  const lastBBLower = lastValid(bb.lower);
  const lastBBMiddle = lastValid(bb.middle);
  document.getElementById('valBBUpper').textContent = fmt(lastBBUpper);
  document.getElementById('valBBMiddle').textContent = fmt(lastBBMiddle);
  document.getElementById('valBBLower').textContent = fmt(lastBBLower);
  const bbWidth = lastBBMiddle ? ((lastBBUpper - lastBBLower) / lastBBMiddle * 100).toFixed(2) + '%' : '--';
  document.getElementById('valBBWidth').textContent = bbWidth;

  // Pivot Points
  const dayHigh = Math.max(...highs);
  const dayLow = Math.min(...lows);
  const piv = calcPivotPoints(dayHigh, dayLow, last.close);
  document.getElementById('pivR3').textContent = fmt(piv.r3);
  document.getElementById('pivR2').textContent = fmt(piv.r2);
  document.getElementById('pivR1').textContent = fmt(piv.r1);
  document.getElementById('pivPP').textContent = fmt(piv.pp);
  document.getElementById('pivS1').textContent = fmt(piv.s1);
  document.getElementById('pivS2').textContent = fmt(piv.s2);
  document.getElementById('pivS3').textContent = fmt(piv.s3);

  // Overall Signal
  let buyCount = 0, sellCount = 0;
  if (maSignalText === 'BUY') buyCount++; else if (maSignalText === 'SELL') sellCount++;
  if (lastRsi < 30) buyCount++; else if (lastRsi > 70) sellCount++;
  if (lastMACD > lastMACDSig) buyCount++; else sellCount++;
  if (last.close < lastBBLower) buyCount++; else if (last.close > lastBBUpper) sellCount++;
  if (last.close > vwap[vwap.length - 1]) buyCount++; else sellCount++;

  const overallEl = document.getElementById('overallSignal');
  if (buyCount > sellCount + 1) {
    overallEl.textContent = 'STRONG BUY';
    overallEl.style.background = 'rgba(38,166,154,0.15)';
    overallEl.style.color = 'var(--green)';
  } else if (buyCount > sellCount) {
    overallEl.textContent = 'BUY';
    overallEl.style.background = 'rgba(38,166,154,0.1)';
    overallEl.style.color = 'var(--green)';
  } else if (sellCount > buyCount + 1) {
    overallEl.textContent = 'STRONG SELL';
    overallEl.style.background = 'rgba(239,83,80,0.15)';
    overallEl.style.color = 'var(--red)';
  } else if (sellCount > buyCount) {
    overallEl.textContent = 'SELL';
    overallEl.style.background = 'rgba(239,83,80,0.1)';
    overallEl.style.color = 'var(--red)';
  } else {
    overallEl.textContent = 'NEUTRAL';
    overallEl.style.background = 'rgba(139,143,163,0.1)';
    overallEl.style.color = 'var(--text-secondary)';
  }
}

// ─── Helpers ───
function mapToTimeSeries(quotes, values, offset) {
  const result = [];
  for (let i = offset - 1; i < quotes.length; i++) {
    if (values[i] != null) {
      result.push({
        time: Math.floor(new Date(quotes[i].date).getTime() / 1000),
        value: values[i],
      });
    }
  }
  return result;
}

function lastValid(arr) {
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] != null) return arr[i];
  }
  return null;
}

function fmt(n) {
  if (n == null || isNaN(n)) return '--';
  return Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatVolume(v) {
  if (v >= 1e7) return (v / 1e7).toFixed(2) + ' Cr';
  if (v >= 1e5) return (v / 1e5).toFixed(2) + ' L';
  if (v >= 1e3) return (v / 1e3).toFixed(1) + ' K';
  return v?.toString() || '0';
}
