/* eslint-disable no-console */
const path = require('path')
const fs = require('fs')

const { connectMongo, ProductModel } = require('./db')

const DEFAULT_JSON_PATH =
  process.env.SEED_DATA_PATH ||
  path.join(__dirname, '../../dataCollection/products_data.json')

function mapJsonItemToDoc(item) {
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
    views,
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
    sales: units_sold ?? 0,
    returnRate: return_rate ?? 0,
    complaints: num_complaints ?? 0,
    views: views ?? 0,
    source: 'products_data.json',
  }
}

async function run() {
  try {
    const filePath = DEFAULT_JSON_PATH

    if (!fs.existsSync(filePath)) {
      console.error(`Seed file not found at: ${filePath}`)
      process.exit(1)
    }

    const raw = fs.readFileSync(filePath, 'utf8')
    const json = JSON.parse(raw)

    if (!Array.isArray(json)) {
      console.error('Seed JSON must be an array of products')
      process.exit(1)
    }

    const docs = json
      .map((item) => mapJsonItemToDoc(item))
      .filter(Boolean)

    if (!docs.length) {
      console.error('No valid products found in seed JSON')
      process.exit(1)
    }

    await connectMongo()
    console.log('Connected to MongoDB')

    const result = await ProductModel.bulkWrite(
      docs.map((doc) => ({
        updateOne: {
          filter: { title: doc.title, price: doc.price },
          update: { $set: doc },
          upsert: true,
        },
      })),
    )

    console.log('MongoDB bulk upsert summary:', {
      matched: result.matchedCount,
      modified: result.modifiedCount,
      upserted: result.upsertedCount,
    })

    process.exit(0)
  } catch (err) {
    console.error('Failed to seed MongoDB', err)
    process.exit(1)
  }
}

run()

