import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, ActivityIndicator, Linking, TextInput,
  FlatList, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Rect, Text as SvgText, G } from 'react-native-svg';
import { Colors, Typography, Spacing, Radius } from '../../lib/theme';
import { finnhub } from '../../lib/finnhub';
import { Divider, ChangeIndicator } from '../../components/common';
import { useAppStore } from '../../store/appStore';
import { useAuth } from '@clerk/clerk-expo';
import { getAuthedClient } from '../../lib/supabase';
import { format } from 'date-fns';

const { width: SW } = Dimensions.get('window');

// ─── Constants ────────────────────────────────────────────────────────────────
const TABS = ['Overview','Heatmap','Watchlist','Chart','Screener','Portfolio'];

const INDICES = [
  { symbol:'SPY',  label:'S&P 500'   },
  { symbol:'QQQ',  label:'NASDAQ'    },
  { symbol:'DIA',  label:'DOW JONES' },
  { symbol:'IWM',  label:'RUSSELL 2000' },
  { symbol:'BTC',  label:'BITCOIN',  crypto:true },
  { symbol:'GLD',  label:'GOLD'      },
];

const SECTORS = [
  { symbol:'XLK',  label:'Technology',        weight:29 },
  { symbol:'XLF',  label:'Financials',         weight:13 },
  { symbol:'XLV',  label:'Healthcare',         weight:13 },
  { symbol:'XLC',  label:'Communication',      weight:9  },
  { symbol:'XLY',  label:'Cons Discretionary', weight:10 },
  { symbol:'XLP',  label:'Cons Staples',       weight:6  },
  { symbol:'XLE',  label:'Energy',             weight:4  },
  { symbol:'XLI',  label:'Industrials',        weight:9  },
  { symbol:'XLB',  label:'Materials',          weight:2  },
  { symbol:'XLRE', label:'Real Estate',        weight:2  },
  { symbol:'XLU',  label:'Utilities',          weight:3  },
];

const SCREENER_LISTS = [
  { id:'movers',   label:'Top Movers'    },
  { id:'gainers',  label:'Gainers'       },
  { id:'losers',   label:'Losers'        },
  { id:'volume',   label:'Most Active'   },
  { id:'tech',     label:'Technology'    },
  { id:'finance',  label:'Finance'       },
];

const SCREENER_SYMBOLS = {
  movers:  ['AAPL','MSFT','NVDA','TSLA','AMZN','META','GOOGL','NFLX'],
  gainers: ['NVDA','META','AVGO','PLTR','PANW','CRWD','SNOW','DDOG'],
  losers:  ['INTC','PARA','WBA','T','DISH','F','GM','CCL'],
  volume:  ['SPY','QQQ','AAPL','TSLA','AMD','BAC','C','F'],
  tech:    ['AAPL','MSFT','NVDA','AMD','INTC','AVGO','QCOM','TXN'],
  finance: ['JPM','BAC','GS','MS','WFC','C','BLK','AXP'],
};

const NEWS_CATS = ['general','forex','crypto','merger'];

