const Fuse = require('fuse.js')

const KEYWORDS = {
  CHEAP: ['cheap', 'cheapest', 'low price', 'budget', 'sasta', 'sastha'],
  EXPENSIVE: ['premium', 'expensive', 'costly', 'high-end', 'pro max'],
  LATEST: ['latest', 'new', 'newest', 'recent'],
}

function extractNumericModel(product) {
  const source = product.metadata?.model || product.title || ''
  const match = String(source).match(/(\d{1,3})/)
  return match ? Number(match[1]) : null
}

function parsePriceHintFromQuery(query) {
  if (!query) return null
  const normalized = query.toLowerCase().replace(/,/g, '')
  const numbers = normalized.match(/(\d{4,7})/)
  if (!numbers) return null
  const value = Number(numbers[1])
  return Number.isNaN(value) ? null : value
}

function detectIntent(query) {
  const q = (query || '').toLowerCase()
  const intents = {
    cheapFirst: false,
    expensiveFirst: false,
    latestFirst: false,
    targetPrice: parsePriceHintFromQuery(q),
  }

  if (KEYWORDS.CHEAP.some((k) => q.includes(k))) intents.cheapFirst = true
  if (KEYWORDS.EXPENSIVE.some((k) => q.includes(k))) intents.expensiveFirst = true
  if (KEYWORDS.LATEST.some((k) => q.includes(k))) intents.latestFirst = true

  return intents
}

function buildFuse(products) {
  const options = {
    includeScore: true,
    includeMatches: false,
    threshold: 0.4, // balance typo tolerance & precision
    keys: [
      { name: 'title', weight: 0.6 },
      { name: 'description', weight: 0.25 },
      { name: 'metadata.model', weight: 0.1 },
      { name: 'metadata.storage', weight: 0.05 },
    ],
  }

  return new Fuse(products, options)
}

function normalizeNumber(value, { min, max }) {
  if (value == null || Number.isNaN(value)) return 0
  if (max === min) return 1
  return (value - min) / (max - min)
}

function computeFeatureRanges(products) {
  const initial = {
    minPrice: Infinity,
    maxPrice: -Infinity,
    minRating: Infinity,
    maxRating: -Infinity,
    minSales: Infinity,
    maxSales: -Infinity,
    minModel: Infinity,
    maxModel: -Infinity,
  }

  return products.reduce((acc, p) => {
    if (p.price != null) {
      acc.minPrice = Math.min(acc.minPrice, p.price)
      acc.maxPrice = Math.max(acc.maxPrice, p.price)
    }
    if (p.rating != null) {
      acc.minRating = Math.min(acc.minRating, p.rating)
      acc.maxRating = Math.max(acc.maxRating, p.rating)
    }
    if (p.sales != null) {
      acc.minSales = Math.min(acc.minSales, p.sales)
      acc.maxSales = Math.max(acc.maxSales, p.sales)
    }
    const modelNum = extractNumericModel(p)
    if (modelNum != null) {
      acc.minModel = Math.min(acc.minModel, modelNum)
      acc.maxModel = Math.max(acc.maxModel, modelNum)
    }
    return acc
  }, initial)
}

function computeScoreForProduct({
  product,
  fuseResult,
  ranges,
  intents,
}) {
  const {
    minPrice,
    maxPrice,
    minRating,
    maxRating,
    minSales,
    maxSales,
    minModel,
    maxModel,
  } = ranges

  const textRelevance = fuseResult
    ? 1 - Math.min(1, fuseResult.score ?? 1)
    : 0

  const ratingScore = normalizeNumber(product.rating ?? 0, {
    min: Math.min(minRating, 0),
    max: Math.max(maxRating, 5),
  })

  const salesScore = normalizeNumber(product.sales ?? 0, {
    min: Math.min(minSales, 0),
    max: Math.max(maxSales, 100),
  })

  const inStockScore = product.stock > 0 ? 1 : 0

  const modelNum = extractNumericModel(product)
  const modelScore = modelNum != null
    ? normalizeNumber(modelNum, {
        min: minModel === Infinity ? modelNum : minModel,
        max: maxModel === -Infinity ? modelNum : maxModel,
      })
    : 0.5

  let priceScore = 0.5
  if (product.price != null && Number.isFinite(product.price)) {
    const normalizedPrice = normalizeNumber(product.price, {
      min: minPrice === Infinity ? product.price : minPrice,
      max: maxPrice === -Infinity ? product.price : maxPrice,
    })

    if (intents.cheapFirst) {
      priceScore = 1 - normalizedPrice
    } else if (intents.expensiveFirst) {
      priceScore = normalizedPrice
    } else if (intents.targetPrice != null) {
      const diff = Math.abs(product.price - intents.targetPrice)
      const maxRange = Math.max(maxPrice - minPrice, 1)
      priceScore = 1 - Math.min(1, diff / maxRange)
    } else {
      priceScore = 1 - normalizedPrice * 0.5
    }
  }

  const weights = {
    text: 0.45,
    rating: 0.2,
    sales: 0.1,
    stock: 0.1,
    price: 0.05,
    model: 0.1,
  }

  if (intents.latestFirst) {
    weights.model += 0.1
    weights.text -= 0.05
    weights.price -= 0.05
  }
  if (intents.cheapFirst || intents.targetPrice != null) {
    weights.price += 0.1
    weights.rating += 0.05
    weights.sales -= 0.05
  }

  const finalScore =
    weights.text * textRelevance +
    weights.rating * ratingScore +
    weights.sales * salesScore +
    weights.stock * inStockScore +
    weights.price * priceScore +
    weights.model * modelScore

  return finalScore
}

function rankProducts(products, query) {
  if (!products || products.length === 0) return []

  const intents = detectIntent(query)
  const ranges = computeFeatureRanges(products)
  const fuse = buildFuse(products)
  const fuseResults = query ? fuse.search(query) : products.map((p) => ({ item: p, score: 0.5 }))

  const scored = fuseResults.map((res) => {
    const product = res.item || res
    const score = computeScoreForProduct({
      product,
      fuseResult: res,
      ranges,
      intents,
    })

    return {
      product,
      score,
    }
  })

  scored.sort((a, b) => b.score - a.score)

  return scored.map(({ product }) => product)
}

module.exports = {
  rankProducts,
}

