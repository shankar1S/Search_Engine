import { useMemo, useState } from 'react'
import './App.css'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000'

const SAMPLE_QUERIES = [
  'Latest iphone',
  'Sastha wala iPhone',
  'Ifone 16',
  'iPhone 16 red color',
  'iPhone 16 more storage',
  'iPhone cover strong',
  'iPhone 50k rupees',
]

function formatCurrency(amount, currency = 'Rupee') {
  if (amount == null || Number.isNaN(Number(amount))) return '-'
  const value = Number(amount)
  const symbol = currency.toLowerCase().includes('rupee') ? '₹' : ''
  return `${symbol}${value.toLocaleString('en-IN')}`
}

function computeInsights(query, results) {
  if (!results || results.length === 0) {
    return {
      count: 0,
      avgRating: null,
      avgPrice: null,
      bestDeal: null,
      tags: [],
    }
  }

  const n = results.length
  let ratingSum = 0
  let ratingCount = 0
  let priceSum = 0

  let bestDeal = null

  results.forEach((p) => {
    if (p.rating != null) {
      ratingSum += p.rating
      ratingCount += 1
    }
    if (p.Sellingprice != null) {
      priceSum += p.Sellingprice
    }
    if (p.mrp != null && p.Sellingprice != null && p.mrp > 0) {
      const discountPct = ((p.mrp - p.Sellingprice) / p.mrp) * 100
      if (!bestDeal || discountPct > bestDeal.discountPct) {
        bestDeal = {
          title: p.title,
          discountPct,
        }
      }
    }
  })

  const tags = []
  const q = query.toLowerCase()
  if (q.includes('cheap') || q.includes('sasta') || q.includes('sastha')) {
    tags.push('Intent: Budget-friendly')
  }
  if (q.includes('latest') || q.includes('new')) {
    tags.push('Intent: Latest generation')
  }
  if (q.includes('cover') || q.includes('case')) {
    tags.push('Category: Accessories')
  }
  if (q.includes('strong') || q.includes('rugged')) {
    tags.push('Preference: Durable')
  }

  return {
    count: n,
    avgRating: ratingCount ? ratingSum / ratingCount : null,
    avgPrice: priceSum / n,
    bestDeal,
    tags,
  }
}

