import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerEmail,
      shippingAddress,
      shippingCity,
      shippingPostalCode,
      shippingCountry,
      totalAmount,
      items
    } = body;

    if (!customerName || !customerEmail || !shippingAddress || !shippingCity || !shippingPostalCode || !shippingCountry || !items || items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please fill in all required shipping and product details." },
        { status: 400 }
      );
    }

    // Generate a premium order number: e.g. MAISON-2026-K9F2
    const randomHex = Math.floor(1000 + Math.random() * 9000).toString(16).toUpperCase();
    const orderNumber = `MAISON-2026-${randomHex}`;

    // Insert order into the database
    const newOrder = await db.insert(orders).values({
      orderNumber,
      customerName,
      customerEmail: customerEmail.toLowerCase(),
      shippingAddress,
      shippingCity,
      shippingPostalCode,
      shippingCountry,
      totalAmount,
      items,
      status: "processing",
      paymentStatus: "paid"
    }).returning();

    // Optionally update inventory stock for the products
    for (const item of items) {
      try {
        await db.update(products)
          .set({
            stock: sql`GREATEST(${products.stock} - ${item.quantity}, 0)`
          })
          .where(eq(products.id, item.productId));
      } catch (err) {
        console.error(`Failed to update stock for product ${item.productId}:`, err);
      }
    }

    return NextResponse.json({
      success: true,
      order: newOrder[0]
    });
  } catch (error: any) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");
    const orderNumber = searchParams.get("orderNumber");

    if (orderNumber) {
      // Fetch specific order by tracking number
      const result = await db
        .select()
        .from(orders)
        .where(eq(orders.orderNumber, orderNumber.trim()));

      if (result.length === 0) {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, order: result[0] });
    }

    if (email) {
      // Fetch all orders for a customer email
      const results = await db
        .select()
        .from(orders)
        .where(eq(orders.customerEmail, email.toLowerCase().trim()))
        .orderBy(sql`${orders.createdAt} DESC`);

      return NextResponse.json({ success: true, orders: results });
    }

    return NextResponse.json({ success: false, error: "Missing email or orderNumber query parameter" }, { status: 400 });
  } catch (error: any) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
