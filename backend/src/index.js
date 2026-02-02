const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const path = require('path')
const fs = require('fs')

const { Catalog } = require('./catalog')
const { rankProducts } = require('./ranking')

dotenv.config()

const app = express()
const catalog = new Catalog()

const DEFAULT_SEED_PATH =
  process.env.SEED_DATA_PATH ||
  path.join(__dirname, '../../dataCollection/products_data.json')

function normalizeProductFromJson(item) {
  if (!item || typeof item !== 'object') return null

  const {
    title,
    description = '',
    rating = null,
    stock = 0,
    price,
    mrp = null,
    currency = 'Rupee',
    metadata = {},
    units_sold,
    return_rate,
    num_complaints,
  } = item

  if (!title || price == null) {
    return null
  }

  return {
    title,
    description,
    rating,
    stock,
    price,
    mrp,
    currency,
    metadata,
    sales: units_sold,
    returnRate: return_rate,
    complaints: num_complaints,
    source: 'seed-json',
  }
}

function loadProductsFromFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return 0
  }

  const ext = path.extname(filePath).toLowerCase()
  let products = []

  if (ext === '.json') {
    const content = fs.readFileSync(filePath, 'utf8')
    const parsed = JSON.parse(content)
    if (!Array.isArray(parsed)) {
      throw new Error('Seed JSON must be an array of products')
    }
    products = parsed
      .map((item) => normalizeProductFromJson(item))
      .filter(Boolean)
  } else if (ext === '.csv') {
    const content = fs.readFileSync(filePath, 'utf8')
    const [headerLine, ...rows] = content.split('\n').filter(Boolean)
    const headers = headerLine.split(',').map((h) => h.trim())

    products = rows.map((line) => {
      const values = line.split(',').map((v) => v.trim())
      const obj = {}
      headers.forEach((h, idx) => {
        obj[h] = values[idx]
      })

      ;['price', 'mrp', 'rating', 'stock', 'sales', 'returnRate', 'complaints'].forEach(
        (field) => {
          if (obj[field] != null && obj[field] !== '') {
            const num = Number(obj[field])
            obj[field] = Number.isNaN(num) ? obj[field] : num
          }
        },
      )

      return obj
    })
  } else {
    throw new Error(`Unsupported seed file extension: ${ext}`)
  }

  const imported = catalog.bulkImport(products)
  return imported.length
}

function seedCatalogIfDataPresent() {
  try {
    const count = loadProductsFromFile(DEFAULT_SEED_PATH)
    if (count > 0) {
      // eslint-disable-next-line no-console
      console.log(`Seeded catalog with ${count} products from ${DEFAULT_SEED_PATH}`)
    }
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      // eslint-disable-next-line no-console
      console.error('Failed to seed catalog from seed file', err)
    }
  }
}

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.post('/api/v1/product', (req, res, next) => {
  try {
    const product = catalog.createProduct(req.body || {})
    return res.status(201).json({ productId: product.productId })
  } catch (err) {
    return next(err)
  }
})

app.put('/api/v1/product/meta-data', (req, res, next) => {
  try {
    const { productId, Metadata } = req.body || {}
    if (!productId) {
      const error = new Error('productId is required')
      error.statusCode = 400
      throw error
    }
    if (!Metadata || typeof Metadata !== 'object') {
      const error = new Error('Metadata object is required')
      error.statusCode = 400
      throw error
    }

    const updated = catalog.updateMetadata(productId, Metadata)
    return res.json({
      productId: updated.productId,
      Metadata: updated.metadata,
    })
  } catch (err) {
    return next(err)
  }
})

app.get('/api/v1/search/product', (req, res, next) => {
  try {
    const { query } = req.query
    if (!query || typeof query !== 'string') {
      const error = new Error('query parameter is required')
      error.statusCode = 400
      throw error
    }

    const allProducts = catalog.getAll()
    const ranked = rankProducts(allProducts, query)

    const responseData = ranked.map((p) => ({
      productId: p.productId,
      title: p.title,
      description: p.description,
      mrp: p.mrp ?? p.price,
      Sellingprice: p.price,
      Metadata: p.metadata,
      stock: p.stock,
    }))

    return res.json({ data: responseData })
  } catch (err) {
    return next(err)
  }
})

app.post('/api/v1/catalog/import', (req, res, next) => {
  try {
    const { products } = req.body || {}
    if (!Array.isArray(products)) {
      const error = new Error('products array is required')
      error.statusCode = 400
      throw error
    }

    const imported = catalog.bulkImport(products)
    return res.status(201).json({ importedCount: imported.length })
  } catch (err) {
    return next(err)
  }
})

app.post('/api/v1/catalog/import-csv', (req, res, next) => {
  try {
    const { path: dataPath } = req.body || {}
    if (!dataPath || typeof dataPath !== 'string') {
      const error = new Error('path to data file is required')
      error.statusCode = 400
      throw error
    }

    const repoRoot = path.join(__dirname, '..', '..')
    const absolutePath = path.isAbsolute(dataPath)
      ? dataPath
      : path.join(repoRoot, dataPath)

    if (!fs.existsSync(absolutePath)) {
      const error = new Error(`Data file not found at ${absolutePath}`)
      error.statusCode = 404
      throw error
    }

    const importedCount = loadProductsFromFile(absolutePath)
    return res.status(201).json({ importedCount })
  } catch (err) {
    return next(err)
  }
})

app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }

  const status = err.statusCode || 500
  const message =
    status === 500 ? 'Internal server error' : err.message || 'Request failed'

  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.error(err)
  }

  return res.status(status).json({
    error: message,
  })
})

const PORT = process.env.PORT || 4000

seedCatalogIfDataPresent()

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Search backend listening on port ${PORT}`)
})

