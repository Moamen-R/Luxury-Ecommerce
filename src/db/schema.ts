import { pgTable, serial, text, integer, boolean, timestamp, jsonb, numeric } from "drizzle-orm/pg-core";

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  price: integer("price").notNull(), // Price in USD
  description: text("description").notNull(),
  details: text("details").notNull(), // Semicolon-separated values: "100% Cashmere; Dry clean only; Made in Italy; Relaxed fit"
  imageUrl: text("image_url").notNull(), // Primary image
  images: text("images").array().notNull(), // Additional images for product details page
  category: text("category").notNull(), // "outerwear", "knitwear", "tailoring", "accessories"
  collectionName: text("collection_name").notNull(), // "L'Étoile Noir", "Aura of Dawn", "Maison Heritage"
  colors: text("colors").array().notNull(), // ["Ivory", "Sable", "Obsidian Black"]
  sizes: text("sizes").array().notNull(), // ["XS", "S", "M", "L", "XL"]
  stock: integer("stock").notNull().default(10),
  rating: numeric("rating").notNull().default("5.0"),
  featured: boolean("featured").notNull().default(false),
  newArrival: boolean("new_arrival").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  shippingAddress: text("shipping_address").notNull(),
  shippingCity: text("shipping_city").notNull(),
  shippingPostalCode: text("shipping_postal_code").notNull(),
  shippingCountry: text("shipping_country").notNull(),
  totalAmount: integer("total_amount").notNull(), // Total price in USD
  status: text("status").notNull().default("processing"), // "pending", "processing", "shipped", "delivered"
  paymentStatus: text("payment_status").notNull().default("paid"), // "paid", "unpaid"
  items: jsonb("items").notNull(), // Array of { productId, name, price, quantity, color, size, imageUrl }
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const wishlist = pgTable("wishlist", {
  id: serial("id").primaryKey(),
  sessionId: text("session_id").notNull(), // Client-generated UUID to store guest sessions
  productId: integer("product_id").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const userAccounts = pgTable("user_accounts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(), // Simulated plain/hash for account experience
  name: text("name").notNull(),
  phone: text("phone"),
  preferredLanguage: text("preferred_language").default("English"),
  tier: text("tier").default("Maison Privé"), // Loyalty status tier: "Maison Privé", "Signature", "Elite"
  createdAt: timestamp("created_at").notNull().defaultNow(),
});
