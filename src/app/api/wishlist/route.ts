import { NextResponse } from "next/server";
import { db } from "@/db";
import { wishlist, products } from "@/db/schema";
import { eq, and } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!sessionId) {
      return NextResponse.json({ success: false, error: "Session ID is required" }, { status: 400 });
    }

    // Join wishlist with products to return full product details
    const wishlistItems = await db
      .select({
        wishlistId: wishlist.id,
        product: products
      })
      .from(wishlist)
      .innerJoin(products, eq(wishlist.productId, products.id))
      .where(eq(wishlist.sessionId, sessionId));

    const formattedProducts = wishlistItems.map(item => item.product);

    return NextResponse.json({ success: true, wishlist: formattedProducts });
  } catch (error: any) {
    console.error("Error fetching wishlist:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sessionId, productId } = body;

    if (!sessionId || !productId) {
      return NextResponse.json(
        { success: false, error: "Session ID and Product ID are required" },
        { status: 400 }
      );
    }

    // Check if the item already exists in the wishlist
    const existing = await db
      .select()
      .from(wishlist)
      .where(
        and(
          eq(wishlist.sessionId, sessionId),
          eq(wishlist.productId, productId)
        )
      );

    let wasAdded = false;

    if (existing.length > 0) {
      // Remove it (toggle off)
      await db
        .delete(wishlist)
        .where(
          and(
            eq(wishlist.sessionId, sessionId),
            eq(wishlist.productId, productId)
          )
        );
    } else {
      // Add it (toggle on)
      await db.insert(wishlist).values({
        sessionId,
        productId
      });
      wasAdded = true;
    }

    // Fetch the updated wishlist
    const wishlistItems = await db
      .select({
        product: products
      })
      .from(wishlist)
      .innerJoin(products, eq(wishlist.productId, products.id))
      .where(eq(wishlist.sessionId, sessionId));

    const formattedProducts = wishlistItems.map(item => item.product);

    return NextResponse.json({
      success: true,
      added: wasAdded,
      wishlist: formattedProducts
    });
  } catch (error: any) {
    console.error("Error updating wishlist:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