// ─── Color helpers ────────────────────────────────────────────────────────────
function pctColor(pct) {
  if (!pct || isNaN(pct)) return Colors.bgElevated;
  if (pct > 3)   return '#166534';
  if (pct > 1.5) return '#15803D';
  if (pct > 0.5) return '#16A34A';
  if (pct > 0)   return '#22C55E';
  if (pct > -0.5) return '#DC2626';
  if (pct > -1.5) return '#B91C1C';
  if (pct > -3)   return '#991B1B';
  return '#7F1D1D';
}
function isPos(v) { return (v ?? 0) >= 0; }

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function MarketsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [quotes, setQuotes]       = useState({});
  const [sectorQuotes, setSectorQ] = useState({});
  const [news, setNews]           = useState([]);
  const [newsCat, setNewsCat]     = useState('general');
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefresh]  = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Watchlist
  const [watchlist, setWatchlist] = useState(['AAPL','MSFT','NVDA','TSLA','AMZN']);
  const [watchQuotes, setWatchQ]  = useState({});
  const [wInput, setWInput]       = useState('');
  const [wLoading, setWLoading]   = useState(false);

  // Chart
  const [chartSymbol, setChartSymbol] = useState('AAPL');
  const [chartInput, setChartInput]   = useState('AAPL');
  const [chartData, setChartData]     = useState(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartRange, setChartRange]   = useState('1M');

  // Screener
  const [screenerList, setScreenerList] = useState('movers');
  const [screenerQuotes, setScreenerQ]  = useState({});
  const [screenerLoading, setScreenerLoading] = useState(false);

  // Portfolio (Plaid investment accounts)
  const { plaidAccounts } = useAppStore();
  const investmentAccounts = plaidAccounts.filter(a => a.type === 'investment');
  const [portfolioQuotes, setPortfolioQ] = useState({});
  const [topMovers, setTopMovers] = useState([]);

  const { getToken, userId } = useAuth();

  // ── Initial Load ──────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadIndexQuotes(), loadNews('general')]);
      setLoading(false);
    })();
  }, []);

  // ── Tab-specific loads ────────────────────────────────────────────────────
  useEffect(() => {
    if (activeTab === 'Heatmap')   loadSectorQuotes();
    if (activeTab === 'Watchlist') loadWatchlistQuotes(watchlist);
    if (activeTab === 'Chart')     loadChart(chartSymbol, chartRange);
    if (activeTab === 'Screener')  loadScreener(screenerList);
    if (activeTab === 'Portfolio') loadPortfolioMovers();
  }, [activeTab]);

  // ── Loaders ───────────────────────────────────────────────────────────────
  const loadIndexQuotes = useCallback(async () => {
    const results = await Promise.allSettled(INDICES.map(i => finnhub.quote(i.symbol)));
    const q = {};
    INDICES.forEach((idx, i) => { if (results[i].status === 'fulfilled') q[idx.symbol] = results[i].value; });
    setQuotes(q);
    setLastUpdated(new Date());
  }, []);

  const loadSectorQuotes = useCallback(async () => {
    const results = await Promise.allSettled(SECTORS.map(s => finnhub.quote(s.symbol)));
    const q = {};
    SECTORS.forEach((sec, i) => { if (results[i].status === 'fulfilled') q[sec.symbol] = results[i].value; });
    setSectorQ(q);
  }, []);

  const loadWatchlistQuotes = useCallback(async (symbols) => {
    if (!symbols.length) return;
    setWLoading(true);
    const results = await Promise.allSettled(symbols.map(s => finnhub.quote(s)));
    const q = {};
    symbols.forEach((sym, i) => { if (results[i].status === 'fulfilled') q[sym] = results[i].value; });
    setWatchQ(q);
    setWLoading(false);
  }, []);

  const loadChart = useCallback(async (symbol, range) => {
    setChartLoading(true);
    try {
      const now  = Math.floor(Date.now() / 1000);
      const rangeMap = { '1D': 86400, '1W': 604800, '1M': 2592000, '3M': 7776000, '1Y': 31536000 };
      const res = range === '1D' ? 5 : range === '1W' ? 15 : range === '1M' ? 60 : range === '3M' ? 'D' : 'W';
      const from = now - (rangeMap[range] || 2592000);
      const data = await finnhub.candles(symbol, res, from, now);
      if (data.s === 'ok' && data.c?.length) {
        setChartData(data);
      } else {
        setChartData(null);
      }
    } catch { setChartData(null); }
    setChartLoading(false);
  }, []);

  const loadScreener = useCallback(async (listId) => {
    setScreenerLoading(true);
    const symbols = SCREENER_SYMBOLS[listId] || [];
    const results = await Promise.allSettled(symbols.map(s => finnhub.quote(s)));
    const q = {};
    symbols.forEach((sym, i) => { if (results[i].status === 'fulfilled') q[sym] = results[i].value; });
    setScreenerQ(q);
    setScreenerLoading(false);
  }, []);

  const loadPortfolioMovers = useCallback(async () => {
    const TOP = ['AAPL','MSFT','NVDA','TSLA','AMZN'];
    const results = await Promise.allSettled(TOP.map(s => finnhub.quote(s)));
    const movers = [];
    TOP.forEach((sym, i) => {
      if (results[i].status === 'fulfilled') {
        movers.push({ symbol: sym, ...results[i].value });
      }
    });
    movers.sort((a, b) => Math.abs(b.dp) - Math.abs(a.dp));
    setTopMovers(movers);
  }, []);

  const loadNews = useCallback(async (cat) => {
    try {
      const data = await finnhub.marketNews(cat);
      setNews(Array.isArray(data) ? data.slice(0, 20) : []);
    } catch { setNews([]); }
  }, []);

  const onRefresh = async () => {
    setRefresh(true);
    await loadIndexQuotes();
    if (activeTab === 'Heatmap')   await loadSectorQuotes();
    if (activeTab === 'Watchlist') await loadWatchlistQuotes(watchlist);
    if (activeTab === 'Chart')     await loadChart(chartSymbol, chartRange);
    if (activeTab === 'Screener')  await loadScreener(screenerList);
    if (activeTab === 'Portfolio') await loadPortfolioMovers();
    setRefresh(false);
  };

  const addToWatchlist = () => {
    const sym = wInput.trim().toUpperCase();
    if (!sym || watchlist.includes(sym)) { setWInput(''); return; }
    const updated = [...watchlist, sym];
    setWatchlist(updated);
    setWInput('');
    loadWatchlistQuotes(updated);
  };

  const removeFromWatchlist = (sym) => {
    setWatchlist(wl => wl.filter(s => s !== sym));
    setWatchQ(q => { const n = { ...q }; delete n[sym]; return n; });
  };

  const switchScreener = (id) => {
    setScreenerList(id);
    loadScreener(id);
  };

  const switchChartRange = (r) => {
    setChartRange(r);
    loadChart(chartSymbol, r);
  };

  const searchChart = () => {
    const sym = chartInput.trim().toUpperCase();
    if (!sym) return;
    setChartSymbol(sym);
    loadChart(sym, chartRange);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top']}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <View style={s.headerText}>
          <Text style={s.headerTitle}>Markets</Text>
          <Text style={s.headerSub}>
            Live data via Finnhub{lastUpdated ? ` · Updated ${format(lastUpdated,'h:mm a')}` : ''}
          </Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={s.refreshBtn} disabled={refreshing}>
          <Ionicons name={refreshing ? 'hourglass-outline' : 'refresh-outline'} size={20} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      {/* Tab bar */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabBar} contentContainerStyle={s.tabBarContent}>
        {TABS.map(tab => (
          <TouchableOpacity key={tab} onPress={() => setActiveTab(tab)} style={[s.tab, activeTab === tab && s.tabActive]}>
            <Text style={[s.tabText, activeTab === tab && s.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.accent} />}
      >
        {activeTab === 'Overview' && <OverviewTab quotes={quotes} news={news} newsCat={newsCat} onCatChange={cat => { setNewsCat(cat); loadNews(cat); }} loading={loading} />}
        {activeTab === 'Heatmap'  && <HeatmapTab  sectors={SECTORS} quotes={sectorQuotes} />}
        {activeTab === 'Watchlist'&& <WatchlistTab watchlist={watchlist} quotes={watchQuotes} loading={wLoading} input={wInput} onInputChange={setWInput} onAdd={addToWatchlist} onRemove={removeFromWatchlist} />}
        {activeTab === 'Chart'    && <ChartTab symbol={chartSymbol} input={chartInput} onInputChange={setChartInput} onSearch={searchChart} data={chartData} range={chartRange} onRangeChange={switchChartRange} loading={chartLoading} quote={quotes[chartSymbol]} />}
        {activeTab === 'Screener' && <ScreenerTab list={screenerList} quotes={screenerQuotes} onListChange={switchScreener} loading={screenerLoading} />}
        {activeTab === 'Portfolio'&& <PortfolioTab accounts={investmentAccounts} topMovers={topMovers} onConnect={() => navigation.navigate('Accounts')} />}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({ quotes, news, newsCat, onCatChange, loading }) {
  return (
    <>
      <View style={s.tickerGrid}>
        {INDICES.map(idx => {
          const q   = quotes[idx.symbol];
          const pos = isPos(q?.d);
          return (
            <View key={idx.symbol} style={s.tickerCard}>
              <Text style={s.tickerLabel}>{idx.label}</Text>
              {loading || !q
                ? <ActivityIndicator size="small" color={Colors.textMuted} style={{ marginVertical: 6 }} />
                : <>
                  <Text style={s.tickerPrice}>{q.c >= 1000 ? `$${q.c.toLocaleString('en-US',{maximumFractionDigits:2})}` : `$${q.c?.toFixed(2)}`}</Text>
                  <Text style={[s.tickerChange, { color: pos ? Colors.positive : Colors.negative }]}>
                    {pos ? '+' : ''}{q.dp?.toFixed(2)}%
                  </Text>
                </>
              }
            </View>
          );
        })}
      </View>

      {/* News masthead */}
      <View style={s.newsHeader}>
        <Text style={s.newsMast}>Cordato</Text>
        <Text style={s.newsMastAmp}>&</Text>
        <Text style={s.newsMastCo}>Company</Text>
        <Text style={s.newsTagline}>Financial Intelligence</Text>
        <Text style={s.newsDate}>{format(new Date(),'EEEE, MMMM d, yyyy').toUpperCase()}</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing['4'] }} contentContainerStyle={{ paddingHorizontal: Spacing['4'], gap: 8 }}>
        {NEWS_CATS.map(cat => (
          <TouchableOpacity key={cat} onPress={() => onCatChange(cat)} style={[s.newsTab, newsCat === cat && s.newsTabActive]}>
            <Text style={[s.newsTabText, newsCat === cat && s.newsTabTextActive]}>
              {cat.charAt(0).toUpperCase() + cat.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {news.map((article, i) => (
        <TouchableOpacity key={article.id || i} onPress={() => article.url && Linking.openURL(article.url)} style={s.newsItem} activeOpacity={0.8}>
          <Text style={s.newsSource}>{article.source?.toUpperCase()} {article.datetime ? `· ${format(new Date(article.datetime*1000),'h:mm a')}` : ''}</Text>
          <Text style={s.newsHeadline} numberOfLines={3}>{article.headline}</Text>
          {article.summary ? <Text style={s.newsSummary} numberOfLines={2}>{article.summary}</Text> : null}
          <Text style={s.newsReadMore}>Read full article</Text>
        </TouchableOpacity>
      ))}
    </>
  );
}

// ─── Heatmap Tab ──────────────────────────────────────────────────────────────
function HeatmapTab({ sectors, quotes }) {
  const PAD = 16;
  const GAP = 4;
  const COLS = 3;
  const totalWeight = sectors.reduce((s, sec) => s + sec.weight, 0);
  const tileW = (SW - PAD * 2 - GAP * (COLS - 1)) / COLS;

  return (
    <>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionTitle}>S&P 500 Sector Performance</Text>
        <Text style={s.sectionSub}>ETF proxies, live quotes</Text>
      </View>

      <View style={s.heatmapGrid}>
        {sectors.map(sec => {
          const q   = quotes[sec.symbol];
          const pct = q?.dp ?? null;
          const bg  = pctColor(pct);
          const pos = pct === null ? null : pct >= 0;
          return (
            <View key={sec.symbol} style={[s.heatTile, { width: tileW, backgroundColor: bg }]}>
              <Text style={s.heatLabel}>{sec.label}</Text>
              <Text style={s.heatSymbol}>{sec.symbol}</Text>
              {pct !== null
                ? <Text style={s.heatPct}>{pos ? '+' : ''}{pct.toFixed(2)}%</Text>
                : <ActivityIndicator size="small" color="rgba(255,255,255,0.5)" />
              }
            </View>
          );
        })}
      </View>

      {/* Legend */}
      <View style={s.heatLegend}>
        {[['#7F1D1D','-3%+'],['#B91C1C','-2%'],['#DC2626','-1%'],['#22C55E','+1%'],['#16A34A','+2%'],['#166534','+3%+']].map(([color, label]) => (
          <View key={label} style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: color }]} />
            <Text style={s.legendLabel}>{label}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

// ─── Watchlist Tab ────────────────────────────────────────────────────────────
function WatchlistTab({ watchlist, quotes, loading, input, onInputChange, onAdd, onRemove }) {
  return (
    <>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionTitle}>Watchlist</Text>
        <Text style={s.sectionSub}>{watchlist.length} symbols</Text>
      </View>

      <View style={s.addSymbolRow}>
        <TextInput
          style={[s.input, { flex:1 }]}
          value={input}
          onChangeText={onInputChange}
          placeholder="Add symbol (e.g. AAPL)"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters"
          onSubmitEditing={onAdd}
          returnKeyType="done"
        />
        <TouchableOpacity onPress={onAdd} style={s.addSymBtn}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {loading && <View style={s.loadingWrap}><ActivityIndicator color={Colors.accent} /></View>}

      <View style={s.watchTable}>
        <View style={s.watchHeader}>
          <Text style={[s.watchHeaderCell, { flex:1.5 }]}>SYMBOL</Text>
          <Text style={[s.watchHeaderCell, { flex:1, textAlign:'right' }]}>PRICE</Text>
          <Text style={[s.watchHeaderCell, { flex:1, textAlign:'right' }]}>CHANGE</Text>
          <Text style={[s.watchHeaderCell, { flex:0.5, textAlign:'right' }]}> </Text>
        </View>
        {watchlist.map((sym, i) => {
          const q   = quotes[sym];
          const pos = isPos(q?.d);
          return (
            <View key={sym}>
              {i > 0 && <Divider />}
              <View style={s.watchRow}>
                <View style={{ flex:1.5 }}>
                  <Text style={s.watchSymbol}>{sym}</Text>
                </View>
                {q
                  ? <>
                    <Text style={[s.watchPrice, { flex:1, textAlign:'right' }]}>${q.c?.toFixed(2)}</Text>
                    <View style={[s.watchChange, { flex:1, alignItems:'flex-end' }]}>
                      <Text style={[s.watchChangeTxt, { color: pos ? Colors.positive : Colors.negative }]}>
                        {pos ? '+' : ''}{q.dp?.toFixed(2)}%
                      </Text>
                    </View>
                  </>
                  : <ActivityIndicator size="small" color={Colors.textMuted} style={{ flex:2 }} />
                }
                <TouchableOpacity onPress={() => onRemove(sym)} style={[s.watchRemoveBtn, { flex:0.5, alignItems:'flex-end' }]}>
                  <Ionicons name="close" size={14} color={Colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
        {watchlist.length === 0 && (
          <View style={s.emptyWrap}>
            <Ionicons name="star-outline" size={28} color={Colors.textMuted} />
            <Text style={s.emptyTxt}>No symbols in watchlist</Text>
          </View>
        )}
      </View>
    </>
  );
}

// ─── Chart Tab ────────────────────────────────────────────────────────────────
function ChartTab({ symbol, input, onInputChange, onSearch, data, range, onRangeChange, loading, quote }) {
  const RANGES = ['1D','1W','1M','3M','1Y'];
  const chartW  = SW - Spacing['4'] * 2 - 2;
  const chartH  = 200;
  const PADDING = { t: 16, b: 24, l: 8, r: 8 };

  const path = useMemo(() => {
    if (!data?.c?.length) return null;
    const prices = data.c;
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const pw = chartW - PADDING.l - PADDING.r;
    const ph = chartH - PADDING.t - PADDING.b;
    const pts = prices.map((p, i) => {
      const x = PADDING.l + (i / (prices.length - 1)) * pw;
      const y = PADDING.t + (1 - (p - min) / range) * ph;
      return `${x},${y}`;
    });
    const isPositive = prices[prices.length - 1] >= prices[0];
    const lineColor  = isPositive ? Colors.positive : Colors.negative;
    const fillStart  = `M${PADDING.l},${PADDING.t + ph} L${pts.join(' L')} L${PADDING.l + pw},${PADDING.t + ph} Z`;
    return { pts: pts.join(' L'), lineColor, fillStart, min, max, isPositive };
  }, [data, chartW]);

  return (
    <>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionTitle}>Chart</Text>
      </View>

      {/* Symbol search */}
      <View style={s.chartSearchRow}>
        <TextInput
          style={[s.input, { flex:1 }]}
          value={input}
          onChangeText={onInputChange}
          placeholder="Symbol (e.g. AAPL)"
          placeholderTextColor={Colors.textMuted}
          autoCapitalize="characters"
          onSubmitEditing={onSearch}
          returnKeyType="search"
        />
        <TouchableOpacity onPress={onSearch} style={s.chartSearchBtn}>
          <Ionicons name="search-outline" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Current quote */}
      {quote && (
        <View style={s.chartQuote}>
          <Text style={s.chartSymbolLbl}>{symbol}</Text>
          <Text style={s.chartPrice}>${quote.c?.toFixed(2)}</Text>
          <Text style={[s.chartChangeTxt, { color: isPos(quote.d) ? Colors.positive : Colors.negative }]}>
            {isPos(quote.d) ? '+' : ''}{quote.d?.toFixed(2)} ({isPos(quote.d) ? '+' : ''}{quote.dp?.toFixed(2)}%)
          </Text>
        </View>
      )}

      {/* Range selector */}
      <View style={s.rangeRow}>
        {RANGES.map(r => (
          <TouchableOpacity key={r} onPress={() => onRangeChange(r)} style={[s.rangeBtn, range === r && s.rangeBtnActive]}>
            <Text style={[s.rangeBtnTxt, range === r && s.rangeBtnTxtActive]}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Chart */}
      <View style={s.chartWrap}>
        {loading ? (
          <View style={s.chartLoading}><ActivityIndicator color={Colors.accent} /></View>
        ) : !path ? (
          <View style={s.chartLoading}><Text style={s.emptyTxt}>No chart data available</Text></View>
        ) : (
          <Svg width={chartW} height={chartH}>
            {/* Fill */}
            <G>
              <Rect
                x={PADDING.l}
                y={PADDING.t}
                width={chartW - PADDING.l - PADDING.r}
                height={chartH - PADDING.t - PADDING.b}
                fill="transparent"
              />
            </G>
            {/* Price line */}
            <Path
              d={`M${path.pts.split(' L')[0]} L${path.pts}`}
              fill="none"
              stroke={path.lineColor}
              strokeWidth={1.5}
            />
            {/* Min/Max labels */}
            <SvgText x={chartW - PADDING.r} y={PADDING.t + 4} fontSize={9} fill={Colors.textMuted} textAnchor="end">${path.max.toFixed(2)}</SvgText>
            <SvgText x={chartW - PADDING.r} y={chartH - PADDING.b - 4} fontSize={9} fill={Colors.textMuted} textAnchor="end">${path.min.toFixed(2)}</SvgText>
          </Svg>
        )}
      </View>

      {/* OHLC row */}
      {data?.o && (
        <View style={s.ohlcRow}>
          {[['O', data.o],['H', data.h],['L', data.l],['C', data.pc]].map(([l, v]) => (
            <View key={l} style={s.ohlcCell}>
              <Text style={s.ohlcLabel}>{l}</Text>
              <Text style={s.ohlcVal}>${Number(v).toFixed(2)}</Text>
            </View>
          ))}
        </View>
      )}
    </>
  );
}

// ─── Screener Tab ─────────────────────────────────────────────────────────────
function ScreenerTab({ list, quotes, onListChange, loading }) {
  const symbols = SCREENER_SYMBOLS[list] || [];
  return (
    <>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionTitle}>Stock Screener</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing['4'] }} contentContainerStyle={{ gap: 8 }}>
        {SCREENER_LISTS.map(item => (
          <TouchableOpacity key={item.id} onPress={() => onListChange(item.id)} style={[s.screenerTab, list === item.id && s.screenerTabActive]}>
            <Text style={[s.screenerTabTxt, list === item.id && s.screenerTabTxtActive]}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Table header */}
      <View style={s.watchHeader}>
        <Text style={[s.watchHeaderCell, { flex:1.5 }]}>SYMBOL</Text>
        <Text style={[s.watchHeaderCell, { flex:1, textAlign:'right' }]}>PRICE</Text>
        <Text style={[s.watchHeaderCell, { flex:1, textAlign:'right' }]}>CHANGE</Text>
        <Text style={[s.watchHeaderCell, { flex:1, textAlign:'right' }]}>HIGH</Text>
      </View>

      {loading && <View style={s.loadingWrap}><ActivityIndicator color={Colors.accent} /></View>}

      <View style={[s.watchTable, { marginTop: 0 }]}>
        {symbols.map((sym, i) => {
          const q   = quotes[sym];
          const pos = isPos(q?.d);
          return (
            <View key={sym}>
              {i > 0 && <Divider />}
              <View style={s.watchRow}>
                <View style={{ flex:1.5 }}>
                  <Text style={s.watchSymbol}>{sym}</Text>
                  {q?.pc && <Text style={s.watchPrevClose}>Prev ${q.pc.toFixed(2)}</Text>}
                </View>
                {q ? (
                  <>
                    <Text style={[s.watchPrice, { flex:1, textAlign:'right' }]}>${q.c?.toFixed(2)}</Text>
                    <Text style={[{ flex:1, textAlign:'right', fontSize: Typography.sm, fontWeight: Typography.semibold, color: pos ? Colors.positive : Colors.negative }]}>
                      {pos ? '+' : ''}{q.dp?.toFixed(2)}%
                    </Text>
                    <Text style={[s.watchPrice, { flex:1, textAlign:'right', color: Colors.textSecondary }]}>${q.h?.toFixed(2)}</Text>
                  </>
                ) : (
                  <ActivityIndicator size="small" color={Colors.textMuted} style={{ flex:3 }} />
                )}
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}

// ─── Portfolio Tab ────────────────────────────────────────────────────────────
function PortfolioTab({ accounts, topMovers, onConnect }) {
  const totalValue = accounts.reduce((s, a) => s + (a.balance_current || 0), 0);

  return (
    <>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionTitle}>Portfolio</Text>
        <Text style={s.sectionSub}>Via Plaid</Text>
      </View>

      {accounts.length === 0 ? (
        <View style={s.portfolioEmpty}>
          <View style={s.portfolioEmptyIcon}>
            <Ionicons name="briefcase-outline" size={32} color={Colors.textMuted} />
          </View>
          <Text style={s.portfolioEmptyTitle}>No investment accounts connected</Text>
          <Text style={s.portfolioEmptySub}>Connect your brokerage, 401(k), IRA, and investment accounts via Plaid to see your portfolio here.</Text>
          <TouchableOpacity onPress={onConnect} style={s.connectBtn}>
            <Ionicons name="link-outline" size={16} color="#fff" />
            <Text style={s.connectBtnTxt}>Connect Accounts</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {/* Total */}
          <View style={s.portfolioHero}>
            <Text style={s.portfolioHeroLabel}>TOTAL INVESTMENTS</Text>
            <Text style={s.portfolioHeroVal}>${totalValue.toLocaleString('en-US',{minimumFractionDigits:2})}</Text>
          </View>

          {/* Accounts */}
          <View style={s.watchTable}>
            {accounts.map((acct, i) => (
              <View key={acct.id}>
                {i > 0 && <Divider />}
                <View style={s.portfolioAcctRow}>
                  <View style={s.portfolioAcctIcon}>
                    <Ionicons name="briefcase-outline" size={18} color={Colors.accent} />
                  </View>
                  <View style={{ flex:1 }}>
                    <Text style={s.watchSymbol}>{acct.name}</Text>
                    <Text style={s.watchPrevClose}>{acct.institution_name || 'Investment'} {acct.subtype ? `· ${acct.subtype}` : ''}</Text>
                  </View>
                  <Text style={s.watchPrice}>${(acct.balance_current||0).toLocaleString('en-US',{minimumFractionDigits:2})}</Text>
                </View>
              </View>
            ))}
          </View>
        </>
      )}

      {/* Top Movers - always shown */}
      <View style={[s.sectionHeaderRow, { marginTop: Spacing['5'] }]}>
        <Text style={s.sectionTitle}>Top Movers Today</Text>
      </View>

      {topMovers.length === 0 ? (
        <View style={s.loadingWrap}><ActivityIndicator color={Colors.accent} /></View>
      ) : (
        <View style={s.watchTable}>
          {topMovers.map((mover, i) => {
            const pos = isPos(mover.d);
            return (
              <View key={mover.symbol}>
                {i > 0 && <Divider />}
                <View style={s.watchRow}>
                  <Text style={[s.watchSymbol, { flex:1.5 }]}>{mover.symbol}</Text>
                  <Text style={[s.watchPrice, { flex:1, textAlign:'right' }]}>${mover.c?.toFixed(2)}</Text>
                  <Text style={[{ flex:1.5, textAlign:'right', fontSize: Typography.sm, fontWeight: Typography.semibold, color: pos ? Colors.positive : Colors.negative }]}>
                    {pos ? '+' : ''}{mover.dp?.toFixed(2)}%
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:        { flex:1, backgroundColor: Colors.bg },
  header:      { flexDirection:'row', alignItems:'center', gap: Spacing['3'], paddingHorizontal: Spacing['4'], paddingTop: Spacing['3'], paddingBottom: Spacing['2'] },
  backBtn:     { padding:2 },
  headerText:  { flex:1 },
  headerTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  headerSub:   { fontSize: Typography.xs, color: Colors.textSecondary, marginTop:1 },
  refreshBtn:  { padding:4 },
  tabBar:      { borderBottomWidth:1, borderBottomColor: Colors.border },
  tabBarContent: { paddingHorizontal: Spacing['4'], gap: Spacing['2'], paddingBottom: Spacing['2'] },
  tab:         { paddingHorizontal: Spacing['4'], paddingVertical:8, borderRadius: Radius.full, borderWidth:1, borderColor: Colors.border },
  tabActive:   { backgroundColor: Colors.accent, borderColor: Colors.accent },
  tabText:     { fontSize: Typography.sm, fontWeight: Typography.semibold, color: Colors.textSecondary },
  tabTextActive:{ color:'#fff' },
  scroll:      { paddingHorizontal: Spacing['4'], paddingTop: Spacing['4'] },

  // Overview
  tickerGrid:  { flexDirection:'row', flexWrap:'wrap', gap: Spacing['3'], marginBottom: Spacing['5'] },
  tickerCard:  { flex:1, minWidth:'28%', backgroundColor: Colors.bgCard, borderRadius: Radius.lg, padding: Spacing['4'], borderWidth:1, borderColor: Colors.border },
  tickerLabel: { fontSize:9, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase', letterSpacing:0.4, marginBottom:4 },
  tickerPrice: { fontSize: Typography.base, fontWeight: Typography.bold, color: Colors.textPrimary },
  tickerChange:{ fontSize: Typography.xs, fontWeight: Typography.medium, marginTop:2 },

  // News
  newsHeader:  { alignItems:'center', borderTopWidth:1, borderBottomWidth:1, borderColor: Colors.border, paddingVertical: Spacing['5'], marginBottom: Spacing['4'] },
  newsMast:    { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.textPrimary, letterSpacing:-0.5 },
  newsMastAmp: { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.accent },
  newsMastCo:  { fontSize: Typography['3xl'], fontWeight: Typography.black, color: Colors.textPrimary, letterSpacing:-0.5 },
  newsTagline: { fontSize: Typography.sm, color: Colors.textSecondary, fontStyle:'italic', marginTop:2 },
  newsDate:    { fontSize: Typography.xs, color: Colors.textMuted, marginTop: Spacing['2'], letterSpacing:0.5 },
  newsTab:     { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border },
  newsTabActive:{ backgroundColor: Colors.textPrimary, borderColor: Colors.textPrimary },
  newsTabText:  { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary },
  newsTabTextActive:{ color: Colors.bg },
  newsItem:    { borderTopWidth:1, borderTopColor: Colors.border, paddingVertical: Spacing['5'] },
  newsSource:  { fontSize:9, fontWeight: Typography.semibold, color: Colors.textMuted, letterSpacing:0.5, marginBottom:4 },
  newsHeadline:{ fontSize: Typography.md, fontWeight: Typography.bold, color: Colors.textPrimary, lineHeight:22 },
  newsSummary: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight:18, marginTop:4 },
  newsReadMore:{ fontSize: Typography.xs, color: Colors.accent, fontWeight: Typography.medium, marginTop:4 },

  // Heatmap
  sectionHeaderRow: { marginBottom: Spacing['3'] },
  sectionTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  sectionSub:   { fontSize: Typography.xs, color: Colors.textMuted, marginTop:2 },
  heatmapGrid: { flexDirection:'row', flexWrap:'wrap', gap:4, marginBottom: Spacing['4'] },
  heatTile:    { aspectRatio:1.2, borderRadius: Radius.md, padding: Spacing['2'], justifyContent:'space-between' },
  heatLabel:   { fontSize:9, fontWeight: Typography.semibold, color:'rgba(255,255,255,0.8)', lineHeight:12 },
  heatSymbol:  { fontSize:9, color:'rgba(255,255,255,0.5)' },
  heatPct:     { fontSize: Typography.sm, fontWeight: Typography.bold, color:'#fff' },
  heatLegend:  { flexDirection:'row', flexWrap:'wrap', gap:12, marginBottom: Spacing['4'] },
  legendItem:  { flexDirection:'row', alignItems:'center', gap:5 },
  legendDot:   { width:10, height:10, borderRadius:5 },
  legendLabel: { fontSize: Typography.xs, color: Colors.textSecondary },

  // Watchlist / Table shared
  addSymbolRow: { flexDirection:'row', alignItems:'center', gap: Spacing['3'], marginBottom: Spacing['4'] },
  input:        { backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing['3'], color: Colors.textPrimary, fontSize: Typography.base, fontFamily:'System' },
  addSymBtn:    { backgroundColor: Colors.accent, width:42, height:42, borderRadius: Radius.md, alignItems:'center', justifyContent:'center' },
  watchTable:   { backgroundColor: Colors.bgCard, borderRadius: Radius.lg, borderWidth:1, borderColor: Colors.border, overflow:'hidden', marginBottom: Spacing['4'] },
  watchHeader:  { flexDirection:'row', alignItems:'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'], borderBottomWidth:1, borderBottomColor: Colors.border },
  watchHeaderCell: { fontSize:9, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase', letterSpacing:0.5 },
  watchRow:     { flexDirection:'row', alignItems:'center', paddingHorizontal: Spacing['4'], paddingVertical: Spacing['3'] },
  watchSymbol:  { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  watchPrevClose:{ fontSize: Typography.xs, color: Colors.textMuted, marginTop:1 },
  watchPrice:   { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textPrimary },
  watchChange:  { },
  watchChangeTxt:{ fontSize: Typography.sm, fontWeight: Typography.semibold },
  watchRemoveBtn: { padding:4 },
  loadingWrap:  { paddingVertical: Spacing['8'], alignItems:'center' },
  emptyWrap:    { paddingVertical: Spacing['8'], alignItems:'center', gap: Spacing['3'] },
  emptyTxt:     { fontSize: Typography.sm, color: Colors.textMuted },

  // Chart
  chartSearchRow: { flexDirection:'row', alignItems:'center', gap: Spacing['3'], marginBottom: Spacing['3'] },
  chartSearchBtn: { backgroundColor: Colors.accent, width:42, height:42, borderRadius: Radius.md, alignItems:'center', justifyContent:'center' },
  chartQuote:   { flexDirection:'row', alignItems:'baseline', gap: Spacing['3'], marginBottom: Spacing['3'] },
  chartSymbolLbl:{ fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.textPrimary },
  chartPrice:   { fontSize: Typography.xl, fontWeight: Typography.bold, color: Colors.textPrimary },
  chartChangeTxt:{ fontSize: Typography.sm, fontWeight: Typography.semibold },
  rangeRow:     { flexDirection:'row', gap: Spacing['2'], marginBottom: Spacing['3'] },
  rangeBtn:     { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, borderWidth:1, borderColor: Colors.border },
  rangeBtnActive:{ backgroundColor: Colors.accent, borderColor: Colors.accent },
  rangeBtnTxt:  { fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary },
  rangeBtnTxtActive:{ color:'#fff' },
  chartWrap:    { backgroundColor: Colors.bgCard, borderRadius: Radius.lg, borderWidth:1, borderColor: Colors.border, overflow:'hidden', marginBottom: Spacing['3'], height:200, justifyContent:'center', alignItems:'center' },
  chartLoading: { flex:1, justifyContent:'center', alignItems:'center' },
  ohlcRow:      { flexDirection:'row', backgroundColor: Colors.bgCard, borderRadius: Radius.lg, borderWidth:1, borderColor: Colors.border, marginBottom: Spacing['4'] },
  ohlcCell:     { flex:1, padding: Spacing['3'], alignItems:'center' },
  ohlcLabel:    { fontSize:9, fontWeight: Typography.semibold, color: Colors.textMuted, textTransform:'uppercase' },
  ohlcVal:      { fontSize: Typography.sm, fontWeight: Typography.bold, color: Colors.textPrimary, marginTop:2 },

  // Screener
  screenerTab:  { paddingHorizontal: Spacing['3'], paddingVertical:6, borderRadius: Radius.full, backgroundColor: Colors.bgCard, borderWidth:1, borderColor: Colors.border },
  screenerTabActive:{ backgroundColor: Colors.accent, borderColor: Colors.accent },
  screenerTabTxt:{ fontSize: Typography.xs, fontWeight: Typography.semibold, color: Colors.textSecondary },
  screenerTabTxtActive:{ color:'#fff' },

  // Portfolio
  portfolioEmpty: { alignItems:'center', paddingVertical: Spacing['8'], gap: Spacing['3'] },
  portfolioEmptyIcon: { width:64, height:64, borderRadius:32, backgroundColor: Colors.bgCard, alignItems:'center', justifyContent:'center', borderWidth:1, borderColor: Colors.border },
  portfolioEmptyTitle: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textSecondary, textAlign:'center' },
  portfolioEmptySub: { fontSize: Typography.sm, color: Colors.textMuted, textAlign:'center', lineHeight:20, paddingHorizontal: Spacing['4'] },
  connectBtn:   { flexDirection:'row', alignItems:'center', gap:8, backgroundColor: Colors.accent, paddingHorizontal: Spacing['5'], paddingVertical: Spacing['3'], borderRadius: Radius.md },
  connectBtnTxt:{ fontSize: Typography.sm, fontWeight: Typography.semibold, color:'#fff' },
  portfolioHero:{ backgroundColor: Colors.bgCard, borderRadius: Radius.xl, padding: Spacing['5'], borderWidth:1, borderColor: Colors.borderLight, marginBottom: Spacing['4'] },
  portfolioHeroLabel:{ fontSize:10, fontWeight: Typography.semibold, color: Colors.textSecondary, textTransform:'uppercase', letterSpacing:0.6 },
  portfolioHeroVal:{ fontSize: Typography['3xl'], fontWeight: Typography.bold, color: Colors.textPrimary, letterSpacing:-0.5, marginTop:4 },
  portfolioAcctRow:{ flexDirection:'row', alignItems:'center', gap:12, padding: Spacing['4'] },
  portfolioAcctIcon:{ width:38, height:38, borderRadius:19, backgroundColor: Colors.accentGlow, alignItems:'center', justifyContent:'center' },
});