function App() {
  const [query, setQuery] = useState('Latest iphone')
  const [results, setResults] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const insights = useMemo(
    () => computeInsights(query, results),
    [query, results],
  )

  const handleSearch = async (e) => {
    if (e) e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    setIsLoading(true)
    setError(null)

    try {
      const res = await fetch(
        `${BACKEND_URL}/api/v1/search/product?query=${encodeURIComponent(
          trimmed,
        )}`,
      )

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Search failed with ${res.status}`)
      }

      const data = await res.json()
      setResults(data.data || [])
    } catch (err) {
      setError(err.message || 'Something went wrong while searching')
      setResults([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleChipClick = (text) => {
    setQuery(text)
    void handleSearch()
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <div className="app-title">ElectroFind · Product Search</div>
          <p className="app-subtitle">
            Type how a Tier-2 / Tier-3 customer would search and we&apos;ll
            return a ranked product list.
          </p>
        </div>
        <div className="pill-row">
          <span className="pill">Ranking by relevance, rating &amp; sales</span>
          <span className="pill">Under-the-hood: Fuzzy search + heuristics</span>
        </div>
      </header>

      <section className="search-row">
        <form className="search-bar" onSubmit={handleSearch}>
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              className="search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for 'Sastha wala iPhone', 'Ifone 16', 'iPhone 16 more storage'..."
            />
          </div>
          <button
            type="submit"
            className="search-button"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="search-button-spinner" />
                Searching...
              </>
            ) : (
              <>
                Search
                <span>⏎</span>
              </>
            )}
          </button>
        </form>

        <div className="quick-queries">
          <span className="quick-queries-label">Try:</span>
          {SAMPLE_QUERIES.map((text) => (
            <button
              key={text}
              type="button"
              className="quick-query-chip"
              onClick={() => handleChipClick(text)}
            >
              <span>●</span> {text}
            </button>
          ))}
        </div>
      </section>

      <section className="content-row">
        <div className="results-panel">
          <div className="panel-header">
            <div className="panel-title">Ranked results</div>
            <div className="panel-meta">
              {isLoading
                ? 'Ranking products...'
                : `${results.length} result${results.length === 1 ? '' : 's'}`}
            </div>
          </div>

          {error && <div className="no-results">Error: {error}</div>}

          {!error && results.length === 0 && !isLoading && (
            <div className="no-results">
              No results yet. Start with one of the sample queries above to see
              how the ranking behaves.
            </div>
          )}

          <div className="results-list">
            {results.map((p) => {
              const selling = p.Sellingprice ?? p.price
              const mrp = p.mrp ?? selling
              const hasDiscount = mrp && selling && mrp > selling
              const discountPct = hasDiscount
                ? Math.round(((mrp - selling) / mrp) * 100)
                : null

              return (
                <article key={p.productId} className="result-card">
                  <div className="result-main">
                    <div className="result-title-row">
                      <h3 className="result-title">{p.title}</h3>
                      {p.stock === 0 && (
                        <span className="result-badge">Out of stock</span>
                      )}
                    </div>
                    <p className="result-description">{p.description}</p>
                    <div className="result-meta-row">
                      {p.rating != null && (
                        <span className="chip">
                          ⭐ <strong>{p.rating.toFixed(1)}</strong> rating
                        </span>
                      )}
                      {p.stock != null && (
                        <span className="chip">
                          <strong>{p.stock}</strong> in stock
                        </span>
                      )}
                      {p.Metadata?.storage && (
                        <span className="chip">
                          Storage:{' '}
                          <strong>{String(p.Metadata.storage)}</strong>
                        </span>
                      )}
                      {p.Metadata?.ram && (
                        <span className="chip">
                          RAM: <strong>{String(p.Metadata.ram)}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="result-price-column">
                    <div className="price-row">
                      <span className="selling-price">
                        {formatCurrency(selling, p.currency)}
                      </span>
                      {hasDiscount && (
                        <span className="mrp">
                          {formatCurrency(mrp, p.currency)}
                        </span>
                      )}
                    </div>
                    <div className="result-meta-row" style={{ justifyContent: 'flex-end' }}>
                      {hasDiscount && (
                        <span className="discount-pill">
                          {discountPct}% off
                        </span>
                      )}
                      <span
                        className={`stock-pill ${
                          p.stock === 0 ? 'out-of-stock' : ''
                        }`}
                      >
                        {p.stock === 0 ? 'Out of stock' : 'Available'}
                      </span>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </div>

        <aside className="insights-panel">
          <div className="panel-header">
            <div className="panel-title">Query insights</div>
          </div>
          <div className="insights-body">
            <div className="insight-row">
              <span className="insight-key">Matching products</span>
              <span className="insight-value">{insights.count}</span>
            </div>
            <div className="insight-row">
              <span className="insight-key">Average rating</span>
              <span className="insight-value">
                {insights.avgRating ? insights.avgRating.toFixed(1) : '–'}
              </span>
            </div>
            <div className="insight-row">
              <span className="insight-key">Average price</span>
              <span className="insight-value">
                {insights.avgPrice
                  ? formatCurrency(insights.avgPrice, 'Rupee')
                  : '–'}
              </span>
            </div>
            <div className="insight-row">
              <span className="insight-key">Best deal</span>
              <span className="insight-value">
                {insights.bestDeal
                  ? `${insights.bestDeal.discountPct.toFixed(0)}% off on ${
                      insights.bestDeal.title
                    }`
                  : '–'}
              </span>
            </div>
            <div>
              <div className="insight-key" style={{ marginBottom: '0.25rem' }}>
                Detected intents
              </div>
              <div className="insight-tags">
                {insights.tags.length === 0 && (
                  <span className="insight-tag">No strong intent detected</span>
                )}
                {insights.tags.map((t) => (
                  <span key={t} className="insight-tag">
                    {t}
                  </span>
                ))}
              </div>
            </div>
            <p className="footer-note">
              This UI sits on top of your in-memory search microservice. Try
              different natural language queries to see how ranking responds.
            </p>
          </div>
        </aside>
      </section>
    </div>
  )
}

export default App
