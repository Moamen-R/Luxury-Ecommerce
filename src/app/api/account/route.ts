import { NextResponse } from "next/server";
import { db } from "@/db";
import { userAccounts } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, email, password, name, phone, preferredLanguage } = body;

    if (!action) {
      return NextResponse.json({ success: false, error: "Action is required" }, { status: 400 });
    }

    const cleanEmail = email?.toLowerCase().trim();

    if (action === "login") {
      if (!cleanEmail || !password) {
        return NextResponse.json({ success: false, error: "Email and password are required" }, { status: 400 });
      }

      const users = await db
        .select()
        .from(userAccounts)
        .where(eq(userAccounts.email, cleanEmail));

      if (users.length === 0) {
        return NextResponse.json({ success: false, error: "No account found with this email. Please register." }, { status: 401 });
      }

      const user = users[0];
      if (user.password !== password) {
        return NextResponse.json({ success: false, error: "Incorrect password." }, { status: 401 });
      }

      // Return user without password
      const { password: _, ...safeUser } = user;
      return NextResponse.json({ success: true, user: safeUser });
    }

    if (action === "register") {
      if (!cleanEmail || !password || !name) {
        return NextResponse.json({ success: false, error: "Name, email, and password are required." }, { status: 400 });
      }

      // Check if user already exists
      const existing = await db
        .select()
        .from(userAccounts)
        .where(eq(userAccounts.email, cleanEmail));

      if (existing.length > 0) {
        return NextResponse.json({ success: false, error: "An account with this email already exists." }, { status: 400 });
      }

      // Randomly assign a luxury loyalty tier to make it fun and premium
      const tiers = ["Maison Privé", "Signature Member", "Elite Client"];
      const randomTier = tiers[Math.floor(Math.random() * tiers.length)];

      const newUser = await db.insert(userAccounts).values({
        email: cleanEmail,
        password, // Simulating plain text for demo ease
        name,
        phone: phone || "",
        preferredLanguage: preferredLanguage || "English",
        tier: randomTier
      }).returning();

      const { password: _, ...safeUser } = newUser[0];
      return NextResponse.json({ success: true, user: safeUser, message: "Welcome to the Maison." });
    }

    if (action === "update") {
      if (!cleanEmail) {
        return NextResponse.json({ success: false, error: "Email is required to update account." }, { status: 400 });
      }

      const updatedUsers = await db
        .update(userAccounts)
        .set({
          name,
          phone,
          preferredLanguage
        })
        .where(eq(userAccounts.email, cleanEmail))
        .returning();

      if (updatedUsers.length === 0) {
        return NextResponse.json({ success: false, error: "User not found." }, { status: 404 });
      }

      const { password: _, ...safeUser } = updatedUsers[0];
      return NextResponse.json({ success: true, user: safeUser, message: "Profile updated successfully." });
    }

    return NextResponse.json({ success: false, error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    console.error("Error in account API:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
