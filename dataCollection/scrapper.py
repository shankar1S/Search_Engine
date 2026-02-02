import os
import random

import pandas as pd


def generate_synthetic_products(n: int = 40) -> list[dict]:
  """
  Generate synthetic iPhone + accessory products in the same shape
  as the PDF assignment expects.

  Columns:
    - title
    - description
    - rating
    - stock
    - price
    - mrp
    - currency
    - sales
    - returnRate
    - complaints
    - source
  """

  phone_models = [
    {"model": "iPhone 13", "base_price": 55000},
    {"model": "iPhone 13 Pro", "base_price": 78000},
    {"model": "iPhone 14", "base_price": 65000},
    {"model": "iPhone 14 Pro", "base_price": 90000},
    {"model": "iPhone 15", "base_price": 75000},
    {"model": "iPhone 15 Pro", "base_price": 105000},
    {"model": "iPhone 16", "base_price": 88000},
    {"model": "iPhone 16 Pro", "base_price": 120000},
  ]

  storages = ["64GB", "128GB", "256GB", "512GB"]
  colors = ["black", "white", "blue", "red", "green", "purple"]

  accessories = [
    {"type": "Mobile cover", "base_price": 799},
    {"type": "Tempered glass", "base_price": 499},
    {"type": "Charger", "base_price": 1499},
    {"type": "MagSafe case", "base_price": 2199},
    {"type": "Power bank", "base_price": 2999},
  ]

  products: list[dict] = []

  # Generate phone SKUs
  while len(products) < n - 10:
    phone = random.choice(phone_models)
    storage = random.choice(storages)
    color = random.choice(colors)

    model = phone["model"]
    base_price = phone["base_price"]

    # Adjust price slightly by storage
    storage_factor = {
      "64GB": 0,
      "128GB": 5000,
      "256GB": 12000,
      "512GB": 22000,
    }[storage]

    price = base_price + storage_factor + random.randint(-2000, 2000)
    mrp = int(price * random.uniform(1.05, 1.2))

    rating = round(random.uniform(3.5, 5.0), 1)
    stock = random.randint(0, 150)
    sales = random.randint(50, 5000)
    return_rate = round(random.uniform(0.0, 0.15), 2)
    complaints = random.randint(0, 150)

    title = f"{model} {storage} {color.capitalize()}"
    description = f"This is an {model} {storage} {color} colour"

    products.append(
      {
        "title": title,
        "description": description,
        "rating": rating,
        "stock": stock,
        "price": price,
        "mrp": mrp,
        "currency": "Rupee",
        "sales": sales,
        "returnRate": return_rate,
        "complaints": complaints,
        "source": "synthetic",
      }
    )

  # Generate accessories for last few rows (covers, chargers, etc.)
  while len(products) < n:
    acc = random.choice(accessories)
    phone = random.choice(phone_models)

    title = f"{phone['model']} {acc['type']} {random.choice(colors).capitalize()}"
    price = acc["base_price"] + random.randint(-200, 300)
    mrp = int(price * random.uniform(1.05, 1.3))

    rating = round(random.uniform(3.8, 5.0), 1)
    stock = random.randint(10, 500)
    sales = random.randint(100, 8000)
    return_rate = round(random.uniform(0.0, 0.1), 2)
    complaints = random.randint(0, 80)

    description = f"This is a {acc['type'].lower()} for {phone['model']}"

    products.append(
      {
        "title": title,
        "description": description,
        "rating": rating,
        "stock": stock,
        "price": price,
        "mrp": mrp,
        "currency": "Rupee",
        "sales": sales,
        "returnRate": return_rate,
        "complaints": complaints,
        "source": "synthetic",
      }
    )

  return products


if __name__ == "__main__":
  synthetic = generate_synthetic_products(n=40)

  os.makedirs("data", exist_ok=True)

  df = pd.DataFrame(synthetic)
  df.to_csv("data/products.csv", index=False)

  print("Saved:", len(df), "synthetic products to data/products.csv")
