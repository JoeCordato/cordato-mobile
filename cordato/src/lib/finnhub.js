const FINNHUB_BASE = 'https://finnhub.io/api/v1';
const FINNHUB_KEY  = 'd88gij1r01qq434335p0d88gij1r01qq434335pg';

async function finnhubGet(endpoint, params = {}) {
  const query = new URLSearchParams({ ...params, token: FINNHUB_KEY }).toString();
  const res = await fetch(`${FINNHUB_BASE}${endpoint}?${query}`);
  if (!res.ok) throw new Error(`Finnhub error: ${res.status}`);
  return res.json();
}

// ─── Market Data ────────────────────────────────────────────────────────────

export const finnhub = {
  // Real-time quote for a symbol: AAPL, BTC/USD, etc.
  quote: (symbol) => finnhubGet('/quote', { symbol }),

  // Stock candles (OHLCV)
  candles: (symbol, resolution, from, to) =>
    finnhubGet('/stock/candle', { symbol, resolution, from, to }),

  // Company profile
  profile: (symbol) => finnhubGet('/stock/profile2', { symbol }),

  // General market news
  marketNews: (category = 'general') =>
    finnhubGet('/news', { category }),

  // Company news
  companyNews: (symbol, from, to) =>
    finnhubGet('/company-news', { symbol, from, to }),

  // Search / symbol lookup
  search: (query) => finnhubGet('/search', { q: query }),

  // Index prices (SPY, QQQ, DIA etc.)
  indices: async () => {
    const symbols = ['^GSPC', '^IXIC', '^DJI', '^RUT'];
    const results = await Promise.allSettled(
      symbols.map((s) => finnhubGet('/quote', { symbol: s }))
    );
    return results.map((r, i) => ({
      symbol: symbols[i],
      ...(r.status === 'fulfilled' ? r.value : {}),
    }));
  },

  // Crypto quote
  crypto: (exchange = 'BINANCE', symbol = 'BTCUSDT') =>
    finnhubGet('/crypto/candle', {
      symbol: `${exchange}:${symbol}`,
      resolution: 'D',
      from: Math.floor(Date.now() / 1000) - 86400 * 7,
      to:   Math.floor(Date.now() / 1000),
    }),
};

export default finnhub;
