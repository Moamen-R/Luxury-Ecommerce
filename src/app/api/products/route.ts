import { NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { seedDatabaseIfEmpty } from "@/db/seed";
import { eq, like, or, and } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    // Seed database if empty on the first request
    await seedDatabaseIfEmpty();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const collection = searchParams.get("collection");
    const query = searchParams.get("q");
    const featured = searchParams.get("featured");

    let conditions = [];

    if (category && category !== "all") {
      conditions.push(eq(products.category, category.toLowerCase()));
    }

    if (collection) {
      conditions.push(eq(products.collectionName, collection));
    }

    if (featured === "true") {
      conditions.push(eq(products.featured, true));
    }

    if (query) {
      conditions.push(
        or(
          like(products.name, `%${query}%`),
          like(products.description, `%${query}%`),
          like(products.collectionName, `%${query}%`)
        )
      );
    }

    let results;
    if (conditions.length > 0) {
      results = await db
        .select()
        .from(products)
        .where(and(...conditions));
    } else {
      results = await db.select().from(products);
    }

    return NextResponse.json({ success: true, products: results });
  } catch (error: any) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
