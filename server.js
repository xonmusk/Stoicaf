import express from 'express';
import yahooFinance from 'yahoo-finance2';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

// Indian market stock symbols (NSE)
const INDIAN_STOCKS = {
  'RELIANCE': 'RELIANCE.NS',
  'TCS': 'TCS.NS',
  'INFY': 'INFY.NS',
  'HDFCBANK': 'HDFCBANK.NS',
  'ICICIBANK': 'ICICIBANK.NS',
  'SBIN': 'SBIN.NS',
  'BHARTIARTL': 'BHARTIARTL.NS',
  'ITC': 'ITC.NS',
  'KOTAKBANK': 'KOTAKBANK.NS',
  'LT': 'LT.NS',
  'HINDUNILVR': 'HINDUNILVR.NS',
  'AXISBANK': 'AXISBANK.NS',
  'BAJFINANCE': 'BAJFINANCE.NS',
  'MARUTI': 'MARUTI.NS',
  'TATAMOTORS': 'TATAMOTORS.NS',
  'SUNPHARMA': 'SUNPHARMA.NS',
  'TITAN': 'TITAN.NS',
  'WIPRO': 'WIPRO.NS',
  'ADANIENT': 'ADANIENT.NS',
  'TATASTEEL': 'TATASTEEL.NS',
};

const INDICES = {
  'NIFTY 50': '^NSEI',
  'SENSEX': '^BSESN',
  'NIFTY BANK': '^NSEBANK',
};

// Get intraday data for a stock
app.get('/api/stock/:symbol', async (req, res) => {
  try {
    const symbol = req.params.symbol;
    const yahooSymbol = INDIAN_STOCKS[symbol.toUpperCase()] || `${symbol}.NS`;
    const interval = req.query.interval || '5m';
    const range = req.query.range || '1d';

    const result = await yahooFinance.chart(yahooSymbol, {
      period1: getStartDate(range),
      interval: interval,
    });

    if (!result || !result.quotes || result.quotes.length === 0) {
      return res.status(404).json({ error: 'No data found' });
    }

    const quotes = result.quotes.map(q => ({
      date: q.date,
      open: q.open,
      high: q.high,
      low: q.low,
      close: q.close,
      volume: q.volume,
    })).filter(q => q.close != null);

    const meta = result.meta || {};

    res.json({
      symbol: symbol.toUpperCase(),
      currency: meta.currency || 'INR',
      exchange: meta.exchangeName || 'NSE',
      quotes,
      regularMarketPrice: meta.regularMarketPrice,
      previousClose: meta.chartPreviousClose || meta.previousClose,
    });
  } catch (err) {
    console.error('Error fetching stock data:', err.message);
    res.status(500).json({ error: 'Failed to fetch data', message: err.message });
  }
});

// Get quote for indices
app.get('/api/index/:name', async (req, res) => {
  try {
    const name = req.params.name.toUpperCase();
    const symbol = INDICES[name] || name;

    const result = await yahooFinance.quote(symbol);
    res.json({
      name: name,
      price: result.regularMarketPrice,
      change: result.regularMarketChange,
      changePercent: result.regularMarketChangePercent,
      previousClose: result.regularMarketPreviousClose,
      open: result.regularMarketOpen,
      dayHigh: result.regularMarketDayHigh,
      dayLow: result.regularMarketDayLow,
      volume: result.regularMarketVolume,
    });
  } catch (err) {
    console.error('Error fetching index:', err.message);
    res.status(500).json({ error: 'Failed to fetch index data' });
  }
});

// Get all indices
app.get('/api/indices', async (req, res) => {
  try {
    const results = await Promise.allSettled(
      Object.entries(INDICES).map(async ([name, symbol]) => {
        const result = await yahooFinance.quote(symbol);
        return {
          name,
          price: result.regularMarketPrice,
          change: result.regularMarketChange,
          changePercent: result.regularMarketChangePercent,
        };
      })
    );
    const data = results
      .filter(r => r.status === 'fulfilled')
      .map(r => r.value);
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch indices' });
  }
});

// List available stocks
app.get('/api/stocks', (req, res) => {
  res.json(Object.keys(INDIAN_STOCKS));
});

function getStartDate(range) {
  const now = new Date();
  switch (range) {
    case '1d': {
      const d = new Date(now);
      d.setDate(d.getDate() - 1);
      return d;
    }
    case '5d': {
      const d = new Date(now);
      d.setDate(d.getDate() - 5);
      return d;
    }
    case '1mo': {
      const d = new Date(now);
      d.setMonth(d.getMonth() - 1);
      return d;
    }
    default: {
      const d = new Date(now);
      d.setDate(d.getDate() - 1);
      return d;
    }
  }
}

app.listen(PORT, () => {
  console.log(`Indian Market Dashboard running at http://localhost:${PORT}`);
});
