const mongoose = require('mongoose')

const ProductSchema = new mongoose.Schema(
  {
    // Core fields
    title: { type: String, required: true, index: true },
    description: { type: String, default: '' },
    rating: { type: Number, min: 0, max: 5 },
    stock: { type: Number, default: 0 },
    price: { type: Number, required: true },
    mrp: { type: Number },
    currency: { type: String, default: 'Rupee' },

    // Ranking-related signals
    sales: { type: Number, default: 0 },
    returnRate: { type: Number, default: 0 },
    complaints: { type: Number, default: 0 },
    views: { type: Number, default: 0 },

    // Metadata (specs)
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Source info
    source: { type: String, default: 'seed-json' },
  },
  {
    timestamps: true,
  },
)

// Add a couple of helpful indexes
ProductSchema.index({ 'metadata.model': 1 })
ProductSchema.index({ price: 1 })
ProductSchema.index({ rating: -1, sales: -1 })

const ProductModel =
  mongoose.models.Product || mongoose.model('Product', ProductSchema)

async function connectMongo() {
  const uri = process.env.MONGODB_URI
  if (!uri) {
    throw new Error('MONGODB_URI is not set')
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  })

  return mongoose.connection
}

module.exports = {
  connectMongo,
  ProductModel,
}

