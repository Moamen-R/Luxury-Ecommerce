import { db } from "./index";
import { products } from "./schema";
import { sql } from "drizzle-orm";

const luxuryProducts = [
  {
    name: "The Cashmere Trench Coat",
    slug: "cashmere-trench-coat",
    price: 1850,
    description: "An iconic double-breasted trench coat tailored in Italy from ultra-soft, double-faced cashmere. A timeless silhouette featuring structured shoulders, a refined waist belt, and signature horn buttons.",
    details: "100% Mongolian Cashmere;Professionally dry clean only;Handcrafted in Milan, Italy;True to size, relaxed silhouette;Model is 178cm/5'10\" wearing size S",
    imageUrl: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80"
    ],
    category: "outerwear",
    collectionName: "Maison Heritage",
    colors: ["Alabaster Ivory", "Sable Camel", "Obsidian Black"],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 8,
    rating: "4.9",
    featured: true,
    newArrival: true
  },
  {
    name: "Silk Slip Dress in Champagne",
    slug: "silk-slip-dress-champagne",
    price: 920,
    description: "Crafted from heavy-weight, sand-washed silk satin that drapes fluidly along the body. Featuring a delicate cowl neckline, adjustable bias-cut straps, and an elegant low-back detail.",
    details: "100% Organic Mulberry Silk;Hand wash cold or dry clean;Made in France;Bias-cut for a fluid, body-skimming fit;Model is 175cm/5'9\" wearing size S",
    imageUrl: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
    ],
    category: "ready-to-wear",
    collectionName: "L'Étoile Noir",
    colors: ["Champagne Gold", "Pearl Ivory", "Midnight Noir"],
    sizes: ["XS", "S", "M", "L"],
    stock: 12,
    rating: "4.8",
    featured: true,
    newArrival: false
  },
  {
    name: "Tailored Wool Double-Breasted Blazer",
    slug: "tailored-wool-double-breasted-blazer",
    price: 1450,
    description: "A masterful expression of tailoring. Cut from premium virgin wool crepe with sharp padded shoulders, peaked lapels, and a nipped-in waist that creates a powerful, feminine silhouette.",
    details: "100% Virgin Wool;Lining: 100% Silk;Dry clean only;Tailored in Naples, Italy;Structured fit;Model is 180cm/5'11\" wearing size S",
    imageUrl: "https://images.unsplash.com/photo-1548624149-f8b1735cf715?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1548624149-f8b1735cf715?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80"
    ],
    category: "tailoring",
    collectionName: "Maison Heritage",
    colors: ["Obsidian Black", "Pure Ivory", "Midnight Navy"],
    sizes: ["S", "M", "L", "XL"],
    stock: 6,
    rating: "5.0",
    featured: true,
    newArrival: true
  },
  {
    name: "Asymmetrical Knit Ribbed Sweater",
    slug: "asymmetrical-knit-ribbed-sweater",
    price: 680,
    description: "An exquisite ribbed knit sweater spun from a luxurious blend of merino wool and silk. Designed with a sculptural off-the-shoulder neckline and extended sleeves for an effortless, artistic drape.",
    details: "70% Merino Wool, 30% Silk;Dry clean or hand wash flat;Spun in Japan;Slim fit with elegant stretch;Model is 176cm/5'9\" wearing size S",
    imageUrl: "https://images.unsplash.com/photo-1574164904299-3a102b110380?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1574164904299-3a102b110380?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1614975058789-41316d0e2e9c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=800&q=80"
    ],
    category: "knitwear",
    collectionName: "Aura of Dawn",
    colors: ["Oatmeal Melange", "Alabaster Ivory", "Sable Brown"],
    sizes: ["XS", "S", "M", "L"],
    stock: 15,
    rating: "4.7",
    featured: false,
    newArrival: true
  },
  {
    name: "The Heritage Leather Handbag",
    slug: "heritage-leather-handbag",
    price: 2450,
    description: "Handcrafted from full-grain, vegetable-tanned calfskin leather. Featuring a structured architectural silhouette, hand-painted edges, a luxurious suede-lined interior, and custom 24k gold-plated hardware.",
    details: "100% Calfskin Leather;Lining: 100% Suede;Made in Florence, Italy;Comes with a protective dust bag and certificate;Dimensions: 25cm x 18cm x 10cm",
    imageUrl: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
    ],
    category: "accessories",
    collectionName: "Maison Heritage",
    colors: ["Cognac Gold", "Obsidian Black", "Alabaster Ivory"],
    sizes: ["One Size"],
    stock: 5,
    rating: "4.9",
    featured: true,
    newArrival: false
  },
  {
    name: "The Silk Pleated Trouser",
    slug: "silk-pleated-trouser",
    price: 850,
    description: "High-waisted wide-leg trousers cut from premium silk-wool gazar. Exquisitely structured with deep double front pleats, pressed creases, and a concealed fastening for a clean, elongated line.",
    details: "60% Silk, 40% Virgin Wool;Dry clean only;Made in Italy;High-rise, wide-leg tailored fit;Model is 178cm/5'10\" wearing size S",
    imageUrl: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80"
    ],
    category: "tailoring",
    collectionName: "Aura of Dawn",
    colors: ["Pure Ivory", "Obsidian Black", "Taupe Grey"],
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 10,
    rating: "4.8",
    featured: false,
    newArrival: true
  },
  {
    name: "Aura Cashmere Turtleneck",
    slug: "aura-cashmere-turtleneck",
    price: 790,
    description: "An exceptionally soft turtleneck knitted from premium grade-A cashmere. Features a relaxed body, elegant dropped shoulders, and fine ribbed trims for ultimate comfort and sophistication.",
    details: "100% Grade-A Cashmere;Hand wash cold or dry clean;Spun in Scotland;Relaxed silhouette;Model is 175cm/5'9\" wearing size M",
    imageUrl: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80"
    ],
    category: "knitwear",
    collectionName: "Aura of Dawn",
    colors: ["Sable Camel", "Alabaster Ivory", "Slate Grey"],
    sizes: ["S", "M", "L", "XL"],
    stock: 14,
    rating: "4.9",
    featured: false,
    newArrival: false
  },
  {
    name: "Maison Statement Gold Cuff",
    slug: "maison-statement-gold-cuff",
    price: 520,
    description: "A sculptural, bold brass cuff plated in brilliant 24k yellow gold. Featuring a fluid, organic shape that mirrors modern architectural lines. Engraved with the Maison's discrete signature inside.",
    details: "24k Gold-Plated Brass;Avoid contact with water and perfumes;Hand-burnished in Paris, France;Adjustable slip-on design;Width: 4cm; Comes in a premium gift box",
    imageUrl: "https://images.unsplash.com/photo-1611085583191-a3b1a30a5a40?auto=format&fit=crop&w=800&q=80",
    images: [
      "https://images.unsplash.com/photo-1611085583191-a3b1a30a5a40?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80"
    ],
    category: "accessories",
    collectionName: "L'Étoile Noir",
    colors: ["24k Gold", "Sterling Silver"],
    sizes: ["One Size"],
    stock: 20,
    rating: "5.0",
    featured: true,
    newArrival: true
  }
];

export async function seedDatabaseIfEmpty() {
  try {
    // Check if products exist
    const countResult = await db.execute(sql`SELECT COUNT(*) FROM products`);
    const count = parseInt(countResult.rows[0]?.count as string || "0", 10);

    if (count === 0) {
      console.log("Seeding luxury products into the database...");
      for (const item of luxuryProducts) {
        await db.insert(products).values(item);
      }
      console.log("Seeding completed successfully.");
    }
  } catch (error) {
    console.error("Database seeding failed:", error);
  }
}
