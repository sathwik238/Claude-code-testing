import React, {
  useState, useEffect, useRef, useCallback, useMemo, useLayoutEffect
} from 'react'
import {
  LineChart, Line, AreaChart, Area, ResponsiveContainer, Tooltip
} from 'recharts'
import {
  Search, X, RefreshCw, TrendingUp, TrendingDown, ChevronUp, ChevronDown,
  Zap, BarChart2, Brain, Plus, Minus, AlertTriangle, CheckCircle,
  XCircle, ChevronRight, Activity, DollarSign, Star
} from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────
const CORS = 'https://corsproxy.io/?'
const YF_BASE = 'https://query1.finance.yahoo.com'
const CLAUDE_URL = 'https://api.anthropic.com/v1/messages'
const CLAUDE_MODEL = 'claude-sonnet-4-20250514'
const DEFAULT_TICKERS = ['AAPL','MSFT','NVDA','GOOGL','META','TSLA','JPM','BRK-B','SPY','QQQ']
const MARKET_TICKERS = ['SPY','QQQ','^VIX']
const REFRESH_MS = 60_000

// ─── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{background:#0a0c0f;color:#e2e8f0;font-family:'IBM Plex Sans',sans-serif;overflow:hidden}
.mono{font-family:'IBM Plex Mono',monospace}
.up{color:#00d97e}.down{color:#ff4d6a}.neutral{color:#94a3b8}.amber{color:#f5a623}
.mkt-bar{background:#080a0d;border-bottom:1px solid #1a2030;display:flex;align-items:center;padding:0 16px;height:34px;gap:0;overflow-x:auto;flex-shrink:0}
.mkt-item{display:flex;align-items:center;gap:7px;padding:0 16px;border-right:1px solid #1a2030;height:34px;white-space:nowrap;cursor:default}
.mkt-item:first-child{padding-left:0}
.mkt-label{font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.07em;font-weight:600}
.mkt-price{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:500}
.mkt-chg{font-family:'IBM Plex Mono',monospace;font-size:11px}
.mkt-pulse{width:6px;height:6px;border-radius:50%;background:#00d97e;margin-left:auto;animation:pulse 2s infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
.sentiment-chip{font-size:9px;padding:2px 6px;border-radius:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.app-shell{display:flex;flex-direction:column;height:100vh;overflow:hidden}
.app-body{display:flex;flex:1;overflow:hidden}
.left-pane{display:flex;flex-direction:column;flex:1;overflow:hidden;min-width:0}
.main-tabs{display:flex;border-bottom:1px solid #1a2030;flex-shrink:0;background:#080a0d}
.main-tab{padding:9px 18px;font-size:12px;cursor:pointer;color:#475569;border:none;background:none;border-bottom:2px solid transparent;transition:all .15s;font-family:'IBM Plex Sans',sans-serif;font-weight:500;display:flex;align-items:center;gap:6px}
.main-tab:hover{color:#94a3b8}
.main-tab.active{color:#e2e8f0;border-bottom-color:#3b82f6}
.toolbar{display:flex;align-items:center;gap:8px;padding:7px 12px;border-bottom:1px solid #1a2030;flex-shrink:0;background:#0a0c0f}
.filter-row{display:flex;align-items:center;gap:6px}
.filter-sel{background:#0f1117;border:1px solid #1e2430;color:#94a3b8;font-size:11px;padding:3px 7px;border-radius:3px;outline:none;cursor:pointer;font-family:'IBM Plex Sans',sans-serif}
.filter-sel:focus{border-color:#3b82f6}
.table-wrap{overflow:auto;flex:1}
.data-table{width:100%;border-collapse:collapse;font-size:12px}
.data-table th{background:#080a0d;color:#475569;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;padding:6px 10px;border-bottom:1px solid #1a2030;cursor:pointer;user-select:none;white-space:nowrap;position:sticky;top:0;z-index:2}
.data-table th:hover{color:#94a3b8}
.data-table td{padding:5px 10px;border-bottom:1px solid #0f1117;white-space:nowrap;vertical-align:middle}
.data-table tr:hover td{background:#0d111a}
.data-table tr.sel td{background:#0d1a2e}
.ticker-cell{font-family:'IBM Plex Mono',monospace;font-weight:600;font-size:12px;color:#60a5fa;cursor:pointer}
.ticker-cell:hover{color:#93c5fd;text-decoration:underline}
.name-cell{font-size:11px;color:#64748b;max-width:150px;overflow:hidden;text-overflow:ellipsis}
.price-cell{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:500}
.vol-cell{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#64748b}
.cap-badge{font-size:9px;padding:1px 5px;border-radius:3px;font-family:'IBM Plex Mono',monospace;font-weight:600;letter-spacing:.03em}
.cap-Mega{background:#1a2744;color:#60a5fa}.cap-Large{background:#1a2a1a;color:#4ade80}
.cap-Mid{background:#2a2a14;color:#facc15}.cap-Small{background:#2a1a14;color:#fb923c}.cap-Unknown{background:#1a1a1a;color:#64748b}
.rsi-num{font-family:'IBM Plex Mono',monospace;font-size:11px}
.rsi-bar{height:3px;border-radius:2px;margin-top:2px;min-width:32px}
.range-bar-wrap{min-width:70px}
.range-track{height:4px;background:#1e2430;border-radius:2px;position:relative;margin:4px 0}
.range-dot{width:7px;height:7px;border-radius:50%;background:#e2e8f0;position:absolute;top:-1.5px;transform:translateX(-50%)}
.range-labels{display:flex;justify-content:space-between;font-size:9px;color:#475569}
.sort-icon{display:inline-block;margin-left:3px;opacity:.5;vertical-align:middle}
th:hover .sort-icon{opacity:1}
.th-active .sort-icon{opacity:1;color:#60a5fa}
.search-wrap{position:relative;flex:1;max-width:300px}
.search-input{width:100%;background:#0f1117;border:1px solid #1e2430;border-radius:4px;padding:5px 10px 5px 30px;color:#e2e8f0;font-size:12px;outline:none;font-family:'IBM Plex Sans',sans-serif}
.search-input:focus{border-color:#3b82f6;box-shadow:0 0 0 2px #3b82f620}
.search-icon{position:absolute;left:8px;top:50%;transform:translateY(-50%);color:#475569;pointer-events:none}
.search-drop{position:absolute;top:calc(100% + 2px);left:0;right:0;background:#0f1117;border:1px solid #1e2430;border-radius:4px;z-index:50;box-shadow:0 8px 24px rgba(0,0,0,.8);max-height:280px;overflow-y:auto}
.search-item{padding:7px 12px;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:1px solid #13161d}
.search-item:last-child{border-bottom:none}
.search-item:hover{background:#1a2030}
.search-ticker{font-family:'IBM Plex Mono',monospace;font-weight:600;color:#60a5fa;font-size:12px}
.search-name{font-size:11px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.btn-primary{padding:5px 12px;background:#1a2744;border:1px solid #3b82f6;color:#7dd3fc;border-radius:4px;cursor:pointer;font-size:11px;font-family:'IBM Plex Sans',sans-serif;transition:all .15s;display:flex;align-items:center;gap:5px;white-space:nowrap}
.btn-primary:hover{background:#1e3460;border-color:#60a5fa}
.btn-ghost{padding:4px 9px;background:transparent;border:1px solid #1e2430;color:#64748b;border-radius:3px;cursor:pointer;font-size:11px;font-family:'IBM Plex Sans',sans-serif;transition:all .15s;display:flex;align-items:center;gap:4px}
.btn-ghost:hover{border-color:#475569;color:#94a3b8}
.btn-icon{background:none;border:none;cursor:pointer;color:#475569;padding:3px;border-radius:3px;display:flex;align-items:center;transition:all .15s}
.btn-icon:hover{color:#e2e8f0;background:#1a2030}
.btn-danger{background:none;border:none;cursor:pointer;color:#475569;padding:2px 4px;border-radius:2px;display:flex;align-items:center;font-size:11px;transition:color .15s}
.btn-danger:hover{color:#ff4d6a}
.mock-banner{background:#1a0d00;border-bottom:1px solid #f5a62340;padding:4px 16px;font-size:11px;color:#f5a623;display:flex;align-items:center;gap:6px;flex-shrink:0}
.deep-panel{position:fixed;right:0;top:34px;bottom:0;width:440px;background:#080b0f;border-left:1px solid #1a2030;overflow-y:auto;z-index:20;padding:0;transition:transform .25s ease;box-shadow:-8px 0 32px rgba(0,0,0,.7)}
.deep-panel.closed{transform:translateX(100%)}
.deep-header{padding:14px 16px;border-bottom:1px solid #1a2030;background:#0a0d12;position:sticky;top:0;z-index:2}
.stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;padding:12px 16px}
.stat-box{background:#0f1117;border:1px solid #1a2030;border-radius:4px;padding:9px 11px}
.stat-label{font-size:9px;color:#475569;text-transform:uppercase;letter-spacing:.06em;font-weight:600}
.stat-value{font-family:'IBM Plex Mono',monospace;font-size:14px;margin-top:3px;font-weight:500}
.section-title{font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.07em;font-weight:600;padding:10px 16px 6px;display:flex;align-items:center;gap:6px}
.health-list{padding:0 16px 8px}
.health-row{display:flex;align-items:center;justify-content:space-between;padding:5px 0;border-bottom:1px solid #0f1117;font-size:11px}
.health-row:last-child{border-bottom:none}
.health-label{color:#64748b;display:flex;align-items:center;gap:6px}
.health-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}
.health-val{font-family:'IBM Plex Mono',monospace;font-size:11px;font-weight:500}
.ai-section{padding:12px 16px}
.ai-card{background:#0f1117;border:1px solid #1a2030;border-radius:6px;padding:14px;margin-top:0}
.ai-thesis{font-size:12px;color:#cbd5e1;line-height:1.55;margin-bottom:12px}
.ai-bullets{list-style:none;display:flex;flex-direction:column;gap:5px;margin-bottom:10px}
.ai-bullet{font-size:11px;color:#94a3b8;display:flex;gap:6px;line-height:1.4}
.ai-bullet-icon{flex-shrink:0;margin-top:1px}
.verdict-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.verdict-badge{font-size:10px;padding:3px 8px;border-radius:3px;font-family:'IBM Plex Mono',monospace;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
.v-undervalued{background:#0d2010;color:#00d97e;border:1px solid #00d97e30}
.v-fair{background:#1a1500;color:#f5a623;border:1px solid #f5a62330}
.v-overvalued{background:#200d0d;color:#ff4d6a;border:1px solid #ff4d6a30}
.action-chip{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:12px;font-size:10px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.a-strong_buy{background:#0d2010;color:#00d97e}.a-buy{background:#0d1a12;color:#4ade80}
.a-hold{background:#1a1500;color:#f5a623}.a-sell{background:#1a0d0d;color:#fb923c}
.a-strong_sell{background:#200d0d;color:#ff4d6a}
.conf-wrap{margin-top:8px}
.conf-label{font-size:9px;color:#475569;letter-spacing:.05em;margin-bottom:3px}
.conf-track{height:4px;background:#1e2430;border-radius:2px}
.conf-fill{height:4px;border-radius:2px;background:linear-gradient(90deg,#7c3aed,#a78bfa)}
.conf-num{font-family:'IBM Plex Mono',monospace;font-size:10px;color:#a78bfa;margin-left:6px}
.ai-error{color:#ff4d6a;font-size:11px;padding:8px 0;display:flex;align-items:center;gap:6px}
.btn-ai{padding:7px 14px;background:#150d2e;border:1px solid #7c3aed;color:#a78bfa;border-radius:4px;cursor:pointer;font-size:12px;font-family:'IBM Plex Sans',sans-serif;transition:all .15s;display:flex;align-items:center;gap:6px;font-weight:500}
.btn-ai:hover{background:#1e1244;border-color:#a78bfa}
.btn-ai:disabled{opacity:.5;cursor:not-allowed}
.screen-tabs{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;border-bottom:1px solid #1a2030;flex-shrink:0}
.screen-tab{padding:5px 12px;font-size:11px;border-radius:3px;cursor:pointer;border:1px solid #1e2430;background:transparent;color:#64748b;font-family:'IBM Plex Sans',sans-serif;transition:all .15s;font-weight:500}
.screen-tab:hover{border-color:#3b82f6;color:#93c5fd}
.screen-tab.active{background:#1a2744;border-color:#3b82f6;color:#7dd3fc}
.screen-desc{font-size:11px;color:#64748b;padding:8px 14px;border-bottom:1px solid #1a2030;font-style:italic;flex-shrink:0}
.screen-results{overflow:auto;flex:1}
.no-results{padding:32px;text-align:center;color:#475569;font-size:12px}
.ai-screener-wrap{display:flex;flex-direction:column;gap:12px;padding:16px;flex:1;overflow:auto}
.ai-query-label{font-size:11px;color:#64748b;margin-bottom:4px}
.ai-textarea{width:100%;background:#0f1117;border:1px solid #1e2430;border-radius:4px;padding:10px 12px;color:#e2e8f0;font-size:12px;resize:none;outline:none;font-family:'IBM Plex Sans',sans-serif;line-height:1.5;min-height:80px}
.ai-textarea:focus{border-color:#7c3aed;box-shadow:0 0 0 2px #7c3aed20}
.ai-result-card{background:#0f1117;border:1px solid #1e2430;border-radius:5px;padding:11px 13px;display:flex;align-items:flex-start;gap:10px}
.ai-result-card:hover{border-color:#2d3a50}
.ai-result-ticker{font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:13px;color:#60a5fa;min-width:52px}
.ai-result-rationale{font-size:11px;color:#94a3b8;line-height:1.45;flex:1}
.score-badge{font-family:'IBM Plex Mono',monospace;font-size:10px;padding:2px 6px;border-radius:3px;background:#150d2e;color:#a78bfa;margin-left:auto;flex-shrink:0}
.interp-box{background:#0f1117;border:1px solid #1a2030;border-radius:4px;padding:9px 12px;font-size:11px;color:#64748b;font-style:italic}
.interp-label{font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:.05em;font-weight:600;margin-bottom:3px}
.skeleton{background:linear-gradient(90deg,#0f1117 25%,#151c27 50%,#0f1117 75%);background-size:800px 100%;animation:shimmer 1.5s infinite;border-radius:3px}
@keyframes shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}
.skeleton-row td{padding:7px 10px}
.loading-spin{animation:spin .8s linear infinite;display:inline-block}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
::-webkit-scrollbar{width:5px;height:5px}
::-webkit-scrollbar-track{background:#080a0d}
::-webkit-scrollbar-thumb{background:#1e2430;border-radius:3px}
::-webkit-scrollbar-thumb:hover{background:#2d3748}
.sparkline-wrap{display:flex;align-items:center}
.section-divider{height:1px;background:#1a2030;margin:0 16px}
.add-all-row{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;border-top:1px solid #1a2030}
.tag-row{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}
.risk-tag{font-size:10px;padding:2px 7px;border-radius:3px;background:#200d0d;color:#ff4d6a;border:1px solid #ff4d6a20}
.deep-price-big{font-family:'IBM Plex Mono',monospace;font-size:22px;font-weight:600}
.deep-chg{font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:500}
.recmd-chip{font-size:9px;padding:2px 6px;border-radius:3px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-family:'IBM Plex Mono',monospace}
`

function StyleInjector() {
  useLayoutEffect(() => {
    const el = document.createElement('style')
    el.textContent = CSS
    document.head.appendChild(el)
    return () => { document.head.removeChild(el) }
  }, [])
  return null
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function fmt(n, d = 2) {
  if (n == null || isNaN(n)) return '—'
  return Number(n).toFixed(d)
}
function fmtPct(n, d = 2) {
  if (n == null || isNaN(n)) return '—'
  const sign = n >= 0 ? '+' : ''
  return `${sign}${Number(n).toFixed(d)}%`
}
function fmtLarge(n) {
  if (n == null || isNaN(n)) return '—'
  if (n >= 1e12) return `$${(n / 1e12).toFixed(2)}T`
  if (n >= 1e9)  return `$${(n / 1e9).toFixed(1)}B`
  if (n >= 1e6)  return `$${(n / 1e6).toFixed(1)}M`
  return `$${Number(n).toLocaleString()}`
}
function fmtVol(n) {
  if (n == null || isNaN(n)) return '—'
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}K`
  return String(n)
}
function getCapTier(cap) {
  if (!cap) return 'Unknown'
  if (cap >= 200e9) return 'Mega'
  if (cap >= 10e9)  return 'Large'
  if (cap >= 2e9)   return 'Mid'
  return 'Small'
}
function calculateRSI(closes, period = 14) {
  if (!closes || closes.length < period + 1) return null
  const tail = closes.slice(-(period + 15)).filter(v => v != null && !isNaN(v))
  if (tail.length < period + 1) return null
  const changes = []
  for (let i = 1; i < tail.length; i++) changes.push(tail[i] - tail[i - 1])
  let avgGain = 0, avgLoss = 0
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i]
    else avgLoss += Math.abs(changes[i])
  }
  avgGain /= period; avgLoss /= period
  for (let i = period; i < changes.length; i++) {
    const g = changes[i] > 0 ? changes[i] : 0
    const l = changes[i] < 0 ? Math.abs(changes[i]) : 0
    avgGain = (avgGain * (period - 1) + g) / period
    avgLoss = (avgLoss * (period - 1) + l) / period
  }
  if (avgLoss === 0) return 100
  return Math.round(100 - 100 / (1 + avgGain / avgLoss))
}
function deriveSentiment(vix) {
  if (vix == null) return { label: 'Unknown', cls: 'neutral' }
  if (vix < 12)  return { label: 'Extreme Greed', cls: 'up' }
  if (vix < 18)  return { label: 'Bullish', cls: 'up' }
  if (vix < 24)  return { label: 'Cautious', cls: 'amber' }
  if (vix < 32)  return { label: 'Fearful', cls: 'down' }
  return { label: 'Extreme Fear', cls: 'down' }
}
function delay(ms) { return new Promise(r => setTimeout(r, ms)) }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

// ─── Fetch Helpers ────────────────────────────────────────────────────────────
const cache = new Map()
const CACHE_TTL = { quote: 5 * 60_000, fundamentals: 30 * 60_000 }

async function safeFetch(url, retries = 2) {
  const proxied = `${CORS}${encodeURIComponent(url)}`
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(proxied, { signal: AbortSignal.timeout(8000) })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return await res.json()
    } catch (e) {
      if (attempt === retries) return null
      await delay(1000 * (attempt + 1))
    }
  }
  return null
}

async function cachedFetch(key, url, ttl) {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.ts < ttl) return hit.data
  const data = await safeFetch(url)
  if (data) cache.set(key, { data, ts: Date.now() })
  return data
}

// ─── Yahoo Finance Parsers ────────────────────────────────────────────────────
function parseQuote(json, ticker) {
  try {
    const result = json?.chart?.result?.[0]
    if (!result) return null
    const meta   = result.meta ?? {}
    const quotes = result.indicators?.quote?.[0] ?? {}
    const adj    = result.indicators?.adjclose?.[0]?.adjclose
    const closes = (adj || quotes.close || []).filter(v => v != null && !isNaN(v))
    const volumes = (quotes.volume || []).filter(v => v != null)
    const price    = meta.regularMarketPrice ?? closes.at(-1)
    const prev     = meta.chartPreviousClose ?? meta.previousClose ?? closes.at(-2)
    const change   = price - prev
    const changePct = prev ? (change / prev) * 100 : 0
    const high52w  = meta.fiftyTwoWeekHigh
    const low52w   = meta.fiftyTwoWeekLow
    const high52wPct = high52w ? ((price - high52w) / high52w) * 100 : null
    const volume   = volumes.at(-1) ?? meta.regularMarketVolume
    const rsi      = calculateRSI(closes)
    return {
      ticker,
      name:       meta.longName ?? meta.shortName ?? ticker,
      price,
      change,
      changePct,
      volume,
      high52w,
      low52w,
      high52wPct,
      currency:   meta.currency ?? 'USD',
      sparkline:  closes.slice(-20),
      closes,
      rsi,
      // placeholders filled by fundamentals pass
      marketCap: null, sector: '', capTier: 'Unknown',
      pe: null, forwardPE: null, priceToBook: null, eps: null,
      beta: null, dividendYield: null, debtToEquity: null,
      currentRatio: null, returnOnEquity: null, revenueGrowth: null,
      grossMargins: null, operatingMargins: null, freeCashflow: null,
      targetMeanPrice: null, recommendationKey: null,
      sharesOutstanding: null
    }
  } catch { return null }
}

function parseFundamentals(json, base) {
  try {
    const r = json?.quoteSummary?.result?.[0]
    if (!r) return base
    const fd = r.financialData       ?? {}
    const ks = r.defaultKeyStatistics ?? {}
    const sd = r.summaryDetail        ?? {}
    const pr = r.price                ?? {}
    const raw = obj => obj?.raw ?? null
    const marketCap = raw(pr.marketCap) ?? raw(sd.marketCap)
    return {
      ...base,
      marketCap,
      sector:     pr.sector ?? sd.sector ?? '',
      capTier:    getCapTier(marketCap),
      pe:         raw(ks.trailingPE) ?? raw(sd.trailingPE),
      forwardPE:  raw(ks.forwardPE),
      priceToBook:raw(ks.priceToBook),
      eps:        raw(ks.trailingEps),
      beta:       raw(ks.beta),
      sharesOutstanding: raw(ks.sharesOutstanding),
      dividendYield:     raw(sd.dividendYield),
      debtToEquity:      raw(fd.debtToEquity),
      currentRatio:      raw(fd.currentRatio),
      returnOnEquity:    raw(fd.returnOnEquity),
      revenueGrowth:     raw(fd.revenueGrowth),
      grossMargins:      raw(fd.grossMargins),
      operatingMargins:  raw(fd.operatingMargins),
      freeCashflow:      raw(fd.freeCashflow),
      targetMeanPrice:   raw(fd.targetMeanPrice),
      recommendationKey: fd.recommendationKey ?? null,
    }
  } catch { return base }
}

function parseSearch(json) {
  try {
    return (json?.quotes ?? [])
      .filter(q => ['EQUITY','ETF','INDEX'].includes(q.quoteType))
      .slice(0, 8)
      .map(q => ({
        ticker:   q.symbol,
        name:     q.longname ?? q.shortname ?? q.symbol,
        exchange: q.exchDisp ?? q.exchange ?? '',
        type:     q.quoteType
      }))
  } catch { return [] }
}

// ─── Claude API ───────────────────────────────────────────────────────────────
async function callClaude(system, userMsg, maxTokens = 1200) {
  const res = await fetch(CLAUDE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: userMsg }]
    })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err?.error?.message ?? `API error ${res.status}`)
  }
  const data = await res.json()
  const text = data.content?.[0]?.text ?? ''
  return text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/g, '').trim()
}

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_STOCKS = [
  { ticker:'AAPL', name:'Apple Inc.', price:189.84, change:2.31, changePct:1.23, volume:54200000, marketCap:2920000000000, pe:29.4, forwardPE:26.1, high52w:199.62, low52w:164.08, high52wPct:-4.9, sector:'Technology', capTier:'Mega', beta:1.24, rsi:58, dividendYield:0.005, debtToEquity:1.45, currentRatio:0.99, returnOnEquity:1.47, revenueGrowth:0.022, grossMargins:0.454, operatingMargins:0.302, freeCashflow:99584000000, priceToBook:44.1, eps:6.43, targetMeanPrice:210.0, recommendationKey:'buy', sharesOutstanding:15390000000, sparkline:[183.2,184.1,182.5,185.0,186.3,185.8,187.2,186.9,188.4,187.1,188.8,189.0,188.2,190.1,189.5,191.2,190.8,189.3,188.1,189.84], closes:[183.2,184.1,182.5,185.0,186.3,185.8,187.2,186.9,188.4,187.1,188.8,189.0,188.2,190.1,189.5,191.2,190.8,189.3,188.1,189.84] },
  { ticker:'MSFT', name:'Microsoft Corporation', price:415.32, change:-1.45, changePct:-0.35, volume:18400000, marketCap:3090000000000, pe:36.2, forwardPE:30.5, high52w:468.35, low52w:362.90, high52wPct:-11.3, sector:'Technology', capTier:'Mega', beta:0.90, rsi:46, dividendYield:0.007, debtToEquity:0.35, currentRatio:1.77, returnOnEquity:0.38, revenueGrowth:0.16, grossMargins:0.699, operatingMargins:0.448, freeCashflow:74071000000, priceToBook:12.8, eps:11.45, targetMeanPrice:480.0, recommendationKey:'buy', sharesOutstanding:7430000000, sparkline:[420.1,418.3,422.0,419.5,417.8,416.2,418.9,417.4,415.8,416.6,414.2,413.8,415.1,416.4,414.9,413.2,415.6,416.8,414.1,415.32], closes:[420.1,418.3,422.0,419.5,417.8,416.2,418.9,417.4,415.8,416.6,414.2,413.8,415.1,416.4,414.9,413.2,415.6,416.8,414.1,415.32] },
  { ticker:'NVDA', name:'NVIDIA Corporation', price:875.40, change:18.60, changePct:2.17, volume:42100000, marketCap:2160000000000, pe:68.4, forwardPE:35.2, high52w:974.00, low52w:435.09, high52wPct:-10.1, sector:'Technology', capTier:'Mega', beta:1.68, rsi:62, dividendYield:0.0002, debtToEquity:0.42, currentRatio:4.17, returnOnEquity:1.23, revenueGrowth:1.22, grossMargins:0.726, operatingMargins:0.549, freeCashflow:27021000000, priceToBook:36.2, eps:12.79, targetMeanPrice:1050.0, recommendationKey:'strongBuy', sharesOutstanding:2460000000, sparkline:[820.1,835.5,828.9,841.2,855.6,849.3,858.7,862.1,856.4,860.9,865.3,858.8,862.5,868.9,872.4,866.1,870.8,874.2,869.5,875.40], closes:[820.1,835.5,828.9,841.2,855.6,849.3,858.7,862.1,856.4,860.9,865.3,858.8,862.5,868.9,872.4,866.1,870.8,874.2,869.5,875.40] },
  { ticker:'GOOGL', name:'Alphabet Inc.', price:171.96, change:0.84, changePct:0.49, volume:22800000, marketCap:2120000000000, pe:23.1, forwardPE:20.4, high52w:193.31, low52w:140.53, high52wPct:-11.0, sector:'Communication Services', capTier:'Mega', beta:1.05, rsi:52, dividendYield:0, debtToEquity:0.07, currentRatio:2.08, returnOnEquity:0.32, revenueGrowth:0.14, grossMargins:0.566, operatingMargins:0.316, freeCashflow:60789000000, priceToBook:6.8, eps:7.44, targetMeanPrice:210.0, recommendationKey:'buy', sharesOutstanding:12260000000, sparkline:[168.2,169.8,167.4,170.3,172.1,170.8,171.5,170.2,172.8,173.4,171.9,170.6,172.3,171.7,170.4,172.9,171.1,172.6,171.3,171.96], closes:[168.2,169.8,167.4,170.3,172.1,170.8,171.5,170.2,172.8,173.4,171.9,170.6,172.3,171.7,170.4,172.9,171.1,172.6,171.3,171.96] },
  { ticker:'META', name:'Meta Platforms Inc.', price:512.17, change:8.34, changePct:1.66, volume:16300000, marketCap:1300000000000, pe:25.8, forwardPE:22.1, high52w:589.49, low52w:345.50, high52wPct:-13.1, sector:'Communication Services', capTier:'Mega', beta:1.22, rsi:59, dividendYield:0, debtToEquity:0.28, currentRatio:2.73, returnOnEquity:0.38, revenueGrowth:0.21, grossMargins:0.810, operatingMargins:0.419, freeCashflow:43000000000, priceToBook:7.9, eps:19.83, targetMeanPrice:590.0, recommendationKey:'buy', sharesOutstanding:2540000000, sparkline:[490.2,494.8,492.1,498.3,501.5,497.8,502.4,506.9,503.1,507.8,505.4,509.2,506.8,510.4,508.9,512.3,509.7,513.8,511.2,512.17], closes:[490.2,494.8,492.1,498.3,501.5,497.8,502.4,506.9,503.1,507.8,505.4,509.2,506.8,510.4,508.9,512.3,509.7,513.8,511.2,512.17] },
  { ticker:'TSLA', name:'Tesla Inc.', price:248.50, change:-4.20, changePct:-1.66, volume:98400000, marketCap:793000000000, pe:64.2, forwardPE:52.0, high52w:299.29, low52w:138.80, high52wPct:-16.9, sector:'Consumer Cyclical', capTier:'Mega', beta:2.31, rsi:44, dividendYield:0, debtToEquity:0.19, currentRatio:1.84, returnOnEquity:0.115, revenueGrowth:0.009, grossMargins:0.178, operatingMargins:0.084, freeCashflow:2477000000, priceToBook:10.1, eps:3.87, targetMeanPrice:230.0, recommendationKey:'hold', sharesOutstanding:3188000000, sparkline:[265.3,260.1,258.8,255.4,262.1,258.9,254.3,258.7,255.9,252.4,256.8,253.2,249.8,253.4,250.1,246.8,250.4,252.9,249.3,248.50], closes:[265.3,260.1,258.8,255.4,262.1,258.9,254.3,258.7,255.9,252.4,256.8,253.2,249.8,253.4,250.1,246.8,250.4,252.9,249.3,248.50] },
  { ticker:'JPM', name:'JPMorgan Chase & Co.', price:204.84, change:1.12, changePct:0.55, volume:9800000, marketCap:595000000000, pe:12.3, forwardPE:12.8, high52w:220.82, low52w:165.30, high52wPct:-7.2, sector:'Financial Services', capTier:'Mega', beta:1.14, rsi:55, dividendYield:0.023, debtToEquity:null, currentRatio:null, returnOnEquity:0.17, revenueGrowth:0.18, grossMargins:null, operatingMargins:null, freeCashflow:null, priceToBook:2.0, eps:16.69, targetMeanPrice:225.0, recommendationKey:'buy', sharesOutstanding:2880000000, sparkline:[200.2,201.8,199.4,202.3,203.1,201.8,203.5,202.9,204.1,203.4,204.8,203.2,205.1,204.4,203.8,205.2,204.6,205.8,204.1,204.84], closes:[200.2,201.8,199.4,202.3,203.1,201.8,203.5,202.9,204.1,203.4,204.8,203.2,205.1,204.4,203.8,205.2,204.6,205.8,204.1,204.84] },
  { ticker:'BRK-B', name:'Berkshire Hathaway Inc.', price:403.60, change:2.40, changePct:0.60, volume:3200000, marketCap:889000000000, pe:21.8, forwardPE:null, high52w:411.19, low52w:330.07, high52wPct:-1.8, sector:'Financial Services', capTier:'Mega', beta:0.87, rsi:68, dividendYield:0, debtToEquity:null, currentRatio:null, returnOnEquity:0.14, revenueGrowth:0.04, grossMargins:null, operatingMargins:null, freeCashflow:null, priceToBook:1.5, eps:18.52, targetMeanPrice:420.0, recommendationKey:'buy', sharesOutstanding:2193000000, sparkline:[399.1,400.4,398.8,401.2,402.4,401.0,402.8,401.5,403.1,402.4,404.0,402.8,403.5,402.9,404.2,403.6,404.8,403.2,404.5,403.60], closes:[399.1,400.4,398.8,401.2,402.4,401.0,402.8,401.5,403.1,402.4,404.0,402.8,403.5,402.9,404.2,403.6,404.8,403.2,404.5,403.60] },
  { ticker:'SPY', name:'SPDR S&P 500 ETF Trust', price:528.14, change:3.84, changePct:0.73, volume:68400000, marketCap:null, pe:23.8, forwardPE:null, high52w:613.23, low52w:480.39, high52wPct:-13.9, sector:'ETF', capTier:'Mega', beta:1.0, rsi:51, dividendYield:0.013, debtToEquity:null, currentRatio:null, returnOnEquity:null, revenueGrowth:null, grossMargins:null, operatingMargins:null, freeCashflow:null, priceToBook:null, eps:null, targetMeanPrice:null, recommendationKey:null, sharesOutstanding:null, sparkline:[510.2,514.8,511.4,516.3,519.1,515.8,520.4,518.9,522.1,519.4,523.8,521.2,524.9,522.4,525.8,523.1,526.4,524.9,527.2,528.14], closes:[510.2,514.8,511.4,516.3,519.1,515.8,520.4,518.9,522.1,519.4,523.8,521.2,524.9,522.4,525.8,523.1,526.4,524.9,527.2,528.14] },
  { ticker:'QQQ', name:'Invesco QQQ Trust', price:449.22, change:4.12, changePct:0.93, volume:42700000, marketCap:null, pe:31.4, forwardPE:null, high52w:540.81, low52w:398.22, high52wPct:-16.9, sector:'ETF', capTier:'Mega', beta:1.15, rsi:50, dividendYield:0.005, debtToEquity:null, currentRatio:null, returnOnEquity:null, revenueGrowth:null, grossMargins:null, operatingMargins:null, freeCashflow:null, priceToBook:null, eps:null, targetMeanPrice:null, recommendationKey:null, sharesOutstanding:null, sparkline:[430.1,433.8,429.4,435.2,438.9,434.1,439.8,437.2,441.5,438.9,443.2,440.8,444.6,441.9,445.3,442.7,446.1,443.8,447.4,449.22], closes:[430.1,433.8,429.4,435.2,438.9,434.1,439.8,437.2,441.5,438.9,443.2,440.8,444.6,441.9,445.3,442.7,446.1,443.8,447.4,449.22] },
]
const MOCK_MARKET = { spy:{price:528.14,changePct:0.73}, qqq:{price:449.22,changePct:0.93}, vix:{price:16.42,changePct:-3.21} }

// ─── Screening Definitions ────────────────────────────────────────────────────
const SCREENS = {
  Momentum: {
    label: 'Momentum', icon: '⚡',
    desc: 'Positive price trend, RSI 50–75, within 10% of 52W high, above-avg volume.',
    filter: s => s.changePct > 0 && s.rsi >= 50 && s.rsi <= 75 && (s.high52wPct ?? -100) >= -10,
    sort: (a, b) => b.changePct - a.changePct,
    cols: ['ticker','price','changePct','rsi','high52wPct','volume']
  },
  Value: {
    label: 'Value', icon: '💎',
    desc: 'P/E < 20, P/B < 2.5, positive free cash flow.',
    filter: s => s.pe > 0 && s.pe < 20 && s.priceToBook > 0 && s.priceToBook < 2.5 && s.freeCashflow > 0,
    sort: (a, b) => a.pe - b.pe,
    cols: ['ticker','price','pe','forwardPE','priceToBook','freeCashflow']
  },
  Growth: {
    label: 'Growth', icon: '🚀',
    desc: 'Revenue growth > 10% YoY, ROE > 15%.',
    filter: s => s.revenueGrowth > 0.10 && s.returnOnEquity > 0.15,
    sort: (a, b) => b.revenueGrowth - a.revenueGrowth,
    cols: ['ticker','price','revenueGrowth','returnOnEquity','grossMargins','pe']
  },
  OversoldBounce: {
    label: 'Oversold', icon: '📉',
    desc: 'RSI < 40, price >20% off 52W high, potential early reversal.',
    filter: s => s.rsi != null && s.rsi < 40 && (s.high52wPct ?? 0) < -20 && s.changePct > -3,
    sort: (a, b) => a.rsi - b.rsi,
    cols: ['ticker','price','changePct','rsi','high52wPct','volume']
  },
  Quality: {
    label: 'Quality', icon: '🏆',
    desc: 'High ROE > 15%, low debt (D/E < 1), healthy current ratio > 1.2.',
    filter: s => s.returnOnEquity > 0.15 && (s.debtToEquity ?? 999) < 1.0 && (s.currentRatio ?? 0) > 1.2,
    sort: (a, b) => b.returnOnEquity - a.returnOnEquity,
    cols: ['ticker','price','returnOnEquity','debtToEquity','currentRatio','grossMargins']
  }
}

// ─── Fetch Functions ──────────────────────────────────────────────────────────
async function fetchQuoteData(ticker) {
  const url = `${YF_BASE}/v8/finance/chart/${ticker}?interval=1d&range=3mo`
  const json = await cachedFetch(`quote:${ticker}`, url, CACHE_TTL.quote)
  if (!json) return null
  return parseQuote(json, ticker)
}

async function fetchFundamentals(ticker, base) {
  const url = `${YF_BASE}/v10/finance/quoteSummary/${ticker}?modules=financialData,defaultKeyStatistics,summaryDetail,price`
  const json = await cachedFetch(`fund:${ticker}`, url, CACHE_TTL.fundamentals)
  if (!json) return base
  return parseFundamentals(json, base)
}

async function fetchSearch(query) {
  const url = `${YF_BASE}/v1/finance/search?q=${encodeURIComponent(query)}&quotesCount=8&newsCount=0`
  const json = await safeFetch(url)
  return json ? parseSearch(json) : []
}

async function fetchInBatches(tickers, fn, batchSize = 3) {
  const results = []
  for (let i = 0; i < tickers.length; i += batchSize) {
    const batch = tickers.slice(i, i + batchSize)
    const res = await Promise.allSettled(batch.map(fn))
    results.push(...res.map(r => r.status === 'fulfilled' ? r.value : null))
    if (i + batchSize < tickers.length) await delay(250)
  }
  return results
}

// ─── UI Sub-components ────────────────────────────────────────────────────────
function SparklineCell({ data, positive }) {
  if (!data || data.length < 2) return <span className="vol-cell">—</span>
  const color = positive ? '#00d97e' : '#ff4d6a'
  const pts = data.map((v, i) => ({ i, v }))
  return (
    <div className="sparkline-wrap">
      <LineChart width={72} height={26} data={pts}>
        <Line type="monotone" dataKey="v" stroke={color} strokeWidth={1.5}
              dot={false} isAnimationActive={false} />
      </LineChart>
    </div>
  )
}

function ChangeCell({ val }) {
  if (val == null || isNaN(val)) return <span className="neutral">—</span>
  const cls = val > 0 ? 'up' : val < 0 ? 'down' : 'neutral'
  return <span className={`mono ${cls}`}>{fmtPct(val)}</span>
}

function CapBadge({ tier }) {
  return <span className={`cap-badge cap-${tier}`}>{tier}</span>
}

function RsiCell({ rsi }) {
  if (rsi == null) return <span className="neutral">—</span>
  const cls = rsi < 30 ? 'up' : rsi > 70 ? 'down' : 'neutral'
  const barCls = rsi < 30 ? '#00d97e' : rsi > 70 ? '#ff4d6a' : '#64748b'
  return (
    <div>
      <span className={`rsi-num ${cls}`}>{rsi}</span>
      <div className="rsi-bar" style={{ background: barCls, width: `${clamp(rsi, 0, 100)}%` }} />
    </div>
  )
}

function RangeBar({ low, high, current }) {
  if (low == null || high == null || current == null || high === low) return <span className="neutral">—</span>
  const pct = clamp(((current - low) / (high - low)) * 100, 0, 100)
  return (
    <div className="range-bar-wrap">
      <div className="range-track">
        <div className="range-dot" style={{ left: `${pct}%` }} />
      </div>
      <div className="range-labels">
        <span>{fmt(low, 0)}</span>
        <span>{fmt(high, 0)}</span>
      </div>
    </div>
  )
}

function SortIcon({ col, sortConfig }) {
  if (sortConfig.key !== col) return <span className="sort-icon"><ChevronUp size={9} /></span>
  return <span className="sort-icon">{sortConfig.dir === 'asc' ? <ChevronUp size={9} /> : <ChevronDown size={9} />}</span>
}

function SkeletonRows({ n = 10 }) {
  return Array.from({ length: n }).map((_, i) => (
    <tr key={i} className="skeleton-row">
      {[60, 120, 70, 60, 70, 80, 55, 55, 60, 80].map((w, j) => (
        <td key={j}><div className="skeleton" style={{ height: 12, width: w }} /></td>
      ))}
    </tr>
  ))
}

function LoadingSpinner({ size = 14 }) {
  return <span className="loading-spin" style={{ display:'inline-flex' }}><RefreshCw size={size} /></span>
}

function StatBox({ label, value, cls = '' }) {
  return (
    <div className="stat-box">
      <div className="stat-label">{label}</div>
      <div className={`stat-value ${cls}`}>{value ?? '—'}</div>
    </div>
  )
}

function HealthRow({ label, value, status }) {
  const dotColor = status === 'good' ? '#00d97e' : status === 'warn' ? '#f5a623' : '#ff4d6a'
  const valCls = status === 'good' ? 'up' : status === 'warn' ? 'amber' : 'down'
  return (
    <div className="health-row">
      <span className="health-label">
        <span className="health-dot" style={{ background: dotColor }} />
        {label}
      </span>
      <span className={`health-val ${valCls}`}>{value}</span>
    </div>
  )
}

function RecommendationChip({ key: rk }) {
  if (!rk) return null
  const map = {
    strongBuy:  { label: 'Strong Buy',  bg: '#0d2010', color: '#00d97e' },
    buy:        { label: 'Buy',         bg: '#0d1a12', color: '#4ade80' },
    hold:       { label: 'Hold',        bg: '#1a1500', color: '#f5a623' },
    sell:       { label: 'Sell',        bg: '#1a0d0d', color: '#fb923c' },
    strongSell: { label: 'Strong Sell', bg: '#200d0d', color: '#ff4d6a' },
  }
  const s = map[rk] ?? { label: rk, bg: '#1a1a1a', color: '#94a3b8' }
  return <span className="recmd-chip" style={{ background: s.bg, color: s.color, border: `1px solid ${s.color}30` }}>{s.label}</span>
}

// ─── Market Bar ───────────────────────────────────────────────────────────────
function MarketBar({ data, refreshing }) {
  const { spy, qqq, vix } = data
  const sentiment = deriveSentiment(vix?.price)
  const sentimentBg = sentiment.cls === 'up' ? '#0d2010' : sentiment.cls === 'down' ? '#200d0d' : '#1a1500'
  const sentimentColor = sentiment.cls === 'up' ? '#00d97e' : sentiment.cls === 'down' ? '#ff4d6a' : '#f5a623'

  function MktItem({ label, price, changePct }) {
    const cls = changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'neutral'
    return (
      <div className="mkt-item">
        <span className="mkt-label">{label}</span>
        <span className={`mkt-price ${cls}`}>{price != null ? fmt(price, label === '^VIX' || label === 'VIX' ? 2 : 2) : '—'}</span>
        <span className={`mkt-chg ${cls}`}>{fmtPct(changePct)}</span>
      </div>
    )
  }

  return (
    <div className="mkt-bar">
      <MktItem label="SPY" price={spy?.price} changePct={spy?.changePct} />
      <MktItem label="QQQ" price={qqq?.price} changePct={qqq?.changePct} />
      <MktItem label="VIX" price={vix?.price} changePct={vix?.changePct} />
      <div className="mkt-item" style={{ borderRight: 'none' }}>
        <span className="mkt-label">Sentiment</span>
        <span className="sentiment-chip" style={{ background: sentimentBg, color: sentimentColor, border: `1px solid ${sentimentColor}30` }}>
          {sentiment.label}
        </span>
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8, paddingRight: 4 }}>
        {refreshing
          ? <span style={{ color:'#475569', fontSize:10, display:'flex', alignItems:'center', gap:4 }}><LoadingSpinner size={10} /><span>REFRESHING</span></span>
          : <span className="mkt-pulse" title="Live data" />
        }
      </div>
    </div>
  )
}

// ─── Watchlist Table ──────────────────────────────────────────────────────────
const COLS = [
  { key:'ticker',      label:'Ticker',    width:70,  numeric:false },
  { key:'name',        label:'Name',      width:140, numeric:false },
  { key:'price',       label:'Price',     width:80,  numeric:true  },
  { key:'changePct',   label:'Chg %',     width:70,  numeric:true  },
  { key:'volume',      label:'Volume',    width:80,  numeric:true  },
  { key:'marketCap',   label:'Mkt Cap',   width:90,  numeric:true  },
  { key:'pe',          label:'P/E',       width:55,  numeric:true  },
  { key:'high52wPct',  label:'52W%',      width:65,  numeric:true  },
  { key:'rsi',         label:'RSI',       width:65,  numeric:true  },
  { key:'sector',      label:'Sector',    width:120, numeric:false },
]

function WatchlistTable({ stocks, loading, sortConfig, onSort, onTickerClick, onRemove, selectedTicker }) {
  function renderCell(s, col) {
    switch (col.key) {
      case 'ticker':     return <td key={col.key}><span className="ticker-cell" onClick={() => onTickerClick(s.ticker)}>{s.ticker}</span></td>
      case 'name':       return <td key={col.key}><span className="name-cell" title={s.name}>{s.name}</span></td>
      case 'price':      return <td key={col.key}><span className="price-cell">{s.price != null ? `$${fmt(s.price)}` : '—'}</span></td>
      case 'changePct':  return <td key={col.key}><ChangeCell val={s.changePct} /></td>
      case 'volume':     return <td key={col.key}><span className="vol-cell">{fmtVol(s.volume)}</span></td>
      case 'marketCap':  return <td key={col.key}><span className="vol-cell">{fmtLarge(s.marketCap)}</span></td>
      case 'pe':         return <td key={col.key}><span className="mono neutral">{s.pe != null && s.pe > 0 ? fmt(s.pe, 1) : '—'}</span></td>
      case 'high52wPct': return <td key={col.key}><ChangeCell val={s.high52wPct} /></td>
      case 'rsi':        return <td key={col.key}><RsiCell rsi={s.rsi} /></td>
      case 'sector':     return <td key={col.key}><span style={{fontSize:11,color:'#64748b'}}>{s.sector || '—'}</span></td>
      default:           return <td key={col.key}>—</td>
    }
  }

  return (
    <table className="data-table">
      <thead>
        <tr>
          {COLS.map(col => (
            <th key={col.key}
                className={sortConfig.key === col.key ? 'th-active' : ''}
                onClick={() => onSort(col.key)}
                style={{ textAlign: col.numeric ? 'right' : 'left', cursor:'pointer' }}>
              {col.label}<SortIcon col={col.key} sortConfig={sortConfig} />
            </th>
          ))}
          <th style={{ width: 28 }} />
        </tr>
      </thead>
      <tbody>
        {loading ? <SkeletonRows n={10} /> : stocks.map(s => (
          <tr key={s.ticker} className={selectedTicker === s.ticker ? 'sel' : ''}>
            {COLS.map(col => renderCell(s, col))}
            <td>
              <button className="btn-danger" onClick={() => onRemove(s.ticker)} title="Remove">
                <X size={11} />
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ─── Screener Panel ───────────────────────────────────────────────────────────
function ScreenerPanel({ stockData }) {
  const [activeScreen, setActiveScreen] = useState('Momentum')
  const screen = SCREENS[activeScreen]

  const results = useMemo(() => {
    const stocks = Array.from(stockData.values()).filter(s => s.price > 0)
    return stocks.filter(screen.filter).sort(screen.sort).map((s, i) => ({ ...s, rank: i + 1 }))
  }, [stockData, activeScreen])

  const SCREEN_COLS = {
    ticker:          { label:'Ticker',      render: s => <span className="ticker-cell" style={{cursor:'default'}}>{s.ticker}</span> },
    price:           { label:'Price',       render: s => <span className="price-cell">{`$${fmt(s.price)}`}</span> },
    changePct:       { label:'Chg %',       render: s => <ChangeCell val={s.changePct} /> },
    rsi:             { label:'RSI',         render: s => <RsiCell rsi={s.rsi} /> },
    high52wPct:      { label:'52W%',        render: s => <ChangeCell val={s.high52wPct} /> },
    volume:          { label:'Volume',      render: s => <span className="vol-cell">{fmtVol(s.volume)}</span> },
    pe:              { label:'P/E',         render: s => <span className="mono neutral">{s.pe != null && s.pe > 0 ? fmt(s.pe,1) : '—'}</span> },
    forwardPE:       { label:'Fwd P/E',     render: s => <span className="mono neutral">{s.forwardPE != null ? fmt(s.forwardPE,1) : '—'}</span> },
    priceToBook:     { label:'P/B',         render: s => <span className="mono neutral">{s.priceToBook != null ? fmt(s.priceToBook,1) : '—'}</span> },
    freeCashflow:    { label:'FCF',         render: s => <span className="vol-cell">{fmtLarge(s.freeCashflow)}</span> },
    revenueGrowth:   { label:'Rev Grwth',   render: s => <span className={s.revenueGrowth>0?'up':'down'}>{s.revenueGrowth != null ? fmtPct(s.revenueGrowth*100) : '—'}</span> },
    returnOnEquity:  { label:'ROE',         render: s => <span className="up">{s.returnOnEquity != null ? fmtPct(s.returnOnEquity*100) : '—'}</span> },
    grossMargins:    { label:'Gross Mgn',   render: s => <span className="mono neutral">{s.grossMargins != null ? fmtPct(s.grossMargins*100) : '—'}</span> },
    debtToEquity:    { label:'D/E',         render: s => <span className="mono neutral">{s.debtToEquity != null ? fmt(s.debtToEquity,2) : '—'}</span> },
    currentRatio:    { label:'Curr Ratio',  render: s => <span className="mono neutral">{s.currentRatio != null ? fmt(s.currentRatio,2) : '—'}</span> },
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', flex:1, overflow:'hidden' }}>
      <div className="screen-tabs">
        {Object.entries(SCREENS).map(([key, sc]) => (
          <button key={key} className={`screen-tab ${activeScreen===key?'active':''}`} onClick={() => setActiveScreen(key)}>
            {sc.icon} {sc.label}
          </button>
        ))}
      </div>
      <div className="screen-desc">{screen.desc}</div>
      {results.length === 0
        ? <div className="no-results"><BarChart2 size={28} style={{margin:'0 auto 8px',display:'block',opacity:.3}} />No stocks in your watchlist match this screen.<br/>Add more tickers to expand the universe.</div>
        : <div className="screen-results">
            <table className="data-table">
              <thead>
                <tr>
                  <th style={{width:32,textAlign:'center'}}>#</th>
                  {screen.cols.map(c => <th key={c} style={{textAlign:'right'}}>{SCREEN_COLS[c]?.label}</th>)}
                  <th style={{width:72}} />
                </tr>
              </thead>
              <tbody>
                {results.map(s => (
                  <tr key={s.ticker}>
                    <td style={{textAlign:'center',color:'#475569',fontFamily:'IBM Plex Mono',fontSize:11}}>{s.rank}</td>
                    {screen.cols.map(c => <td key={c} style={{textAlign:'right'}}>{SCREEN_COLS[c]?.render(s)}</td>)}
                    <td>
                      <span className="ticker-cell">{s.ticker}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
    </div>
  )
}

// ─── AI Analysis Card ──────────────────────────────────────────────────────────
function AIAnalysisCard({ analysis, loading, error, onRequest }) {
  if (loading) return (
    <div className="ai-section">
      <div className="ai-card" style={{display:'flex',alignItems:'center',gap:10,justifyContent:'center',padding:'20px'}}>
        <LoadingSpinner size={16} />
        <span style={{fontSize:12,color:'#64748b'}}>Analyzing with Claude…</span>
      </div>
    </div>
  )
  if (error) return (
    <div className="ai-section">
      <div className="ai-error"><AlertTriangle size={13}/>{error}</div>
      <button className="btn-ai" onClick={onRequest} style={{marginTop:6}}><Brain size={13}/>Retry Analysis</button>
    </div>
  )
  if (!analysis) return (
    <div className="ai-section">
      <button className="btn-ai" onClick={onRequest}><Brain size={14}/>Get AI Analysis</button>
      <p style={{fontSize:10,color:'#475569',marginTop:6,lineHeight:1.4}}>Claude will analyze all fundamentals and return a structured analyst report.</p>
    </div>
  )

  const actionCls = `a-${analysis.suggested_action}`
  const verdictCls = `v-${analysis.valuation_verdict}`

  return (
    <div className="ai-section">
      <div className="ai-card">
        <p className="ai-thesis">{analysis.thesis}</p>
        <div className="verdict-row">
          <span className={`verdict-badge ${verdictCls}`}>{analysis.valuation_verdict}</span>
          <span className={`action-chip ${actionCls}`}>
            {analysis.suggested_action?.replace('_',' ').toUpperCase()}
          </span>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12}}>
          <div>
            <div style={{fontSize:10,color:'#00d97e',textTransform:'uppercase',letterSpacing:'.05em',fontWeight:600,marginBottom:4}}>Bull Case</div>
            <ul className="ai-bullets">
              {analysis.bull_case?.map((b,i) => (
                <li key={i} className="ai-bullet"><CheckCircle className="ai-bullet-icon up" size={11}/>{b}</li>
              ))}
            </ul>
          </div>
          <div>
            <div style={{fontSize:10,color:'#ff4d6a',textTransform:'uppercase',letterSpacing:'.05em',fontWeight:600,marginBottom:4}}>Bear Case</div>
            <ul className="ai-bullets">
              {analysis.bear_case?.map((b,i) => (
                <li key={i} className="ai-bullet"><XCircle className="ai-bullet-icon down" size={11}/>{b}</li>
              ))}
            </ul>
          </div>
        </div>
        {analysis.risks?.length > 0 && (
          <>
            <div style={{fontSize:10,color:'#f5a623',textTransform:'uppercase',letterSpacing:'.05em',fontWeight:600,marginBottom:4}}>Key Risks</div>
            <div className="tag-row">
              {analysis.risks.map((r,i) => <span key={i} className="risk-tag">{r}</span>)}
            </div>
          </>
        )}
        <div className="conf-wrap">
          <div style={{display:'flex',alignItems:'center'}}>
            <div className="conf-label">CONFIDENCE</div>
            <span className="conf-num">{analysis.confidence_score}/100</span>
          </div>
          <div className="conf-track">
            <div className="conf-fill" style={{width:`${analysis.confidence_score}%`}} />
          </div>
        </div>
      </div>
      <button className="btn-ghost" style={{marginTop:8,fontSize:10}} onClick={onRequest}>Re-analyze</button>
    </div>
  )
}

// ─── Deep Dive Panel ──────────────────────────────────────────────────────────
function DeepDivePanel({ ticker, data, loading, aiAnalysis, aiLoading, aiError, onClose, onRequestAnalysis }) {
  const panelRef = useRef(null)

  useEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0
  }, [ticker])

  function healthStatus(val, good, warn) {
    if (val == null) return 'neutral'
    if (typeof good === 'function') return good(val) ? 'good' : typeof warn === 'function' && warn(val) ? 'warn' : 'bad'
    return val >= good ? 'good' : val >= warn ? 'warn' : 'bad'
  }

  return (
    <div className={`deep-panel ${ticker ? '' : 'closed'}`} ref={panelRef}>
      {!data && loading && (
        <div style={{padding:24,textAlign:'center',color:'#64748b'}}>
          <LoadingSpinner size={20}/><br/><br/>Loading {ticker}…
        </div>
      )}
      {data && (
        <>
          <div className="deep-header">
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between'}}>
              <div>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:2}}>
                  <span className="ticker-cell" style={{fontSize:16,cursor:'default'}}>{data.ticker}</span>
                  <CapBadge tier={data.capTier} />
                  {data.recommendationKey && <RecommendationChip key={data.recommendationKey}/>}
                </div>
                <div style={{fontSize:11,color:'#64748b',marginBottom:8}}>{data.name}</div>
                <div style={{display:'flex',alignItems:'baseline',gap:10}}>
                  <span className="deep-price-big">${fmt(data.price)}</span>
                  <span className={`deep-chg ${data.changePct >= 0 ? 'up' : 'down'}`}>
                    {data.changePct >= 0 ? <TrendingUp size={13} style={{verticalAlign:'middle'}}/> : <TrendingDown size={13} style={{verticalAlign:'middle'}}/>}
                    {' '}{fmtPct(data.changePct)}
                  </span>
                </div>
              </div>
              <button className="btn-icon" onClick={onClose}><X size={16}/></button>
            </div>
          </div>

          <div style={{padding:'10px 16px 4px'}}>
            <div style={{fontSize:10,color:'#475569',textTransform:'uppercase',letterSpacing:'.06em',marginBottom:5}}>52-Week Range</div>
            <RangeBar low={data.low52w} high={data.high52w} current={data.price} />
          </div>

          <div className="stat-grid">
            <StatBox label="Market Cap"    value={fmtLarge(data.marketCap)} />
            <StatBox label="P/E (TTM)"     value={data.pe != null ? fmt(data.pe,1) : '—'} />
            <StatBox label="Forward P/E"   value={data.forwardPE != null ? fmt(data.forwardPE,1) : '—'} />
            <StatBox label="EPS (TTM)"     value={data.eps != null ? `$${fmt(data.eps,2)}` : '—'} />
            <StatBox label="Price/Book"    value={data.priceToBook != null ? fmt(data.priceToBook,1) : '—'} />
            <StatBox label="Beta"          value={data.beta != null ? fmt(data.beta,2) : '—'} />
            <StatBox label="Dividend Yield" value={data.dividendYield ? fmtPct(data.dividendYield*100) : 'None'} />
            <StatBox label="RSI (14)"       value={data.rsi ?? '—'} cls={data.rsi < 30 ? 'up' : data.rsi > 70 ? 'down' : ''} />
          </div>

          <div className="section-divider" />
          <div className="section-title"><Activity size={11}/>Financial Health</div>
          <div className="health-list">
            <HealthRow label="Revenue Growth"  value={data.revenueGrowth != null ? fmtPct(data.revenueGrowth*100) : '—'} status={healthStatus(data.revenueGrowth, 0.15, 0.05)} />
            <HealthRow label="Gross Margin"    value={data.grossMargins != null ? fmtPct(data.grossMargins*100) : '—'}   status={healthStatus(data.grossMargins, 0.40, 0.20)} />
            <HealthRow label="Operating Margin" value={data.operatingMargins != null ? fmtPct(data.operatingMargins*100) : '—'} status={healthStatus(data.operatingMargins, 0.15, 0.05)} />
            <HealthRow label="Return on Equity" value={data.returnOnEquity != null ? fmtPct(data.returnOnEquity*100) : '—'} status={healthStatus(data.returnOnEquity, 0.15, 0.08)} />
            <HealthRow label="Debt / Equity"   value={data.debtToEquity != null ? fmt(data.debtToEquity,2) : '—'}       status={data.debtToEquity != null ? (data.debtToEquity < 0.5 ? 'good' : data.debtToEquity < 1.5 ? 'warn' : 'bad') : 'neutral'} />
            <HealthRow label="Current Ratio"   value={data.currentRatio != null ? fmt(data.currentRatio,2) : '—'}       status={healthStatus(data.currentRatio, 1.5, 1.0)} />
            <HealthRow label="Free Cash Flow"  value={fmtLarge(data.freeCashflow)}                                        status={data.freeCashflow > 0 ? 'good' : data.freeCashflow == null ? 'neutral' : 'bad'} />
          </div>

          {data.targetMeanPrice && (
            <>
              <div className="section-divider" />
              <div className="section-title"><DollarSign size={11}/>Analyst Consensus</div>
              <div style={{padding:'4px 16px 12px'}}>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:11}}>
                  <span style={{color:'#64748b'}}>Mean Price Target</span>
                  <span className={`mono ${data.targetMeanPrice > data.price ? 'up' : 'down'}`}>${fmt(data.targetMeanPrice)}</span>
                </div>
                <div style={{display:'flex',justifyContent:'space-between',fontSize:11,marginTop:4}}>
                  <span style={{color:'#64748b'}}>Upside</span>
                  <span className={data.targetMeanPrice > data.price ? 'up' : 'down'}>
                    {fmtPct(((data.targetMeanPrice - data.price)/data.price)*100)}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="section-divider" />
          <div className="section-title"><Brain size={11}/>AI Analysis</div>
          <AIAnalysisCard analysis={aiAnalysis} loading={aiLoading} error={aiError} onRequest={onRequestAnalysis} />
        </>
      )}
    </div>
  )
}

// ─── AI Screener ───────────────────────────────────────────────────────────────
function AIScreenerPanel({ stockData, onAddTickers }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState(null)
  const [error, setError] = useState(null)

  const SYSTEM = `You are a professional stock screening assistant. Given a natural language investment query and a universe of stocks with their key metrics, identify which stocks best match the criteria.
Respond ONLY with valid JSON — no prose, no markdown fences.
Schema: {"query_interpretation":"one sentence","matches":[{"ticker":"AAPL","rationale":"reason string","score":85}]}
Scores 0-100. Return 0-8 matches ordered by score desc. If none match well, return empty matches array.`

  async function runScreen() {
    if (!query.trim()) return
    setLoading(true); setError(null); setResults(null)
    try {
      const universe = Array.from(stockData.values()).map(s =>
        `${s.ticker} (${s.name}) | Sector:${s.sector||'?'} | Cap:${s.capTier} | P/E:${s.pe!=null?fmt(s.pe,1):'N/A'} | ROE:${s.returnOnEquity!=null?fmtPct(s.returnOnEquity*100):'N/A'} | RevGrwth:${s.revenueGrowth!=null?fmtPct(s.revenueGrowth*100):'N/A'} | D/E:${s.debtToEquity!=null?fmt(s.debtToEquity,2):'N/A'} | RSI:${s.rsi??'N/A'} | Chg%:${fmtPct(s.changePct)}`
      ).join('\n')
      const userMsg = `Query: "${query}"\n\nAvailable stocks:\n${universe}\n\nReturn JSON now.`
      const raw = await callClaude(SYSTEM, userMsg, 800)
      const parsed = JSON.parse(raw)
      setResults(parsed)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ai-screener-wrap">
      <div>
        <div className="ai-query-label">Describe what you're looking for in plain English</div>
        <textarea
          className="ai-textarea"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder='e.g. "undervalued mid-cap tech stocks with strong cash flow and low debt"'
          onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) runScreen() }}
        />
        <div style={{display:'flex',gap:8,marginTop:6,alignItems:'center'}}>
          <button className="btn-ai" onClick={runScreen} disabled={loading || !query.trim()}>
            {loading ? <><LoadingSpinner size={13}/> Screening…</> : <><Brain size={13}/>Screen with AI</>}
          </button>
          <span style={{fontSize:10,color:'#475569'}}>⌘↵ to run</span>
        </div>
      </div>

      {error && <div className="ai-error"><AlertTriangle size={13}/>{error}</div>}

      {results && (
        <div>
          {results.query_interpretation && (
            <div style={{marginBottom:10}}>
              <div className="interp-label">Interpretation</div>
              <div className="interp-box">{results.query_interpretation}</div>
            </div>
          )}
          {results.matches?.length === 0 && (
            <div className="no-results">No stocks in your universe matched this query. Try broader criteria or add more tickers.</div>
          )}
          {results.matches?.length > 0 && (
            <>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:8}}>
                <span style={{fontSize:11,color:'#64748b'}}>{results.matches.length} match{results.matches.length!==1?'es':''} found</span>
                <button className="btn-primary" onClick={() => onAddTickers(results.matches.map(m=>m.ticker))}>
                  <Plus size={11}/>Add All to Watchlist
                </button>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:7}}>
                {results.matches.map(m => (
                  <div key={m.ticker} className="ai-result-card">
                    <span className="ai-result-ticker">{m.ticker}</span>
                    <span className="ai-result-rationale">{m.rationale}</span>
                    <span className="score-badge">{m.score}</span>
                    <button className="btn-icon" title="Add to watchlist" onClick={() => onAddTickers([m.ticker])}>
                      <Plus size={12}/>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Root Component ───────────────────────────────────────────────────────────
export default function StockScreener() {
  // ── State ──────────────────────────────────────────────────────────────────
  const [watchlist, setWatchlist]           = useState(DEFAULT_TICKERS)
  const [stockData, setStockData]           = useState(new Map())
  const [marketData, setMarketData]         = useState({ spy:null, qqq:null, vix:null })
  const [selectedTicker, setSelectedTicker] = useState(null)
  const [activeTab, setActiveTab]           = useState('watchlist')
  const [sortConfig, setSortConfig]         = useState({ key:'changePct', dir:'desc' })
  const [sectorFilter, setSectorFilter]     = useState('')
  const [capFilter, setCapFilter]           = useState('')
  const [searchQuery, setSearchQuery]       = useState('')
  const [searchResults, setSearchResults]   = useState([])
  const [searchOpen, setSearchOpen]         = useState(false)
  const [deepDiveData, setDeepDiveData]     = useState(null)
  const [deepLoading, setDeepLoading]       = useState(false)
  const [aiAnalysis, setAiAnalysis]         = useState(null)
  const [aiLoading, setAiLoading]           = useState(false)
  const [aiError, setAiError]               = useState(null)
  const [useMockData, setUseMockData]       = useState(false)
  const [loading, setLoading]               = useState(true)
  const [refreshing, setRefreshing]         = useState(false)
  const searchRef = useRef(null)
  const refreshRef = useRef(null)

  // ── Load quote data ────────────────────────────────────────────────────────
  const loadQuotes = useCallback(async (tickers) => {
    const results = await fetchInBatches(tickers, fetchQuoteData)
    let failures = 0
    const map = new Map()
    results.forEach((r, i) => {
      if (r) map.set(tickers[i], r)
      else failures++
    })
    if (failures > results.length / 2) {
      setUseMockData(true)
      const mockMap = new Map(MOCK_STOCKS.filter(s => tickers.includes(s.ticker)).map(s => [s.ticker, s]))
      setStockData(mockMap)
    } else {
      setStockData(prev => {
        const next = new Map(prev)
        map.forEach((v, k) => next.set(k, { ...(prev.get(k) ?? {}), ...v }))
        return next
      })
    }
    return map
  }, [])

  const loadFundamentals = useCallback(async (tickers, quoteMap) => {
    await fetchInBatches(tickers, async ticker => {
      const base = quoteMap.get(ticker)
      if (!base) return
      const full = await fetchFundamentals(ticker, base)
      setStockData(prev => {
        const next = new Map(prev)
        next.set(ticker, full)
        return next
      })
    }, 2)
  }, [])

  const initialLoad = useCallback(async () => {
    setLoading(true)
    const quoteMap = await loadQuotes(watchlist)
    setLoading(false)
    if (!useMockData) await loadFundamentals(watchlist, quoteMap)
  }, [watchlist, loadQuotes, loadFundamentals, useMockData])

  useEffect(() => { initialLoad() }, [])

  // ── Auto-refresh market bar ────────────────────────────────────────────────
  const refreshMarket = useCallback(async () => {
    setRefreshing(true)
    const [spyJ, qqqJ, vixJ] = await Promise.all([
      fetchQuoteData('SPY'), fetchQuoteData('QQQ'), fetchQuoteData('^VIX')
    ])
    setMarketData({
      spy: spyJ ? { price: spyJ.price, changePct: spyJ.changePct } : MOCK_MARKET.spy,
      qqq: qqqJ ? { price: qqqJ.price, changePct: qqqJ.changePct } : MOCK_MARKET.qqq,
      vix: vixJ ? { price: vixJ.price, changePct: vixJ.changePct } : MOCK_MARKET.vix,
    })
    setRefreshing(false)
  }, [])

  useEffect(() => {
    refreshMarket()
    refreshRef.current = setInterval(refreshMarket, REFRESH_MS)
    return () => clearInterval(refreshRef.current)
  }, [refreshMarket])

  // ── Deep dive ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedTicker) return
    setDeepDiveData(null); setDeepLoading(true)
    setAiAnalysis(null); setAiError(null)
    const existing = stockData.get(selectedTicker)
    if (existing?.pe != null) {
      setDeepDiveData(existing); setDeepLoading(false); return
    }
    ;(async () => {
      const base = existing ?? (await fetchQuoteData(selectedTicker))
      if (!base) { setDeepLoading(false); return }
      const full = await fetchFundamentals(selectedTicker, base)
      setDeepDiveData(full)
      setStockData(prev => { const n = new Map(prev); n.set(selectedTicker, full); return n })
      setDeepLoading(false)
    })()
  }, [selectedTicker])

  // ── Search debounce ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); setSearchOpen(false); return }
    const t = setTimeout(async () => {
      const hits = await fetchSearch(searchQuery)
      setSearchResults(hits)
      setSearchOpen(hits.length > 0)
    }, 320)
    return () => clearTimeout(t)
  }, [searchQuery])

  // ── Click outside search ───────────────────────────────────────────────────
  useEffect(() => {
    function handle(e) { if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false) }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [])

  // ── Handlers ───────────────────────────────────────────────────────────────
  const handleSort = useCallback(key => {
    setSortConfig(prev => ({ key, dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc' }))
  }, [])

  const handleRemove = useCallback(ticker => {
    setWatchlist(prev => prev.filter(t => t !== ticker))
    setStockData(prev => { const n = new Map(prev); n.delete(ticker); return n })
    if (selectedTicker === ticker) setSelectedTicker(null)
  }, [selectedTicker])

  const handleAddTickers = useCallback(async tickers => {
    const newTickers = tickers.filter(t => !watchlist.includes(t))
    if (!newTickers.length) return
    setWatchlist(prev => [...prev, ...newTickers])
    const qMap = await loadQuotes(newTickers)
    await loadFundamentals(newTickers, qMap)
  }, [watchlist, loadQuotes, loadFundamentals])

  const handleAddFromSearch = useCallback(ticker => {
    setSearchQuery(''); setSearchOpen(false)
    handleAddTickers([ticker])
  }, [handleAddTickers])

  const handleTickerClick = useCallback(ticker => {
    setSelectedTicker(prev => prev === ticker ? null : ticker)
  }, [])

  const requestAIAnalysis = useCallback(async () => {
    const d = deepDiveData
    if (!d) return
    setAiLoading(true); setAiError(null); setAiAnalysis(null)

    const SYSTEM = `You are a professional equity analyst. Analyze the provided stock data.
Respond ONLY with valid JSON. No prose, no markdown fences.
Schema: {"thesis":"2-3 sentence thesis","bull_case":["point1","point2","point3"],"bear_case":["point1","point2","point3"],"risks":["risk1","risk2"],"valuation_verdict":"undervalued"|"fair"|"overvalued","suggested_action":"strong_buy"|"buy"|"hold"|"sell"|"strong_sell","confidence_score":75}`

    const userMsg = `Analyze ${d.ticker} (${d.name}) — ${new Date().toDateString()}

PRICE: $${fmt(d.price)} | Change: ${fmtPct(d.changePct)} | 52W: $${fmt(d.low52w,0)}–$${fmt(d.high52w,0)} (${fmtPct(d.high52wPct)} from high) | Beta: ${d.beta!=null?fmt(d.beta,2):'N/A'} | RSI: ${d.rsi??'N/A'}
VALUATION: P/E ${d.pe!=null?fmt(d.pe,1):'N/A'} | Fwd P/E ${d.forwardPE!=null?fmt(d.forwardPE,1):'N/A'} | P/B ${d.priceToBook!=null?fmt(d.priceToBook,2):'N/A'} | EPS $${d.eps!=null?fmt(d.eps,2):'N/A'} | Div Yield ${d.dividendYield?fmtPct(d.dividendYield*100):'None'}
FUNDAMENTALS: Rev Growth ${d.revenueGrowth!=null?fmtPct(d.revenueGrowth*100):'N/A'} | Gross Margin ${d.grossMargins!=null?fmtPct(d.grossMargins*100):'N/A'} | Op Margin ${d.operatingMargins!=null?fmtPct(d.operatingMargins*100):'N/A'} | ROE ${d.returnOnEquity!=null?fmtPct(d.returnOnEquity*100):'N/A'} | D/E ${d.debtToEquity!=null?fmt(d.debtToEquity,2):'N/A'} | Curr Ratio ${d.currentRatio!=null?fmt(d.currentRatio,2):'N/A'} | FCF ${fmtLarge(d.freeCashflow)}
ANALYST: Target $${d.targetMeanPrice!=null?fmt(d.targetMeanPrice,2):'N/A'} | Recommendation: ${d.recommendationKey??'N/A'} | Cap: ${fmtLarge(d.marketCap)} (${d.capTier}) | Sector: ${d.sector||'N/A'}

Provide JSON analysis now.`

    try {
      const raw = await callClaude(SYSTEM, userMsg, 1400)
      const parsed = JSON.parse(raw)
      const required = ['thesis','bull_case','bear_case','risks','valuation_verdict','suggested_action','confidence_score']
      if (!required.every(k => k in parsed)) throw new Error('Incomplete response from Claude')
      setAiAnalysis(parsed)
    } catch(e) {
      setAiError(e.message)
    } finally {
      setAiLoading(false)
    }
  }, [deepDiveData])

  // ── Derived state ──────────────────────────────────────────────────────────
  const sectors = useMemo(() => {
    const s = new Set(Array.from(stockData.values()).map(d => d.sector).filter(Boolean))
    return Array.from(s).sort()
  }, [stockData])

  const sortedStocks = useMemo(() => {
    const stocks = watchlist
      .map(t => stockData.get(t))
      .filter(Boolean)
      .filter(s => !sectorFilter || s.sector === sectorFilter)
      .filter(s => !capFilter || s.capTier === capFilter)

    if (!sortConfig.key) return stocks
    return [...stocks].sort((a, b) => {
      const av = a[sortConfig.key], bv = b[sortConfig.key]
      if (sortConfig.key === 'ticker' || sortConfig.key === 'name' || sortConfig.key === 'sector') {
        const as = (av ?? '').toString(), bs = (bv ?? '').toString()
        return sortConfig.dir === 'asc' ? as.localeCompare(bs) : bs.localeCompare(as)
      }
      const an = av ?? (sortConfig.dir === 'asc' ? Infinity : -Infinity)
      const bn = bv ?? (sortConfig.dir === 'asc' ? Infinity : -Infinity)
      return sortConfig.dir === 'asc' ? an - bn : bn - an
    })
  }, [watchlist, stockData, sortConfig, sectorFilter, capFilter])

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      <StyleInjector />
      <div className="app-shell">
        {useMockData && (
          <div className="mock-banner">
            <AlertTriangle size={12}/>
            Live data unavailable — showing last known values. Yahoo Finance may be rate-limiting.
          </div>
        )}
        <MarketBar data={marketData} refreshing={refreshing} />
        <div className="app-body">
          <div className="left-pane">
            <div className="main-tabs">
              <button className={`main-tab ${activeTab==='watchlist'?'active':''}`} onClick={() => setActiveTab('watchlist')}>
                <Star size={12}/>Watchlist
              </button>
              <button className={`main-tab ${activeTab==='screener'?'active':''}`} onClick={() => setActiveTab('screener')}>
                <BarChart2 size={12}/>Screener
              </button>
              <button className={`main-tab ${activeTab==='ai'?'active':''}`} onClick={() => setActiveTab('ai')}>
                <Brain size={12}/>AI Screener
              </button>
            </div>

            {/* Watchlist Tab */}
            <div style={{ display: activeTab==='watchlist' ? 'flex' : 'none', flexDirection:'column', flex:1, overflow:'hidden' }}>
              <div className="toolbar">
                <div className="search-wrap" ref={searchRef}>
                  <Search size={13} className="search-icon" />
                  <input
                    className="search-input"
                    placeholder="Search ticker or company…"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  />
                  {searchOpen && searchResults.length > 0 && (
                    <div className="search-drop">
                      {searchResults.map(hit => (
                        <div key={hit.ticker} className="search-item" onClick={() => handleAddFromSearch(hit.ticker)}>
                          <span className="search-ticker">{hit.ticker}</span>
                          <span className="search-name">{hit.name}</span>
                          <span style={{fontSize:9,color:'#475569',flexShrink:0}}>{hit.exchange}</span>
                          <Plus size={12} style={{color:'#475569',flexShrink:0}}/>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="filter-row">
                  <select className="filter-sel" value={sectorFilter} onChange={e => setSectorFilter(e.target.value)}>
                    <option value="">All Sectors</option>
                    {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select className="filter-sel" value={capFilter} onChange={e => setCapFilter(e.target.value)}>
                    <option value="">All Cap Tiers</option>
                    {['Mega','Large','Mid','Small'].map(c => <option key={c} value={c}>{c} Cap</option>)}
                  </select>
                </div>
                <button className="btn-ghost" style={{marginLeft:'auto'}} onClick={initialLoad} disabled={loading}>
                  <RefreshCw size={11} className={loading?'loading-spin':''}/>Refresh
                </button>
              </div>
              <div className="table-wrap">
                <WatchlistTable
                  stocks={sortedStocks}
                  loading={loading}
                  sortConfig={sortConfig}
                  onSort={handleSort}
                  onTickerClick={handleTickerClick}
                  onRemove={handleRemove}
                  selectedTicker={selectedTicker}
                />
              </div>
            </div>

            {/* Screener Tab */}
            <div style={{ display: activeTab==='screener' ? 'flex' : 'none', flexDirection:'column', flex:1, overflow:'hidden' }}>
              <ScreenerPanel stockData={stockData} />
            </div>

            {/* AI Screener Tab */}
            <div style={{ display: activeTab==='ai' ? 'flex' : 'none', flexDirection:'column', flex:1, overflow:'hidden' }}>
              <AIScreenerPanel stockData={stockData} onAddTickers={handleAddTickers} />
            </div>
          </div>

          {/* Deep Dive Side Panel */}
          <DeepDivePanel
            ticker={selectedTicker}
            data={deepDiveData}
            loading={deepLoading}
            aiAnalysis={aiAnalysis}
            aiLoading={aiLoading}
            aiError={aiError}
            onClose={() => { setSelectedTicker(null); setDeepDiveData(null) }}
            onRequestAnalysis={requestAIAnalysis}
          />
        </div>
      </div>
    </>
  )
}
