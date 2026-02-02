// In-memory catalog store
class Catalog {
  constructor() {
    this.products = new Map()
    this.nextNumericId = 1
  }

  createProduct(payload) {
    const productId = this.nextNumericId++

    const {
      title,
      description = '',
      rating = null,
      stock = 0,
      price,
      mrp = null,
      currency = 'Rupee',
      sales = 0,
      returnRate = null,
      complaints = 0,
      source = 'custom',
      metadata = {},
    } = payload

    if (!title || typeof title !== 'string') {
      const error = new Error('Product title is required')
      error.statusCode = 400
      throw error
    }

    if (price == null || Number.isNaN(Number(price))) {
      const error = new Error('Product price is required and must be a number')
      error.statusCode = 400
      throw error
    }

    const product = {
      productId,
      title,
      description,
      rating: rating != null ? Number(rating) : null,
      stock: Number(stock) || 0,
      price: Number(price),
      mrp: mrp != null ? Number(mrp) : null,
      currency,
      sales: Number(sales) || 0,
      returnRate: returnRate != null ? Number(returnRate) : null,
      complaints: Number(complaints) || 0,
      source,
      metadata: { ...metadata },
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    this.products.set(productId, product)
    return product
  }

  updateMetadata(productId, metadataUpdate) {
    const id = Number(productId)
    const existing = this.products.get(id)

    if (!existing) {
      const error = new Error(`Product with id ${productId} not found`)
      error.statusCode = 404
      throw error
    }

    existing.metadata = {
      ...existing.metadata,
      ...metadataUpdate,
    }
    existing.updatedAt = new Date()

    this.products.set(id, existing)
    return existing
  }

  bulkImport(productsArray = []) {
    const imported = []
    for (const raw of productsArray) {
      try {
        const created = this.createProduct(raw)
        imported.push(created)
      } catch (_) {
        // Skip invalid rows
      }
    }
    return imported
  }

  getAll() {
    return Array.from(this.products.values())
  }
}

module.exports = {
  Catalog,
}

