"use client";

import React, { useState, useEffect } from "react";
import {
  ShoppingBag,
  Heart,
  User,
  Search,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  Check,
  Lock,
  CreditCard,
  Truck,
  Gift,
  Star,
  SlidersHorizontal,
  Trash2,
  RefreshCw,
  Eye,
  ShieldCheck,
  MapPin,
  Sparkles
} from "lucide-react";

// Types matching Drizzle schema
interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  description: string;
  details: string; // Semicolon-separated
  imageUrl: string;
  images: string[];
  category: string;
  collectionName: string;
  colors: string[];
  sizes: string[];
  stock: number;
  rating: string;
  featured: boolean;
  newArrival: boolean;
  createdAt: string;
}

interface CartItem {
  product: Product;
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}

interface Order {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  items: any[];
  createdAt: string;
}

interface UserAccount {
  id: number;
  email: string;
  name: string;
  phone?: string;
  preferredLanguage: string;
  tier: string;
  createdAt: string;
}

export default function LuxuryStorefront() {
  // Navigation & View State
  const [currentView, setCurrentView] = useState<
    "home" | "shop" | "product-detail" | "wishlist" | "checkout" | "account" | "order-tracking"
  >("home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Data State
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [wishlistList, setWishlistList] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState("");

  // Shop Filters State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<number>(3000);
  const [selectedColorFilter, setSelectedColorFilter] = useState<string | null>(null);

  // Selected Product (for Detail view)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [detailColor, setDetailColor] = useState("");
  const [detailSize, setDetailSize] = useState("");
  const [detailQuantity, setDetailQuantity] = useState(1);
  const [activeDetailTab, setActiveDetailTab] = useState<"details" | "shipping" | "fit">("details");

  // Cart & Promo Code State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0); // e.g. 0.20 for 20%
  const [promoError, setPromoError] = useState("");

  // Checkout Form State
  const [checkoutStep, setCheckoutStep] = useState(1); // 1: Shipping, 2: Delivery, 3: Payment, 4: Success
  const [shippingForm, setShippingForm] = useState({
    name: "",
    email: "",
    address: "",
    city: "",
    postalCode: "",
    country: "United States",
    deliverySpeed: "standard" // "standard" = $0, "express" = $35
  });
  const [paymentForm, setPaymentForm] = useState({
    cardName: "",
    cardNumber: "",
    cardExpiry: "",
    cardCvv: ""
  });
  const [cardFocused, setCardFocused] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  // Account & Auth State
  const [user, setUser] = useState<UserAccount | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({
    email: "",
    password: "",
    name: "",
    phone: ""
  });
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Guest Order Tracking State
  const [trackingNumberInput, setTrackingNumberInput] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [isTrackingLoading, setIsTrackingLoading] = useState(false);

  // SSR Hydration Protection
  const [mounted, setMounted] = useState(false);

  // Initialize session, load cart and wishlist
  useEffect(() => {
    setMounted(true);

    // Generate/Retrieve unique session ID for wishlist persistence
    let localSession = localStorage.getItem("maison_session_id");
    if (!localSession) {
      localSession = "session_" + Math.random().toString(36).substring(2, 15);
      localStorage.setItem("maison_session_id", localSession);
    }
    setSessionId(localSession);

    // Retrieve cart from localStorage
    const savedCart = localStorage.getItem("maison_cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error("Error parsing cart", e);
      }
    }

    // Retrieve user from localStorage if logged in
    const savedUser = localStorage.getItem("maison_user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Error parsing user", e);
      }
    }

    // Fetch initial products
    fetchProducts();
  }, []);

  // Sync wishlist whenever sessionId is ready
  useEffect(() => {
    if (sessionId) {
      fetchWishlist();
    }
  }, [sessionId]);

  // Sync cart to localStorage on change
  useEffect(() => {
    if (mounted) {
      localStorage.setItem("maison_cart", JSON.stringify(cart));
    }
  }, [cart, mounted]);

  // Fetch orders when user changes
  useEffect(() => {
    if (user?.email) {
      fetchUserOrders();
    } else {
      setUserOrders([]);
    }
  }, [user]);

  const fetchProducts = async (filters: { category?: string; collection?: string; q?: string } = {}) => {
    setLoading(true);
    try {
      let url = "/api/products?";
      if (filters.category && filters.category !== "all") url += `category=${filters.category}&`;
      if (filters.collection) url += `collection=${encodeURIComponent(filters.collection)}&`;
      if (filters.q) url += `q=${encodeURIComponent(filters.q)}&`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setProductsList(data.products);
      }
    } catch (err) {
      console.error("Error fetching products:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWishlist = async () => {
    if (!sessionId) return;
    try {
      const res = await fetch(`/api/wishlist?sessionId=${sessionId}`);
      const data = await res.json();
      if (data.success) {
        setWishlistList(data.wishlist);
      }
    } catch (err) {
      console.error("Error fetching wishlist:", err);
    }
  };

  const toggleWishlist = async (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!sessionId) return;

    try {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, productId: product.id })
      });
      const data = await res.json();
      if (data.success) {
        setWishlistList(data.wishlist);
      }
    } catch (err) {
      console.error("Error toggling wishlist:", err);
    }
  };

  const fetchUserOrders = async () => {
    if (!user?.email) return;
    setIsLoadingOrders(true);
    try {
      const res = await fetch(`/api/orders?email=${encodeURIComponent(user.email)}`);
      const data = await res.json();
      if (data.success) {
        setUserOrders(data.orders);
      }
    } catch (err) {
      console.error("Error fetching user orders:", err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  // Cart Actions
  const addToCart = (product: Product, size: string, color: string, qty: number = 1) => {
    if (!size || size === "") {
      alert("Please select a size.");
      return;
    }
    if (!color || color === "") {
      alert("Please select a color.");
      return;
    }

    const existingIndex = cart.findIndex(
      (item) =>
        item.product.id === product.id &&
        item.selectedSize === size &&
        item.selectedColor === color
    );

    if (existingIndex > -1) {
      const updatedCart = [...cart];
      updatedCart[existingIndex].quantity += qty;
      setCart(updatedCart);
    } else {
      setCart([...cart, { product, quantity: qty, selectedSize: size, selectedColor: color }]);
    }

    setCartOpen(true); // Open the cart slide-over to show immediate feedback
  };

  const removeFromCart = (index: number) => {
    const updatedCart = cart.filter((_, i) => i !== index);
    setCart(updatedCart);
  };

  const updateCartQty = (index: number, newQty: number) => {
    if (newQty < 1) return;
    const updatedCart = [...cart];
    updatedCart[index].quantity = newQty;
    setCart(updatedCart);
  };

  const applyPromo = () => {
    setPromoError("");
    setPromoApplied(false);
    setDiscountPercent(0);

    if (promoCode.toUpperCase() === "MAISON20") {
      setPromoApplied(true);
      setDiscountPercent(0.20);
    } else if (promoCode.toUpperCase() === "WELCOME10") {
      setPromoApplied(true);
      setDiscountPercent(0.10);
    } else if (promoCode.toUpperCase() === "MAISONVIP") {
      setPromoApplied(true);
      setDiscountPercent(0.25);
    } else if (promoCode.trim() === "") {
      setPromoError("Please enter a code");
    } else {
      setPromoError("Invalid promotional code");
    }
  };

  // Cart Calculations
  const getSubtotal = () => {
    return cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  };

  const getDiscountAmount = () => {
    return Math.round(getSubtotal() * discountPercent);
  };

  const getShippingCost = () => {
    if (shippingForm.deliverySpeed === "express") {
      return 35;
    }
    return 0; // Complimentary Signature Delivery
  };

  const getTotal = () => {
    return getSubtotal() - getDiscountAmount() + getShippingCost();
  };

  // View Product Detail Helper
  const viewProduct = (product: Product) => {
    setSelectedProduct(product);
    setDetailColor(product.colors[0] || "");
    setDetailSize(product.sizes[0] || "");
    setDetailQuantity(1);
    setCurrentView("product-detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handle Checkout Order Submission
  const submitOrder = async () => {
    if (!shippingForm.name || !shippingForm.email || !shippingForm.address || !shippingForm.city || !shippingForm.postalCode) {
      alert("Please fill in all shipping details.");
      return;
    }

    setIsSubmittingOrder(true);
    try {
      const orderItems = cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        price: item.product.price,
        quantity: item.quantity,
        color: item.selectedColor,
        size: item.selectedSize,
        imageUrl: item.product.imageUrl
      }));

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: shippingForm.name,
          customerEmail: shippingForm.email,
          shippingAddress: shippingForm.address,
          shippingCity: shippingForm.city,
          shippingPostalCode: shippingForm.postalCode,
          shippingCountry: shippingForm.country,
          totalAmount: getTotal(),
          items: orderItems
        })
      });

      const data = await response.json();
      if (data.success) {
        setPlacedOrder(data.order);
        setCart([]); // Clear cart
        setCheckoutStep(4); // Advance to success step
        fetchWishlist(); // Refresh wishlist
        if (user) {
          fetchUserOrders(); // Refresh user account orders if logged in
        }
      } else {
        alert("Order error: " + data.error);
      }
    } catch (err) {
      console.error("Error submitting order:", err);
      alert("An error occurred while placing your order. Please try again.");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Handle Login / Registration
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthSuccess("");

    if (authMode === "login") {
      if (!authForm.email || !authForm.password) {
        setAuthError("Please fill in all fields.");
        return;
      }

      try {
        const res = await fetch("/api/account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "login",
            email: authForm.email,
            password: authForm.password
          })
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user);
          localStorage.setItem("maison_user", JSON.stringify(data.user));
          setAuthSuccess("Logged in successfully. Welcome back.");
          // Pre-fill shipping form if empty
          setShippingForm(prev => ({
            ...prev,
            name: data.user.name,
            email: data.user.email,
            phone: data.user.phone || ""
          }));
        } else {
          setAuthError(data.error || "Login failed.");
        }
      } catch (err) {
        setAuthError("An error occurred. Please try again.");
      }
    } else {
      if (!authForm.name || !authForm.email || !authForm.password) {
        setAuthError("Please fill in all required fields.");
        return;
      }

      try {
        const res = await fetch("/api/account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "register",
            name: authForm.name,
            email: authForm.email,
            password: authForm.password,
            phone: authForm.phone
          })
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user);
          localStorage.setItem("maison_user", JSON.stringify(data.user));
          setAuthSuccess("Maison account created! Welcome.");
          // Pre-fill shipping
          setShippingForm(prev => ({
            ...prev,
            name: data.user.name,
            email: data.user.email,
            phone: data.user.phone || ""
          }));
        } else {
          setAuthError(data.error || "Registration failed.");
        }
      } catch (err) {
        setAuthError("An error occurred. Please try again.");
      }
    }
  };

  const handleUpdateProfile = async (name: string, phone: string, lang: string) => {
    if (!user) return;
    try {
      const res = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update",
          email: user.email,
          name,
          phone,
          preferredLanguage: lang
        })
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        localStorage.setItem("maison_user", JSON.stringify(data.user));
        alert("Your profile at the Maison has been updated.");
      } else {
        alert(data.error || "Failed to update profile.");
      }
    } catch (err) {
      console.error("Profile update error:", err);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("maison_user");
    setAuthForm({ email: "", password: "", name: "", phone: "" });
    setAuthSuccess("");
  };

  // Track Order via search input
  const trackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumberInput.trim()) {
      setTrackingError("Please enter a valid tracking or order number.");
      return;
    }

    setIsTrackingLoading(true);
    setTrackingError(null);
    setTrackedOrder(null);

    try {
      const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(trackingNumberInput.trim())}`);
      const data = await res.json();
      if (data.success) {
        setTrackedOrder(data.order);
      } else {
        setTrackingError("No order found with this tracking number. Please verify and try again.");
      }
    } catch (err) {
      setTrackingError("Error locating order. Please try again later.");
    } finally {
      setIsTrackingLoading(false);
    }
  };

  // Apply filters on Shop View
  const filteredProducts = productsList.filter((prod) => {
    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = prod.name.toLowerCase().includes(q);
      const matchDesc = prod.description.toLowerCase().includes(q);
      const matchColl = prod.collectionName.toLowerCase().includes(q);
      if (!matchName && !matchDesc && !matchColl) return false;
    }
    // Category filter
    if (selectedCategory !== "all" && prod.category !== selectedCategory) {
      return false;
    }
    // Collection filter
    if (selectedCollection && prod.collectionName !== selectedCollection) {
      return false;
    }
    // Price filter
    if (prod.price > priceRange) {
      return false;
    }
    // Color filter
    if (selectedColorFilter) {
      const hasColor = prod.colors.some(c => c.toLowerCase().includes(selectedColorFilter.toLowerCase()));
      if (!hasColor) return false;
    }
    return true;
  });

  // Get unique collections for filters
  const allCollections = Array.from(new Set(productsList.map((p) => p.collectionName)));

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center text-[#FAF9F6] p-4">
        <div className="text-center animate-pulse">
          <h1 className="font-serif text-4xl tracking-[0.25em] mb-2 uppercase">MAISON ELYSÉE</h1>
          <p className="text-xs tracking-[0.4em] text-[#C5A880] uppercase">Haute Couture • Paris</p>
          <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-8 animate-bounce"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0A0A0A] selection:bg-[#C5A880] selection:text-black">
      
      {/* Editorial Announcement Bar */}
      <div className="bg-[#0A0A0A] text-[#FAF9F6] text-[10px] sm:text-xs py-2 px-4 tracking-[0.2em] text-center border-b border-[#C5A880]/20 flex items-center justify-center gap-2">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#C5A880] animate-pulse"></span>
        COMPLIMENTARY SIGNATURE DELIVERY & GIFT ARTISTRY ON ALL ORDERS
        <span className="hidden md:inline-block text-[#C5A880] font-medium ml-2 font-serif">• CODE: WELCOME10 FOR 10% OFF</span>
      </div>

      {/* Main Luxury Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#0A0A0A] text-[#FAF9F6] border-b border-[#C5A880]/15 backdrop-blur-md bg-opacity-95 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 sm:h-24 flex items-center justify-between">
          
          {/* Left: Nav Links (Desktop) */}
          <nav className="hidden lg:flex items-center space-x-8 text-xs tracking-[0.25em] uppercase">
            <button
              onClick={() => { setCurrentView("shop"); setSelectedCategory("all"); setSelectedCollection(null); }}
              className="hover:text-[#C5A880] transition-colors duration-300 editorial-underline py-1"
            >
              Shop All
            </button>
            <button
              onClick={() => { setCurrentView("shop"); setSelectedCategory("outerwear"); }}
              className="hover:text-[#C5A880] transition-colors duration-300 editorial-underline py-1"
            >
              Outerwear
            </button>
            <button
              onClick={() => { setCurrentView("shop"); setSelectedCategory("knitwear"); }}
              className="hover:text-[#C5A880] transition-colors duration-300 editorial-underline py-1"
            >
              Knitwear
            </button>
            <button
              onClick={() => { setCurrentView("shop"); setSelectedCategory("tailoring"); }}
              className="hover:text-[#C5A880] transition-colors duration-300 editorial-underline py-1"
            >
              Tailoring
            </button>
          </nav>

          {/* Mobile Menu Icon */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="text-[#FAF9F6] hover:text-[#C5A880] transition-colors p-2"
              aria-label="Open Menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>

          {/* Center: Brand Logo / Identity */}
          <div className="text-center flex flex-col items-center cursor-pointer select-none" onClick={() => setCurrentView("home")}>
            <span className="font-serif text-2xl sm:text-3xl md:text-4xl tracking-[0.2em] font-light uppercase text-transparent bg-clip-text bg-gradient-to-r from-[#FAF9F6] via-[#E5D9C6] to-[#C5A880]">
              MAISON ELYSÉE
            </span>
            <span className="text-[8px] sm:text-[9px] tracking-[0.5em] text-[#C5A880] uppercase font-light mt-0.5">
              Haute Couture • Paris
            </span>
          </div>

          {/* Right: Quick Icons (Search, Wishlist, Account, Cart) */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            
            {/* Search Input Trigger (Desktop) */}
            <div className="relative hidden md:block">
              <input
                type="text"
                placeholder="Search catalog..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (currentView !== "shop") setCurrentView("shop");
                }}
                className="bg-[#1E1E1E] border border-[#C5A880]/30 rounded-none pl-8 pr-3 py-1.5 text-xs text-[#FAF9F6] focus:outline-none focus:border-[#C5A880] transition-all w-40 focus:w-56 placeholder-neutral-500 font-light"
              />
              <Search className="h-3.5 w-3.5 text-[#C5A880] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Live Search Icon (Mobile) */}
            <button
              onClick={() => { setCurrentView("shop"); window.scrollTo({ top: 400, behavior: "smooth" }); }}
              className="md:hidden text-[#FAF9F6] hover:text-[#C5A880] p-2"
            >
              <Search className="h-5 w-5" />
            </button>

            {/* Wishlist Icon with count */}
            <button
              onClick={() => { setCurrentView("wishlist"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              className="text-[#FAF9F6] hover:text-[#C5A880] transition-colors p-2 relative"
              aria-label="Wishlist"
            >
              <Heart className="h-5 w-5" />
              {wishlistList.length > 0 && (
                <span className="absolute top-1 right-1 bg-[#C5A880] text-black font-sans font-bold text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center animate-pulse">
                  {wishlistList.length}
                </span>
              )}
            </button>

            {/* Account Icon */}
            <button
              onClick={() => { setCurrentView("account"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              className="text-[#FAF9F6] hover:text-[#C5A880] transition-colors p-2 relative group"
              aria-label="Account"
            >
              <User className={`h-5 w-5 ${user ? "text-[#C5A880]" : ""}`} />
              {user && (
                <span className="absolute bottom-0 right-0 block h-2 w-2 rounded-full bg-emerald-500 border border-[#0A0A0A]"></span>
              )}
            </button>

            {/* Cart Icon with count and price */}
            <button
              onClick={() => setCartOpen(true)}
              className="text-[#FAF9F6] hover:text-[#C5A880] transition-colors p-2 flex items-center space-x-1 relative"
              aria-label="Shopping Bag"
            >
              <ShoppingBag className="h-5 w-5" />
              {cart.length > 0 && (
                <span className="absolute top-1 right-1 bg-[#C5A880] text-black font-sans font-bold text-[8px] h-3.5 w-3.5 rounded-full flex items-center justify-center">
                  {cart.reduce((tot, i) => tot + i.quantity, 0)}
                </span>
              )}
            </button>
          </div>

        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity" onClick={() => setMobileMenuOpen(false)}></div>
          
          <div className="relative w-4/5 max-w-sm bg-[#0A0A0A] text-[#FAF9F6] border-r border-[#C5A880]/30 p-6 flex flex-col justify-between z-10 transition-transform duration-300">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#C5A880]/20">
                <span className="font-serif text-xl tracking-widest text-[#C5A880] uppercase">Maison Elysée</span>
                <button onClick={() => setMobileMenuOpen(false)} className="text-[#FAF9F6] hover:text-[#C5A880]">
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Mobile Search */}
              <div className="relative mt-6">
                <input
                  type="text"
                  placeholder="Search Maison..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (currentView !== "shop") setCurrentView("shop");
                  }}
                  className="w-full bg-[#1E1E1E] border border-[#C5A880]/30 rounded-none pl-10 pr-4 py-2 text-sm text-[#FAF9F6] focus:outline-none focus:border-[#C5A880]"
                />
                <Search className="h-4 w-4 text-[#C5A880] absolute left-3 top-1/2 -translate-y-1/2" />
              </div>

              <div className="mt-8 flex flex-col space-y-6 text-sm tracking-[0.3em] uppercase">
                <button
                  onClick={() => { setCurrentView("home"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Home Page
                </button>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("all"); setSelectedCollection(null); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Shop Collection
                </button>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("outerwear"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Outerwear
                </button>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("ready-to-wear"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Ready-to-Wear
                </button>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("knitwear"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Knitwear
                </button>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("tailoring"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Tailoring
                </button>
                <button
                  onClick={() => { setCurrentView("wishlist"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors flex items-center justify-between"
                >
                  <span>My Wishlist</span>
                  {wishlistList.length > 0 && <span className="bg-[#C5A880] text-black px-2 py-0.5 text-[10px] rounded-full">{wishlistList.length}</span>}
                </button>
                <button
                  onClick={() => { setCurrentView("account"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Maison Account
                </button>
                <button
                  onClick={() => { setCurrentView("order-tracking"); setMobileMenuOpen(false); }}
                  className="text-left hover:text-[#C5A880] transition-colors"
                >
                  Track Order
                </button>
              </div>
            </div>

            <div className="pt-6 border-t border-[#C5A880]/20 text-center">
              <p className="text-[10px] tracking-widest text-[#C5A880] uppercase font-light">Maison Privé Concierge</p>
              <p className="text-xs text-neutral-400 font-light mt-1">concierge@maisonelysee.com</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-grow">
        
        {/* VIEW 1: HOMEPAGE */}
        {currentView === "home" && (
          <div className="animate-fade-in">
            {/* Immersive Editorial Hero */}
            <section className="relative h-[85vh] sm:h-[90vh] bg-neutral-900 overflow-hidden flex items-center justify-center">
              {/* Luxury Background Image */}
              <div className="absolute inset-0 z-0">
                <img
                  src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=80"
                  alt="Maison Elysée Editorial Campaign"
                  className="w-full h-full object-cover object-center opacity-70 scale-100 hover:scale-105 transition-transform duration-[10000ms] cubic-bezier(0.25, 1, 0.5, 1)"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-[#0A0A0A]"></div>
              </div>

              {/* Hero Content */}
              <div className="relative z-10 text-center px-4 max-w-4xl text-[#FAF9F6] flex flex-col items-center">
                <p className="text-[#C5A880] text-xs sm:text-sm tracking-[0.5em] uppercase mb-4 sm:mb-6 animate-pulse">
                  Autumn / Winter Collection 2026
                </p>
                <h1 className="font-serif text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-light tracking-wide leading-tight mb-6 uppercase">
                  The Art of <br />
                  <span className="italic font-normal text-[#FAF9F6]">Pure Silhouette</span>
                </h1>
                <div className="w-16 h-[1px] bg-[#C5A880] mb-8"></div>
                <p className="text-xs sm:text-base md:text-lg tracking-wide max-w-2xl font-light text-neutral-300 leading-relaxed mb-10">
                  Crafted in Italy from double-faced cashmere and organic mulberry silk. Discover refined shapes built to transcend generations.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
                  <button
                    onClick={() => {
                      setCurrentView("shop");
                      setSelectedCategory("all");
                      setSelectedCollection(null);
                      window.scrollTo({ top: 400, behavior: "smooth" });
                    }}
                    className="bg-[#C5A880] hover:bg-[#FAF9F6] text-black hover:text-black font-sans text-xs tracking-[0.25em] uppercase font-semibold py-4 px-8 border border-[#C5A880] hover:border-[#FAF9F6] transition-all duration-300 shadow-xl"
                  >
                    Explore Collection
                  </button>
                  <button
                    onClick={() => {
                      setCurrentView("shop");
                      setSelectedCategory("outerwear");
                      window.scrollTo({ top: 400, behavior: "smooth" });
                    }}
                    className="bg-transparent hover:bg-white/10 text-white font-sans text-xs tracking-[0.25em] uppercase font-semibold py-4 px-8 border border-white/40 hover:border-white transition-all duration-300"
                  >
                    View Outerwear
                  </button>
                </div>
              </div>

              {/* Bottom scroll hint */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 text-[#C5A880] flex flex-col items-center space-y-2 text-[10px] tracking-[0.3em] uppercase opacity-80">
                <span>Scroll to craft</span>
                <ChevronDown className="h-4 w-4 animate-bounce" />
              </div>
            </section>

            {/* Brand Promise / Value Propositions */}
            <section className="bg-[#0A0A0A] text-[#FAF9F6] py-16 border-b border-[#C5A880]/15">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
                  <div className="flex flex-col items-center p-4">
                    <div className="h-12 w-12 rounded-full border border-[#C5A880]/30 flex items-center justify-center mb-4 text-[#C5A880]">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <h3 className="font-serif text-lg tracking-widest text-[#C5A880] uppercase mb-2">Artisanal Craftsmanship</h3>
                    <p className="text-xs text-neutral-400 leading-relaxed max-w-xs font-light">
                      Each masterpiece is hand-cut and tailored in Florence and Paris using historic, generational techniques.
                    </p>
                  </div>
                  <div className="flex flex-col items-center p-4">
                    <div className="h-12 w-12 rounded-full border border-[#C5A880]/30 flex items-center justify-center mb-4 text-[#C5A880]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <h3 className="font-serif text-lg tracking-widest text-[#C5A880] uppercase mb-2">Sustainable Luxury</h3>
                    <p className="text-xs text-neutral-400 leading-relaxed max-w-xs font-light">
                      We source exclusively certified organic silk, grade-A Mongolian cashmere, and ethically processed wool.
                    </p>
                  </div>
                  <div className="flex flex-col items-center p-4">
                    <div className="h-12 w-12 rounded-full border border-[#C5A880]/30 flex items-center justify-center mb-4 text-[#C5A880]">
                      <Gift className="h-5 w-5" />
                    </div>
                    <h3 className="font-serif text-lg tracking-widest text-[#C5A880] uppercase mb-2">The Signature Box</h3>
                    <p className="text-xs text-neutral-400 leading-relaxed max-w-xs font-light">
                      Arrives in our custom linen keepsake box, lined with black tissue and hand-spritzed with our signature scent.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Featured Editorial Collections */}
            <section className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              <div className="text-center mb-16">
                <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">Curated Chapters</p>
                <h2 className="font-serif text-3xl sm:text-5xl uppercase tracking-wider">The Autumn Collections</h2>
                <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-4"></div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Collection 1: Maison Heritage */}
                <div
                  onClick={() => {
                    setCurrentView("shop");
                    setSelectedCollection("Maison Heritage");
                    setSelectedCategory("all");
                    window.scrollTo({ top: 400, behavior: "smooth" });
                  }}
                  className="group relative h-[600px] overflow-hidden cursor-pointer bg-neutral-950 flex flex-col justify-end p-8 border border-neutral-800"
                >
                  <img
                    src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80"
                    alt="Maison Heritage"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-60 group-hover:scale-105 transition-transform duration-[4000ms]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent z-0"></div>
                  
                  <div className="relative z-10 text-white">
                    <span className="text-[10px] tracking-[0.3em] uppercase text-[#C5A880] mb-2 block font-semibold">Volume I</span>
                    <h3 className="font-serif text-3xl tracking-wide uppercase mb-3 text-white">Maison Heritage</h3>
                    <p className="text-xs text-neutral-300 font-light mb-6 leading-relaxed max-w-xs">
                      Stately trench coats and structured double-breasted blazers built from signature Italian virgin wool.
                    </p>
                    <span className="inline-flex items-center text-xs tracking-widest uppercase text-[#C5A880] font-medium group-hover:text-white transition-colors">
                      Discover Chapter <ArrowRight className="h-3 w-3 ml-2 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>

                {/* Collection 2: L'Étoile Noir */}
                <div
                  onClick={() => {
                    setCurrentView("shop");
                    setSelectedCollection("L'Étoile Noir");
                    setSelectedCategory("all");
                    window.scrollTo({ top: 400, behavior: "smooth" });
                  }}
                  className="group relative h-[600px] overflow-hidden cursor-pointer bg-neutral-950 flex flex-col justify-end p-8 border border-neutral-800"
                >
                  <img
                    src="https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80"
                    alt="L'Étoile Noir"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-60 group-hover:scale-105 transition-transform duration-[4000ms]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent z-0"></div>
                  
                  <div className="relative z-10 text-white">
                    <span className="text-[10px] tracking-[0.3em] uppercase text-[#C5A880] mb-2 block font-semibold">Volume II</span>
                    <h3 className="font-serif text-3xl tracking-wide uppercase mb-3 text-white">L'Étoile Noir</h3>
                    <p className="text-xs text-neutral-300 font-light mb-6 leading-relaxed max-w-xs">
                      Exquisite organic mulberry silk slip dresses and fluid evening pieces that celebrate pure dark elegance.
                    </p>
                    <span className="inline-flex items-center text-xs tracking-widest uppercase text-[#C5A880] font-medium group-hover:text-white transition-colors">
                      Discover Chapter <ArrowRight className="h-3 w-3 ml-2 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>

                {/* Collection 3: Aura of Dawn */}
                <div
                  onClick={() => {
                    setCurrentView("shop");
                    setSelectedCollection("Aura of Dawn");
                    setSelectedCategory("all");
                    window.scrollTo({ top: 400, behavior: "smooth" });
                  }}
                  className="group relative h-[600px] overflow-hidden cursor-pointer bg-neutral-950 flex flex-col justify-end p-8 border border-neutral-800"
                >
                  <img
                    src="https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=800&q=80"
                    alt="Aura of Dawn"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-60 group-hover:scale-105 transition-transform duration-[4000ms]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent z-0"></div>
                  
                  <div className="relative z-10 text-white">
                    <span className="text-[10px] tracking-[0.3em] uppercase text-[#C5A880] mb-2 block font-semibold">Volume III</span>
                    <h3 className="font-serif text-3xl tracking-wide uppercase mb-3 text-white">Aura of Dawn</h3>
                    <p className="text-xs text-neutral-300 font-light mb-6 leading-relaxed max-w-xs">
                      Ribbed silk knitwear and pleated wide-leg trousers mirroring soft champagne, oatmeal, and ivory hues.
                    </p>
                    <span className="inline-flex items-center text-xs tracking-widest uppercase text-[#C5A880] font-medium group-hover:text-white transition-colors">
                      Discover Chapter <ArrowRight className="h-3 w-3 ml-2 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </div>

              </div>
            </section>

            {/* Editorial Showcase: New Arrivals Carousel */}
            <section className="bg-[#FAF9F6] py-24 border-t border-[#C5A880]/15">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
                  <div>
                    <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">New Acquisitions</p>
                    <h2 className="font-serif text-3xl sm:text-5xl uppercase tracking-wider text-[#0A0A0A]">The New Arrivals</h2>
                  </div>
                  <button
                    onClick={() => {
                      setCurrentView("shop");
                      setSelectedCategory("all");
                      setSelectedCollection(null);
                      window.scrollTo({ top: 400, behavior: "smooth" });
                    }}
                    className="mt-4 md:mt-0 inline-flex items-center text-xs tracking-[0.2em] uppercase font-medium hover:text-[#C5A880] transition-colors group"
                  >
                    View The Entire Catalog <ArrowRight className="h-3.5 w-3.5 ml-2 group-hover:translate-x-1.5 transition-transform" />
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                    {[1, 2, 3, 4].map((n) => (
                      <div key={n} className="space-y-4 animate-pulse">
                        <div className="bg-[#F5F5F0] aspect-[3/4] w-full"></div>
                        <div className="h-4 bg-[#F5F5F0] w-2/3"></div>
                        <div className="h-3 bg-[#F5F5F0] w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-12">
                    {productsList.slice(0, 4).map((product) => (
                      <div
                        key={product.id}
                        onClick={() => viewProduct(product)}
                        className="group cursor-pointer flex flex-col"
                      >
                        {/* Image Frame */}
                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F5F0] mb-4 border border-neutral-200/50">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                          />
                          
                          {/* New Arrival Tag */}
                          {product.newArrival && (
                            <span className="absolute top-3 left-3 bg-[#0A0A0A] text-[#FAF9F6] text-[8px] tracking-[0.2em] uppercase px-2.5 py-1 font-semibold border border-[#C5A880]/30">
                              NEW ARRIVAL
                            </span>
                          )}

                          {/* Quick Add overlay */}
                          <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                viewProduct(product);
                              }}
                              className="bg-[#0A0A0A] text-white text-[9px] tracking-[0.25em] uppercase font-semibold py-2 px-4 border border-[#C5A880] hover:bg-[#C5A880] hover:text-black transition-all"
                            >
                              Quick Select
                            </button>
                          </div>

                          {/* Wishlist Button */}
                          <button
                            onClick={(e) => toggleWishlist(product, e)}
                            className="absolute top-3 right-3 p-2 bg-white/80 hover:bg-white text-black rounded-full shadow-sm transition-colors"
                            aria-label="Add to Wishlist"
                          >
                            <Heart
                              className={`h-4 w-4 transition-colors ${
                                wishlistList.some((item) => item.id === product.id)
                                  ? "fill-red-600 text-red-600"
                                  : "text-black"
                              }`}
                            />
                          </button>
                        </div>

                        {/* Text Details */}
                        <p className="text-[10px] tracking-widest text-[#C5A880] uppercase mb-1 font-medium">
                          {product.collectionName}
                        </p>
                        <h3 className="font-serif text-base text-[#0A0A0A] group-hover:text-[#C5A880] transition-colors leading-tight mb-1">
                          {product.name}
                        </h3>
                        <p className="text-xs text-neutral-600 font-light font-sans mt-auto">
                          ${product.price.toLocaleString()} USD
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* The Maison Story: Editorial Split */}
            <section className="bg-[#0A0A0A] text-[#FAF9F6] grid grid-cols-1 lg:grid-cols-12 overflow-hidden border-t border-[#C5A880]/25">
              
              <div className="lg:col-span-7 relative min-h-[450px] lg:min-h-[600px] bg-neutral-950">
                <img
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80"
                  alt="Craftsmanship workshop"
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-[#0A0A0A] lg:bg-none"></div>
              </div>

              <div className="lg:col-span-5 p-8 sm:p-12 md:p-16 lg:p-20 flex flex-col justify-center max-w-xl mx-auto">
                <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-3">La Philosophie</p>
                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl uppercase tracking-wider mb-6 leading-tight">
                  Tailored to Last <br />a Lifetime
                </h2>
                <div className="w-12 h-[1px] bg-[#C5A880] mb-8"></div>
                
                <p className="text-xs sm:text-sm text-neutral-300 font-light leading-relaxed mb-6">
                  Maison Elysée was founded with a singular commitment: to banish temporary trends. We believe in the sheer emotional power of an immaculately draped silk collar, the weight of certified Mongolian cashmere, and structured seams that command quiet authority.
                </p>
                <p className="text-xs sm:text-sm text-neutral-300 font-light leading-relaxed mb-8">
                  Every fiber is traced from sustainable organic farms straight to our atelier, ensuring our garments feel like a second skin while honoring our global ecology.
                </p>

                <div>
                  <button
                    onClick={() => {
                      setCurrentView("shop");
                      setSelectedCategory("all");
                      window.scrollTo({ top: 400, behavior: "smooth" });
                    }}
                    className="inline-flex items-center text-xs tracking-[0.3em] uppercase text-[#C5A880] font-semibold hover:text-[#FAF9F6] transition-colors group"
                  >
                    Discover Our Atelier <ArrowRight className="h-3.5 w-3.5 ml-2 group-hover:translate-x-1.5 transition-transform" />
                  </button>
                </div>
              </div>
            </section>

            {/* Newsletter Subscription */}
            <section className="bg-[#FAF9F6] py-24 text-center border-t border-[#C5A880]/15">
              <div className="max-w-3xl mx-auto px-4">
                <p className="text-xs tracking-[0.5em] text-[#C5A880] uppercase mb-3 font-medium">Maison Privé Newsletter</p>
                <h2 className="font-serif text-3xl sm:text-5xl uppercase tracking-wider mb-6 text-[#0A0A0A]">
                  Join the Circle
                </h2>
                <p className="text-xs sm:text-sm text-neutral-600 tracking-wide font-light max-w-lg mx-auto leading-relaxed mb-8">
                  Receive private invitations to seasonal trunk shows, exclusive pre-access to new acquisitions, and complimentary VIP tailoring.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    alert("Welcome to Maison Elysée. A confirmation invitation has been sent to your inbox.");
                  }}
                  className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto"
                >
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    required
                    className="flex-grow bg-[#F5F5F0] border border-[#C5A880]/40 px-4 py-3 text-xs tracking-wider focus:outline-none focus:border-black transition-colors rounded-none placeholder-neutral-500 font-light"
                  />
                  <button
                    type="submit"
                    className="bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black text-[10px] tracking-[0.3em] uppercase font-bold py-3 px-6 transition-all duration-300 rounded-none border border-black"
                  >
                    Subscribe
                  </button>
                </form>
                <p className="text-[10px] text-neutral-400 mt-4 font-light">
                  By subscribing, you accept our Privacy & Cookie Policy. Unsubscribe at any time.
                </p>
              </div>
            </section>
          </div>
        )}

        {/* VIEW 2: SHOP CATALOG */}
        {currentView === "shop" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            
            {/* Editorial Page Header */}
            <div className="text-center mb-12">
              <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">La Collection</p>
              <h1 className="font-serif text-4xl sm:text-6xl uppercase tracking-wide">
                {selectedCategory === "all" ? "Maison Catalog" : `${selectedCategory}`}
              </h1>
              {selectedCollection && (
                <p className="text-xs italic tracking-widest text-[#C5A880] mt-2 font-serif">
                  Filtered by: {selectedCollection} Collection
                </p>
              )}
              <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-4"></div>
            </div>

            {/* Catalog Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              
              {/* Left Sidebar Filters */}
              <div className="lg:col-span-1 space-y-8 bg-[#F5F5F0] p-6 border border-neutral-200/65">
                
                {/* Search in Shop */}
                <div>
                  <h3 className="font-serif text-sm tracking-[0.2em] uppercase border-b border-neutral-300 pb-2 mb-3 font-semibold">
                    Search Catalog
                  </h3>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="e.g. Silk, Cashmere"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white border border-neutral-300 text-xs px-3 py-2 pl-8 focus:outline-none focus:border-black rounded-none placeholder-neutral-400 font-light"
                    />
                    <Search className="h-3.5 w-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Category Filters */}
                <div>
                  <h3 className="font-serif text-sm tracking-[0.2em] uppercase border-b border-neutral-300 pb-2 mb-3 font-semibold">
                    Categories
                  </h3>
                  <div className="flex flex-col space-y-2 text-xs tracking-wider">
                    {["all", "outerwear", "ready-to-wear", "tailoring", "knitwear", "accessories"].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setSelectedCollection(null); // Reset collection to show category wide
                        }}
                        className={`text-left py-1 hover:text-[#C5A880] transition-colors capitalize flex items-center justify-between ${
                          selectedCategory === cat ? "text-[#C5A880] font-bold" : "text-neutral-700"
                        }`}
                      >
                        <span>{cat.replace("-", " ")}</span>
                        {selectedCategory === cat && <Check className="h-3.5 w-3.5 text-[#C5A880]" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Collections Filters */}
                <div>
                  <h3 className="font-serif text-sm tracking-[0.2em] uppercase border-b border-neutral-300 pb-2 mb-3 font-semibold">
                    By Collections
                  </h3>
                  <div className="flex flex-col space-y-2 text-xs tracking-wider">
                    <button
                      onClick={() => setSelectedCollection(null)}
                      className={`text-left py-1 hover:text-[#C5A880] transition-colors flex items-center justify-between ${
                        selectedCollection === null ? "text-[#C5A880] font-bold" : "text-neutral-700"
                      }`}
                    >
                      <span>All Collections</span>
                      {selectedCollection === null && <Check className="h-3.5 w-3.5 text-[#C5A880]" />}
                    </button>
                    {allCollections.map((coll) => (
                      <button
                        key={coll}
                        onClick={() => setSelectedCollection(coll)}
                        className={`text-left py-1 hover:text-[#C5A880] transition-colors flex items-center justify-between ${
                          selectedCollection === coll ? "text-[#C5A880] font-bold" : "text-neutral-700"
                        }`}
                      >
                        <span>{coll}</span>
                        {selectedCollection === coll && <Check className="h-3.5 w-3.5 text-[#C5A880]" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Color Filter */}
                <div>
                  <h3 className="font-serif text-sm tracking-[0.2em] uppercase border-b border-neutral-300 pb-2 mb-3 font-semibold">
                    Filter By Color
                  </h3>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {["Ivory", "Gold", "Black", "Camel", "Knit", "Grey", "Navy", "Silver"].map((color) => (
                      <button
                        key={color}
                        onClick={() => setSelectedColorFilter(selectedColorFilter === color ? null : color)}
                        className={`px-2.5 py-1 text-[10px] tracking-wider border transition-all ${
                          selectedColorFilter === color
                            ? "bg-black text-[#FAF9F6] border-black font-semibold"
                            : "bg-white text-neutral-700 border-neutral-300 hover:border-black"
                        }`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Range Filter */}
                <div>
                  <div className="flex justify-between items-center border-b border-neutral-300 pb-2 mb-3">
                    <h3 className="font-serif text-sm tracking-[0.2em] uppercase font-semibold">
                      Max Price
                    </h3>
                    <span className="text-xs text-[#C5A880] font-medium">${priceRange.toLocaleString()}</span>
                  </div>
                  <input
                    type="range"
                    min="400"
                    max="3000"
                    step="100"
                    value={priceRange}
                    onChange={(e) => setPriceRange(Number(e.target.value))}
                    className="w-full accent-black cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-neutral-400 mt-1">
                    <span>$400</span>
                    <span>$3,000</span>
                  </div>
                </div>

                {/* Reset Filters Button */}
                <button
                  onClick={() => {
                    setSelectedCategory("all");
                    setSelectedCollection(null);
                    setSearchQuery("");
                    setPriceRange(3000);
                    setSelectedColorFilter(null);
                  }}
                  className="w-full border border-neutral-400 hover:border-black text-black hover:bg-black hover:text-[#FAF9F6] text-xs tracking-widest py-2.5 transition-all duration-300 uppercase font-semibold"
                >
                  Clear All Filters
                </button>
              </div>

              {/* Product Grid Area */}
              <div className="lg:col-span-3">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-200 mb-6 text-xs text-neutral-500">
                  <p className="tracking-wide">
                    Showing <span className="font-bold text-black">{filteredProducts.length}</span> luxury articles
                  </p>
                  <p className="italic">Complimentary premium tailoring included</p>
                </div>

                {filteredProducts.length === 0 ? (
                  <div className="text-center py-20 bg-[#F5F5F0] border border-dashed border-neutral-300">
                    <p className="font-serif text-xl text-neutral-600 mb-2">No masterpieces match your criteria</p>
                    <p className="text-xs text-neutral-400 mb-6">Try broadening your search term or clearing filters</p>
                    <button
                      onClick={() => {
                        setSelectedCategory("all");
                        setSelectedCollection(null);
                        setSearchQuery("");
                        setPriceRange(3000);
                        setSelectedColorFilter(null);
                      }}
                      className="bg-black text-white text-xs tracking-[0.2em] uppercase font-semibold py-3 px-6"
                    >
                      Show All Creations
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 gap-y-10">
                    {filteredProducts.map((product) => (
                      <div
                        key={product.id}
                        onClick={() => viewProduct(product)}
                        className="group cursor-pointer flex flex-col"
                      >
                        {/* Image box */}
                        <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F5F0] mb-4 border border-neutral-200/50">
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                          />
                          
                          {product.newArrival && (
                            <span className="absolute top-3 left-3 bg-[#0A0A0A] text-[#FAF9F6] text-[8px] tracking-[0.2em] uppercase px-2 py-1 font-semibold border border-[#C5A880]/30">
                              NEW ARRIVAL
                            </span>
                          )}

                          {/* Quick selection hover panel */}
                          <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center pb-4">
                            <span className="bg-[#0A0A0A] text-white text-[9px] tracking-[0.2em] uppercase font-bold py-2.5 px-5 border border-[#C5A880]/60 hover:bg-[#C5A880] hover:text-black transition-all">
                              View Masterpiece
                            </span>
                          </div>

                          {/* Wishlist Heart */}
                          <button
                            onClick={(e) => toggleWishlist(product, e)}
                            className="absolute top-3 right-3 p-2 bg-white/85 hover:bg-white text-black rounded-full shadow-sm transition-colors"
                            aria-label="Toggle Wishlist"
                          >
                            <Heart
                              className={`h-4 w-4 transition-colors ${
                                wishlistList.some((item) => item.id === product.id)
                                  ? "fill-red-600 text-red-600"
                                  : "text-black"
                              }`}
                            />
                          </button>
                        </div>

                        {/* Text */}
                        <p className="text-[10px] tracking-[0.25em] text-[#C5A880] uppercase mb-1 font-medium">
                          {product.collectionName}
                        </p>
                        <h3 className="font-serif text-base text-[#0A0A0A] group-hover:text-[#C5A880] transition-colors leading-tight mb-1">
                          {product.name}
                        </h3>
                        
                        <div className="flex items-center space-x-2 mt-auto pt-2 border-t border-neutral-100">
                          <span className="text-xs text-neutral-800 font-sans">
                            ${product.price.toLocaleString()} USD
                          </span>
                          <span className="text-[10px] text-neutral-400 font-light">•</span>
                          <span className="text-[10px] text-neutral-500 font-light">
                            {product.category.replace("-", " ")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* VIEW 3: PRODUCT DETAIL PAGE */}
        {currentView === "product-detail" && selectedProduct && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            
            {/* Back to Catalog Nav */}
            <button
              onClick={() => setCurrentView("shop")}
              className="inline-flex items-center text-xs tracking-widest uppercase mb-8 hover:text-[#C5A880] transition-colors group"
            >
              <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" /> Back to Shop Collection
            </button>

            {/* Immersive Main Detail Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              
              {/* Left Column: Multiphoto Showcase */}
              <div className="lg:col-span-7 space-y-4">
                
                {/* Primary Large Image */}
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#F5F5F0] border border-neutral-200">
                  <img
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover object-center"
                  />
                </div>

                {/* Thumbnail list */}
                <div className="grid grid-cols-3 gap-4">
                  {selectedProduct.images && selectedProduct.images.length > 0 ? (
                    selectedProduct.images.map((img, i) => (
                      <div
                        key={i}
                        className="aspect-[3/4] overflow-hidden bg-[#F5F5F0] border border-neutral-200 hover:border-black transition-colors cursor-pointer"
                        onClick={() => {
                          // Simulating changing the primary image in view
                          setSelectedProduct({
                            ...selectedProduct,
                            imageUrl: img
                          });
                        }}
                      >
                        <img
                          src={img}
                          alt={`${selectedProduct.name} view ${i + 1}`}
                          className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-300"
                        />
                      </div>
                    ))
                  ) : (
                    // Fallback to primary if array is empty
                    <div className="aspect-[3/4] overflow-hidden bg-[#F5F5F0] border border-neutral-200">
                      <img src={selectedProduct.imageUrl} alt={selectedProduct.name} className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                <div className="bg-[#0A0A0A] text-[#FAF9F6] p-6 border border-[#C5A880]/30 text-center mt-6">
                  <p className="font-serif text-sm tracking-widest text-[#C5A880] uppercase mb-1">Maison Personalization Service</p>
                  <p className="text-[10px] text-neutral-400 font-light max-w-md mx-auto leading-relaxed">
                    Enjoy complimentary bespoke sleeve, waist, or hem tailoring on this article. Simply request tailoring at checkout or schedule a private fitting in Paris, New York, or Milan.
                  </p>
                </div>
              </div>

              {/* Right Column: Buying Options & Spec Accordeon */}
              <div className="lg:col-span-5 flex flex-col justify-between">
                
                <div>
                  {/* Collection Title */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs tracking-[0.3em] uppercase text-[#C5A880] font-semibold">
                      {selectedProduct.collectionName}
                    </span>
                    <span className="text-xs text-neutral-400 font-sans tracking-wide">
                      Rating: {selectedProduct.rating} <Star className="h-3.5 w-3.5 fill-[#C5A880] text-[#C5A880] inline-block -mt-1 ml-0.5" />
                    </span>
                  </div>

                  {/* Product Title */}
                  <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl uppercase tracking-wide text-neutral-900 leading-tight mb-4">
                    {selectedProduct.name}
                  </h1>

                  {/* Price Tag */}
                  <p className="text-xl text-[#0A0A0A] font-sans font-medium mb-6">
                    ${selectedProduct.price.toLocaleString()} USD
                  </p>

                  <div className="w-full h-[1px] bg-neutral-200 mb-6"></div>

                  {/* Editorial Short Description */}
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed font-light mb-8">
                    {selectedProduct.description}
                  </p>

                  {/* Size and Color Selection */}
                  <div className="space-y-6">
                    
                    {/* Color selector */}
                    <div>
                      <div className="flex justify-between items-center mb-2 text-xs tracking-wider">
                        <span className="uppercase text-neutral-500 font-medium">Selected Color</span>
                        <span className="text-black font-semibold">{detailColor || "Please select"}</span>
                      </div>
                      <div className="flex space-x-3">
                        {selectedProduct.colors.map((color) => (
                          <button
                            key={color}
                            onClick={() => setDetailColor(color)}
                            className={`px-3 py-1.5 text-xs tracking-wider border transition-all ${
                              detailColor === color
                                ? "bg-black text-[#FAF9F6] border-black font-semibold ring-2 ring-[#C5A880]"
                                : "bg-white text-neutral-700 border-neutral-300 hover:border-black"
                            }`}
                          >
                            {color}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Size selector */}
                    <div>
                      <div className="flex justify-between items-center mb-2 text-xs tracking-wider">
                        <span className="uppercase text-neutral-500 font-medium">Select Size</span>
                        <span className="text-black font-semibold">{detailSize || "Please select"}</span>
                      </div>
                      <div className="flex space-x-2">
                        {selectedProduct.sizes.map((size) => (
                          <button
                            key={size}
                            onClick={() => setDetailSize(size)}
                            className={`h-10 w-12 text-xs font-semibold border flex items-center justify-center transition-all ${
                              detailSize === size
                                ? "bg-black text-white border-black ring-2 ring-[#C5A880]"
                                : "bg-[#F5F5F0] text-neutral-800 border-neutral-300 hover:border-black"
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-neutral-400 mt-2 font-light italic">
                        * Complies with standard European luxury sizing. Fits true to size.
                      </p>
                    </div>

                    {/* Quantity & Stock Level */}
                    <div>
                      <div className="flex items-center space-x-6">
                        <div className="flex items-center border border-neutral-300 bg-white">
                          <button
                            onClick={() => setDetailQuantity(Math.max(1, detailQuantity - 1))}
                            className="px-3 py-1.5 text-xs hover:bg-neutral-100"
                          >
                            -
                          </button>
                          <span className="px-4 py-1.5 text-xs font-bold font-sans">{detailQuantity}</span>
                          <button
                            onClick={() => setDetailQuantity(detailQuantity + 1)}
                            className="px-3 py-1.5 text-xs hover:bg-neutral-100"
                          >
                            +
                          </button>
                        </div>

                        {/* Stock warning */}
                        <div className="text-xs">
                          {selectedProduct.stock <= 5 ? (
                            <span className="text-amber-700 font-medium">
                              ⚠️ Private Reserve: Only {selectedProduct.stock} left in stock
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-medium">
                              ✓ Available in our Paris vault
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Add to Cart & Wishlist buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 mt-8">
                    <button
                      onClick={() => addToCart(selectedProduct, detailSize, detailColor, detailQuantity)}
                      className="sm:col-span-8 bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black font-sans text-xs tracking-[0.25em] uppercase font-bold py-4 px-6 transition-all duration-300 border border-black shadow-lg flex items-center justify-center space-x-2"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      <span>Add to Shopping Bag</span>
                    </button>

                    <button
                      onClick={() => toggleWishlist(selectedProduct)}
                      className="sm:col-span-4 border border-neutral-400 hover:border-black text-neutral-800 hover:text-black bg-[#FAF9F6] hover:bg-white transition-all text-xs tracking-widest uppercase font-semibold flex items-center justify-center py-4"
                    >
                      <Heart
                        className={`h-4.5 w-4.5 mr-2 ${
                          wishlistList.some((item) => item.id === selectedProduct.id)
                            ? "fill-red-600 text-red-600 animate-pulse"
                            : "text-neutral-500"
                        }`}
                      />
                      <span>Save</span>
                    </button>
                  </div>
                </div>

                {/* Editorial Details Tab Accordion */}
                <div className="mt-12 border-t border-neutral-200 pt-6">
                  
                  {/* Tab Headers */}
                  <div className="flex space-x-6 border-b border-neutral-100 pb-3 text-xs tracking-widest uppercase font-medium">
                    <button
                      onClick={() => setActiveDetailTab("details")}
                      className={`pb-2 border-b-2 transition-colors ${
                        activeDetailTab === "details" ? "border-[#C5A880] text-black font-bold" : "border-transparent text-neutral-400"
                      }`}
                    >
                      Materials & Care
                    </button>
                    <button
                      onClick={() => setActiveDetailTab("shipping")}
                      className={`pb-2 border-b-2 transition-colors ${
                        activeDetailTab === "shipping" ? "border-[#C5A880] text-black font-bold" : "border-transparent text-neutral-400"
                      }`}
                    >
                      Complimentary Delivery
                    </button>
                    <button
                      onClick={() => setActiveDetailTab("fit")}
                      className={`pb-2 border-b-2 transition-colors ${
                        activeDetailTab === "fit" ? "border-[#C5A880] text-black font-bold" : "border-transparent text-neutral-400"
                      }`}
                    >
                      Sizing & Fit
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="py-4 text-xs text-neutral-600 leading-relaxed font-light">
                    {activeDetailTab === "details" && (
                      <ul className="space-y-2 list-disc pl-4">
                        {selectedProduct.details.split(";").map((detail, idx) => (
                          <li key={idx} className="tracking-wide">{detail}</li>
                        ))}
                      </ul>
                    )}

                    {activeDetailTab === "shipping" && (
                      <div className="space-y-3">
                        <p className="tracking-wide">
                          <strong>Signature Luxury Box Shipping:</strong> We provide complimentary signature required delivery on all orders worldwide. All shipments are insured and tracked.
                        </p>
                        <p className="tracking-wide">
                          <strong>Returns:</strong> We accept complimentary, contactless returns and exchanges within 30 days. Items must remain unworn, in pristine condition, with all Maison security tags attached.
                        </p>
                      </div>
                    )}

                    {activeDetailTab === "fit" && (
                      <div className="space-y-2">
                        <p className="tracking-wide">
                          • Fits true to Italian tailoring sizes.
                        </p>
                        <p className="tracking-wide">
                          • Designed for an elegant, sculptural silhouette with slight room for layering.
                        </p>
                        <p className="tracking-wide">
                          • Free virtual sizing consultations are available with our digital concierge.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

              </div>

            </div>

            {/* Complete The Look Section (Recommendations) */}
            <div className="mt-24 border-t border-[#C5A880]/25 pt-16">
              <div className="text-center mb-12">
                <p className="text-xs tracking-[0.35em] uppercase text-[#C5A880] mb-2 font-medium">Sartorial Harmony</p>
                <h2 className="font-serif text-2xl sm:text-4xl uppercase tracking-wider text-[#0A0A0A]">Complete the Look</h2>
                <div className="w-10 h-[1px] bg-[#C5A880] mx-auto mt-3"></div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                {productsList
                  .filter((p) => p.id !== selectedProduct.id)
                  .slice(0, 4)
                  .map((product) => (
                    <div
                      key={product.id}
                      onClick={() => viewProduct(product)}
                      className="group cursor-pointer flex flex-col"
                    >
                      <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F5F0] mb-3 border border-neutral-200/50">
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <p className="text-[9px] tracking-widest text-[#C5A880] uppercase mb-0.5">{product.collectionName}</p>
                      <h3 className="font-serif text-sm text-[#0A0A0A] leading-tight mb-1 group-hover:text-[#C5A880] transition-colors">{product.name}</h3>
                      <p className="text-xs text-neutral-600 font-sans mt-auto">${product.price.toLocaleString()}</p>
                    </div>
                  ))}
              </div>
            </div>

          </div>
        )}

        {/* VIEW 4: WISHLIST VIEW */}
        {currentView === "wishlist" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            
            <div className="text-center mb-12">
              <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">My Private Curations</p>
              <h1 className="font-serif text-4xl sm:text-6xl uppercase tracking-wide text-neutral-900">Your Wishlist</h1>
              <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-4"></div>
            </div>

            {wishlistList.length === 0 ? (
              <div className="text-center py-24 bg-[#F5F5F0] border border-neutral-200 max-w-2xl mx-auto">
                <Heart className="h-10 w-10 text-[#C5A880] mx-auto mb-4 animate-pulse" />
                <h3 className="font-serif text-xl tracking-wider uppercase mb-2">A Blank Canvas</h3>
                <p className="text-xs text-neutral-500 font-light max-w-md mx-auto leading-relaxed mb-8">
                  Your curated private catalog is empty. Browse the collections and click the heart icon to save articles you desire.
                </p>
                <button
                  onClick={() => {
                    setCurrentView("shop");
                    setSelectedCategory("all");
                    window.scrollTo({ top: 400, behavior: "smooth" });
                  }}
                  className="bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black font-sans text-xs tracking-[0.25em] uppercase font-bold py-4 px-8 border border-black transition-colors"
                >
                  Browse Creations
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
                {wishlistList.map((product) => (
                  <div
                    key={product.id}
                    onClick={() => viewProduct(product)}
                    className="group cursor-pointer flex flex-col bg-white border border-neutral-200/60 p-3 relative"
                  >
                    {/* Remove button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleWishlist(product);
                      }}
                      className="absolute top-5 right-5 z-10 p-1.5 bg-black/80 hover:bg-black text-[#FAF9F6] rounded-full transition-colors"
                      aria-label="Remove"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>

                    <div className="relative aspect-[3/4] overflow-hidden bg-[#F5F5F0] mb-4">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>

                    <p className="text-[9px] tracking-widest text-[#C5A880] uppercase mb-1">{product.collectionName}</p>
                    <h3 className="font-serif text-base text-neutral-900 group-hover:text-[#C5A880] transition-colors leading-tight mb-2">
                      {product.name}
                    </h3>
                    <p className="text-xs text-neutral-600 font-sans mb-4">${product.price.toLocaleString()} USD</p>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        viewProduct(product);
                      }}
                      className="w-full bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black text-[10px] tracking-[0.2em] uppercase font-bold py-2.5 transition-colors duration-300 border border-black"
                    >
                      Select & Add to Bag
                    </button>
                  </div>
                ))}
              </div>
            )}

          </div>
        )}

        {/* VIEW 5: MULTI-STEP CHECKOUT VIEW */}
        {currentView === "checkout" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            
            <div className="text-center mb-12">
              <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">Secured Signature Transaction</p>
              <h1 className="font-serif text-4xl sm:text-5xl uppercase tracking-wide text-neutral-900">Maison Checkout</h1>
              <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-4"></div>
            </div>

            {cart.length === 0 && checkoutStep !== 4 ? (
              <div className="text-center py-20 bg-[#F5F5F0] max-w-lg mx-auto border border-neutral-300">
                <p className="font-serif text-lg text-neutral-700 mb-4">Your bag is currently empty.</p>
                <button
                  onClick={() => setCurrentView("shop")}
                  className="bg-black text-white text-xs tracking-widest uppercase font-bold py-3 px-6"
                >
                  Return to Boutique
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                
                {/* Left Side: Step Wizards */}
                <div className="lg:col-span-7 bg-white border border-neutral-200 p-6 sm:p-8">
                  
                  {/* Step Progress Indicators */}
                  <div className="flex justify-between items-center pb-8 border-b border-neutral-100 mb-8 text-xs tracking-[0.2em] uppercase font-medium">
                    <button
                      onClick={() => checkoutStep >= 1 && setCheckoutStep(1)}
                      className={`pb-2 border-b-2 transition-colors ${
                        checkoutStep === 1
                          ? "border-[#C5A880] text-black font-bold"
                          : checkoutStep > 1
                          ? "border-emerald-600 text-emerald-700"
                          : "border-transparent text-neutral-300 pointer-events-none"
                      }`}
                    >
                      1. Delivery Address
                    </button>
                    <button
                      onClick={() => checkoutStep >= 2 && setCheckoutStep(2)}
                      className={`pb-2 border-b-2 transition-colors ${
                        checkoutStep === 2
                          ? "border-[#C5A880] text-black font-bold"
                          : checkoutStep > 2
                          ? "border-emerald-600 text-emerald-700"
                          : "border-transparent text-neutral-300 pointer-events-none"
                      }`}
                    >
                      2. Delivery Method
                    </button>
                    <button
                      onClick={() => checkoutStep >= 3 && setCheckoutStep(3)}
                      className={`pb-2 border-b-2 transition-colors ${
                        checkoutStep === 3
                          ? "border-[#C5A880] text-black font-bold"
                          : "border-transparent text-neutral-300 pointer-events-none"
                      }`}
                    >
                      3. Vault Payment
                    </button>
                  </div>

                  {/* STEP 1: Shipping Information */}
                  {checkoutStep === 1 && (
                    <div className="space-y-6 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <h2 className="font-serif text-2xl uppercase tracking-wider text-black">Shipping Destination</h2>
                        {user ? (
                          <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 border border-emerald-200">
                            ✓ Authenticated: {user.name}
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              setCurrentView("account");
                              setAuthMode("login");
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            className="text-xs text-[#C5A880] underline hover:text-black font-medium"
                          >
                            Sign in to load saved profile
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Recipient Full Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g., Lady Evelyn Ashley"
                            value={shippingForm.name}
                            onChange={(e) => setShippingForm({ ...shippingForm, name: e.target.value })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                          />
                        </div>
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Recipient Email Address *</label>
                          <input
                            type="email"
                            required
                            placeholder="e.g., evelyn@ashley.com"
                            value={shippingForm.email}
                            onChange={(e) => setShippingForm({ ...shippingForm, email: e.target.value })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                          />
                        </div>
                      </div>

                      <div className="flex flex-col space-y-1">
                        <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Street Address *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., 85 Boulevard Saint-Germain, Apartment 4B"
                          value={shippingForm.address}
                          onChange={(e) => setShippingForm({ ...shippingForm, address: e.target.value })}
                          className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">City *</label>
                          <input
                            type="text"
                            required
                            placeholder="Paris"
                            value={shippingForm.city}
                            onChange={(e) => setShippingForm({ ...shippingForm, city: e.target.value })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                          />
                        </div>
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Postal Code *</label>
                          <input
                            type="text"
                            required
                            placeholder="75006"
                            value={shippingForm.postalCode}
                            onChange={(e) => setShippingForm({ ...shippingForm, postalCode: e.target.value })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                          />
                        </div>
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Country *</label>
                          <select
                            value={shippingForm.country}
                            onChange={(e) => setShippingForm({ ...shippingForm, country: e.target.value })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none h-10"
                          >
                            <option value="France">France</option>
                            <option value="United Kingdom">United Kingdom</option>
                            <option value="United States">United States</option>
                            <option value="Italy">Italy</option>
                            <option value="Japan">Japan</option>
                            <option value="Switzerland">Switzerland</option>
                          </select>
                        </div>
                      </div>

                      <div className="pt-6">
                        <button
                          onClick={() => {
                            if (!shippingForm.name || !shippingForm.email || !shippingForm.address || !shippingForm.city || !shippingForm.postalCode) {
                              alert("Please fill in all required destination fields.");
                              return;
                            }
                            setCheckoutStep(2);
                          }}
                          className="w-full bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-xs tracking-[0.25em] uppercase font-bold py-4 transition-colors duration-300 rounded-none"
                        >
                          Continue to Delivery Method <ChevronRight className="h-4 w-4 inline-block ml-1" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Delivery Method */}
                  {checkoutStep === 2 && (
                    <div className="space-y-6 animate-fade-in">
                      <h2 className="font-serif text-2xl uppercase tracking-wider text-black">Select Delivery Experience</h2>

                      <div className="space-y-4">
                        
                        {/* Method 1 */}
                        <label className={`block border p-4 cursor-pointer transition-all ${
                          shippingForm.deliverySpeed === "standard"
                            ? "border-[#C5A880] bg-[#FAF9F6] ring-1 ring-[#C5A880]"
                            : "border-neutral-200 hover:border-neutral-400 bg-white"
                        }`}>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <input
                                type="radio"
                                name="deliverySpeed"
                                value="standard"
                                checked={shippingForm.deliverySpeed === "standard"}
                                onChange={() => setShippingForm({ ...shippingForm, deliverySpeed: "standard" })}
                                className="mt-1 accent-black"
                              />
                              <div>
                                <span className="font-serif text-base tracking-wide uppercase font-semibold text-black block">
                                  Complimentary Signature Delivery
                                </span>
                                <span className="text-xs text-neutral-500 font-light block mt-1">
                                  3-5 business days. Hand-packaged in luxury linen gift boxes, shipped with carbon offset tracking.
                                </span>
                              </div>
                            </div>
                            <span className="text-xs text-[#C5A880] font-sans font-bold">FREE</span>
                          </div>
                        </label>

                        {/* Method 2 */}
                        <label className={`block border p-4 cursor-pointer transition-all ${
                          shippingForm.deliverySpeed === "express"
                            ? "border-[#C5A880] bg-[#FAF9F6] ring-1 ring-[#C5A880]"
                            : "border-neutral-200 hover:border-neutral-400 bg-white"
                        }`}>
                          <div className="flex items-start justify-between">
                            <div className="flex items-center space-x-3">
                              <input
                                type="radio"
                                name="deliverySpeed"
                                value="express"
                                checked={shippingForm.deliverySpeed === "express"}
                                onChange={() => setShippingForm({ ...shippingForm, deliverySpeed: "express" })}
                                className="mt-1 accent-black"
                              />
                              <div>
                                <span className="font-serif text-base tracking-wide uppercase font-semibold text-black block">
                                  Maison Express Overnight Priority
                                </span>
                                <span className="text-xs text-neutral-500 font-light block mt-1">
                                  Next-day delivery by 10:30 AM via priority vault carrier. Includes hand-delivery and on-demand signature.
                                </span>
                              </div>
                            </div>
                            <span className="text-xs text-black font-sans font-bold">$35.00</span>
                          </div>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-6">
                        <button
                          onClick={() => setCheckoutStep(1)}
                          className="border border-neutral-400 hover:border-black text-xs tracking-widest uppercase py-4 transition-all"
                        >
                          Back to Address
                        </button>
                        <button
                          onClick={() => setCheckoutStep(3)}
                          className="bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-xs tracking-[0.25em] uppercase font-bold py-4 transition-all"
                        >
                          Continue to Payment <ChevronRight className="h-4 w-4 inline-block ml-1" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Integrated Payment Gateway UI */}
                  {checkoutStep === 3 && (
                    <div className="space-y-8 animate-fade-in">
                      
                      <div className="flex items-center justify-between">
                        <h2 className="font-serif text-2xl uppercase tracking-wider text-black">Secure Vault Payment</h2>
                        <div className="flex items-center space-x-1 text-xs text-neutral-500">
                          <Lock className="h-3.5 w-3.5 text-[#C5A880]" />
                          <span>256-bit SSL Encrypted</span>
                        </div>
                      </div>

                      {/* Interactive Credit Card Mockup */}
                      <div className="relative w-full max-w-sm mx-auto aspect-[1.586/1] bg-gradient-to-tr from-[#0A0A0A] via-[#1A1A1A] to-[#2E2E2E] p-6 text-white rounded-xl shadow-2xl overflow-hidden border border-[#C5A880]/30 transition-transform duration-500">
                        
                        {/* Metallic Gold Chip */}
                        <div className="flex justify-between items-start mb-6">
                          <div className="w-12 h-9 bg-gradient-to-br from-[#E5D9C6] via-[#C5A880] to-[#A48B63] rounded-md shadow-inner"></div>
                          <span className="font-serif text-sm tracking-widest text-[#C5A880] italic">MAISON ELYSÉE</span>
                        </div>

                        {/* Card Number display */}
                        <div className="text-lg sm:text-xl tracking-[0.2em] font-mono mb-6 min-h-[28px] text-[#FAF9F6]">
                          {paymentForm.cardNumber || "••••  ••••  ••••  ••••"}
                        </div>

                        <div className="flex justify-between items-end">
                          <div>
                            <span className="text-[7px] tracking-widest uppercase text-[#C5A880] block mb-1">CARDHOLDER</span>
                            <span className="text-xs tracking-wider font-mono font-bold uppercase min-h-[16px] block">
                              {paymentForm.cardName || "VALUED MAISON PATRON"}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[7px] tracking-widest uppercase text-[#C5A880] block mb-1">EXPIRES</span>
                            <span className="text-xs tracking-wider font-mono font-bold min-h-[16px] block">
                              {paymentForm.cardExpiry || "MM/YY"}
                            </span>
                          </div>
                          <div className="text-right pl-4">
                            <span className="text-[7px] tracking-widest uppercase text-[#C5A880] block mb-1">CVV</span>
                            <span className="text-xs tracking-wider font-mono font-bold min-h-[16px] block">
                              {paymentForm.cardCvv || "•••"}
                            </span>
                          </div>
                        </div>

                        {/* Gold Foil Accent Seal */}
                        <div className="absolute -bottom-6 -right-6 w-24 h-24 bg-[#C5A880]/10 rounded-full blur-xl pointer-events-none"></div>
                      </div>

                      {/* Payment inputs */}
                      <div className="space-y-4 max-w-md mx-auto">
                        
                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Cardholder Name</label>
                          <input
                            type="text"
                            placeholder="Lady Evelyn Ashley"
                            value={paymentForm.cardName}
                            onChange={(e) => setPaymentForm({ ...paymentForm, cardName: e.target.value.toUpperCase() })}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none font-mono"
                          />
                        </div>

                        <div className="flex flex-col space-y-1">
                          <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Credit Card Number</label>
                          <input
                            type="text"
                            maxLength={19}
                            placeholder="4000 1234 5678 9010"
                            value={paymentForm.cardNumber}
                            onChange={(e) => {
                              // Auto-format spaces every 4 digits
                              const val = e.target.value.replace(/\s?/g, "").replace(/(\d{4})/g, "$1 ").trim();
                              setPaymentForm({ ...paymentForm, cardNumber: val });
                            }}
                            className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none font-mono"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col space-y-1">
                            <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Expiration Date</label>
                            <input
                              type="text"
                              maxLength={5}
                              placeholder="MM/YY"
                              value={paymentForm.cardExpiry}
                              onChange={(e) => {
                                let val = e.target.value;
                                if (val.length === 2 && !val.includes("/")) {
                                  val += "/";
                                }
                                setPaymentForm({ ...paymentForm, cardExpiry: val });
                              }}
                              className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none font-mono"
                            />
                          </div>
                          <div className="flex flex-col space-y-1">
                            <label className="text-[10px] tracking-widest uppercase text-neutral-500 font-semibold">Security Code (CVV)</label>
                            <input
                              type="password"
                              maxLength={4}
                              placeholder="123"
                              value={paymentForm.cardCvv}
                              onChange={(e) => setPaymentForm({ ...paymentForm, cardCvv: e.target.value.replace(/\D/g, "") })}
                              className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none font-mono"
                            />
                          </div>
                        </div>

                      </div>

                      <div className="bg-[#FAF9F6] border border-[#C5A880]/30 p-4 text-xs text-neutral-600 leading-relaxed font-light">
                        <p>
                          Your luxury transaction is safeguarded by Maison vault standards. The card details are simulated to represent instant luxury authorization. No real money will be charged.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4 pt-4">
                        <button
                          onClick={() => setCheckoutStep(2)}
                          className="border border-neutral-400 hover:border-black text-xs tracking-widest uppercase py-4 transition-all"
                        >
                          Back to Delivery
                        </button>
                        
                        <button
                          onClick={submitOrder}
                          disabled={isSubmittingOrder}
                          className="bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-xs tracking-[0.2em] uppercase font-bold py-4 transition-all duration-300 flex items-center justify-center space-x-2 rounded-none"
                        >
                          {isSubmittingOrder ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Authorizing Vault...</span>
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4" />
                              <span>Authorize & Pay ${getTotal().toLocaleString()}</span>
                            </>
                          )}
                        </button>
                      </div>

                    </div>
                  )}

                </div>

                {/* Right Side: Luxury Summary Invoice & Promotions */}
                <div className="lg:col-span-5 bg-[#F5F5F0] border border-neutral-200 p-6 sm:p-8 space-y-6">
                  
                  <h2 className="font-serif text-xl uppercase tracking-wider text-black border-b border-neutral-300 pb-3 font-semibold">
                    Luxury Order Invoice
                  </h2>

                  {/* Cart Item Row List */}
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                    {cart.map((item, idx) => (
                      <div key={idx} className="flex space-x-4 pb-4 border-b border-neutral-200/60 text-xs">
                        <div className="h-16 w-12 bg-white border border-neutral-200 overflow-hidden flex-shrink-0">
                          <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex-grow">
                          <h4 className="font-serif text-sm font-semibold text-black">{item.product.name}</h4>
                          <p className="text-[10px] text-neutral-500 font-light mt-0.5">
                            Size: {item.selectedSize} • Color: {item.selectedColor}
                          </p>
                          <p className="text-[10px] text-neutral-500 font-light">
                            Qty: {item.quantity}
                          </p>
                        </div>
                        <div className="text-right text-black font-medium">
                          ${(item.product.price * item.quantity).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Promo code area */}
                  <div className="pt-2">
                    <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-bold block mb-1">
                      Maison Promotion Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="e.g. WELCOME10, MAISON20"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        className="bg-white border border-neutral-300 text-xs px-3 py-2 flex-grow focus:outline-none focus:border-black rounded-none font-mono uppercase"
                      />
                      <button
                        onClick={applyPromo}
                        className="bg-black hover:bg-[#C5A880] text-white hover:text-black text-[10px] tracking-widest uppercase font-bold px-4 transition-colors rounded-none"
                      >
                        Apply
                      </button>
                    </div>
                    {promoApplied && (
                      <p className="text-[10px] text-emerald-700 font-semibold mt-1.5">
                        ✓ Promo applied: {discountPercent * 100}% Maison discount!
                      </p>
                    )}
                    {promoError && (
                      <p className="text-[10px] text-red-700 font-semibold mt-1.5">
                        ✗ {promoError}
                      </p>
                    )}
                  </div>

                  {/* Pricing Tally */}
                  <div className="space-y-2 text-xs pt-4 border-t border-neutral-300">
                    <div className="flex justify-between text-neutral-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-black">${getSubtotal().toLocaleString()} USD</span>
                    </div>

                    {promoApplied && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Maison Privilege Discount</span>
                        <span>-${getDiscountAmount().toLocaleString()} USD</span>
                      </div>
                    )}

                    <div className="flex justify-between text-neutral-600">
                      <span>Signature Insured Shipping</span>
                      <span>
                        {shippingForm.deliverySpeed === "express" ? "$35.00 USD" : "Complimentary"}
                      </span>
                    </div>

                    <div className="flex justify-between text-neutral-600">
                      <span>Complimentary Tailoring & Packing</span>
                      <span className="text-[#C5A880] font-semibold uppercase tracking-wider text-[9px]">Included</span>
                    </div>

                    <div className="w-full h-[1px] bg-neutral-300 my-2"></div>

                    <div className="flex justify-between text-sm font-bold text-black pt-1">
                      <span className="font-serif uppercase tracking-widest">Total Invoice</span>
                      <span className="font-sans text-base">${getTotal().toLocaleString()} USD</span>
                    </div>
                  </div>

                </div>

              </div>
            )}

          </div>
        )}

        {/* STEP 4: ORDER SUCCESS VIEW */}
        {currentView === "checkout" && checkoutStep === 4 && placedOrder && (
          <div className="max-w-3xl mx-auto px-4 py-16 text-center animate-fade-in">
            
            <div className="inline-flex items-center justify-center h-20 w-20 rounded-full border-2 border-[#C5A880] text-[#C5A880] mb-8 bg-[#0A0A0A]/5">
              <Check className="h-10 w-10 animate-bounce" />
            </div>

            <p className="text-xs tracking-[0.5em] text-[#C5A880] uppercase mb-2">Transacted Successfully</p>
            <h1 className="font-serif text-3xl sm:text-5xl uppercase tracking-wider mb-6 text-black">
              Thank You for Your Acquisition
            </h1>
            <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mb-8"></div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed font-light max-w-xl mx-auto mb-10">
              Your order has been authorized by the Maison vault and is currently being hand-packaged by our artisan team. A signature receipt, along with physical certificates of authenticity, has been dispatched to <strong className="text-black">{placedOrder.customerEmail}</strong>.
            </p>

            {/* Order info board */}
            <div className="bg-[#F5F5F0] border border-[#C5A880]/45 p-6 sm:p-8 max-w-md mx-auto text-left space-y-4 mb-10">
              <div className="flex justify-between text-xs border-b border-neutral-200 pb-2">
                <span className="text-neutral-500 uppercase tracking-wider">Order Reference:</span>
                <span className="font-mono font-bold text-black">{placedOrder.orderNumber}</span>
              </div>
              <div className="flex justify-between text-xs border-b border-neutral-200 pb-2">
                <span className="text-neutral-500 uppercase tracking-wider">Delivery Destination:</span>
                <span className="text-black font-semibold text-right">{placedOrder.shippingAddress}, {placedOrder.shippingCity}</span>
              </div>
              <div className="flex justify-between text-xs border-b border-neutral-200 pb-2">
                <span className="text-neutral-500 uppercase tracking-wider">Amount Paid:</span>
                <span className="font-bold text-black">${placedOrder.totalAmount.toLocaleString()} USD</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-neutral-500 uppercase tracking-wider">Delivery Timeframe:</span>
                <span className="text-[#C5A880] font-semibold">
                  {shippingForm.deliverySpeed === "express" ? "Priority Overnight (By 10:30 AM Tomorrow)" : "Complimentary Ground (3-5 Business Days)"}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => {
                  setCheckoutStep(1);
                  setPlacedOrder(null);
                  setCurrentView("shop");
                }}
                className="bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-xs tracking-widest uppercase font-bold py-4 px-8 transition-colors rounded-none"
              >
                Continue Browsing Boutique
              </button>
              
              <button
                onClick={() => {
                  // Direct to tracking
                  setTrackingNumberInput(placedOrder.orderNumber);
                  setTrackedOrder(placedOrder);
                  setCheckoutStep(1);
                  setCurrentView("order-tracking");
                }}
                className="border border-neutral-400 hover:border-black text-xs tracking-widest uppercase font-bold py-4 px-8 transition-colors rounded-none bg-white text-black"
              >
                Track Delivery Realtime
              </button>
            </div>

          </div>
        )}

        {/* VIEW 6: USER ACCOUNT VIP DASHBOARD */}
        {currentView === "account" && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-fade-in">
            
            {!user ? (
              // Sign In & Sign Up Panels
              <div className="max-w-md mx-auto bg-white border border-neutral-200 p-8 shadow-sm">
                <div className="text-center mb-8">
                  <p className="text-xs tracking-[0.4em] text-[#C5A880] uppercase mb-1">Maison Loyalty Gate</p>
                  <h1 className="font-serif text-3xl uppercase tracking-wider text-black">
                    {authMode === "login" ? "VIP Sign In" : "Register Account"}
                  </h1>
                  <div className="w-8 h-[1px] bg-[#C5A880] mx-auto mt-3"></div>
                </div>

                {authError && (
                  <div className="bg-red-50 text-red-700 text-xs p-3 border border-red-200 mb-6 text-center">
                    ✗ {authError}
                  </div>
                )}

                {authSuccess && (
                  <div className="bg-emerald-50 text-emerald-700 text-xs p-3 border border-emerald-200 mb-6 text-center">
                    ✓ {authSuccess}
                  </div>
                )}

                <form onSubmit={handleAuth} className="space-y-4">
                  {authMode === "register" && (
                    <div className="flex flex-col space-y-1">
                      <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Your Full Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Lady Evelyn Ashley"
                        value={authForm.name}
                        onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                        className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                      />
                    </div>
                  )}

                  <div className="flex flex-col space-y-1">
                    <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="concierge@maisonelysee.com"
                      value={authForm.email}
                      onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                      className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                    />
                  </div>

                  <div className="flex flex-col space-y-1">
                    <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Password *</label>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={authForm.password}
                      onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                      className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                    />
                  </div>

                  {authMode === "register" && (
                    <div className="flex flex-col space-y-1">
                      <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Mobile (for Delivery Alerts)</label>
                      <input
                        type="tel"
                        placeholder="+33 1 42 22 22 22"
                        value={authForm.phone}
                        onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                        className="bg-[#F5F5F0] border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-xs tracking-[0.25em] uppercase font-bold py-3.5 transition-colors duration-300 mt-6 rounded-none"
                  >
                    {authMode === "login" ? "Access My Account" : "Initiate Membership"}
                  </button>
                </form>

                <div className="mt-8 pt-6 border-t border-neutral-200 text-center text-xs">
                  {authMode === "login" ? (
                    <p className="text-neutral-500 font-light">
                      New to the Maison?{" "}
                      <button
                        onClick={() => { setAuthMode("register"); setAuthError(""); }}
                        className="text-[#C5A880] hover:text-black font-semibold underline"
                      >
                        Register for VIP Access
                      </button>
                    </p>
                  ) : (
                    <p className="text-neutral-500 font-light">
                      Already registered?{" "}
                      <button
                        onClick={() => { setAuthMode("login"); setAuthError(""); }}
                        className="text-[#C5A880] hover:text-black font-semibold underline"
                      >
                        Sign In Here
                      </button>
                    </p>
                  )}
                </div>

                <div className="mt-6 p-4 bg-[#F5F5F0] text-[10px] text-center text-neutral-500 leading-relaxed font-light">
                  * Membership unlocks 10% welcome discount, complimentary priority tailoring, invite-only trunk shows, and carbon-neutral express shipping.
                </div>

              </div>
            ) : (
              // Logged-in User Dashboard
              <div className="space-y-12 animate-fade-in">
                
                {/* VIP Profile Header */}
                <div className="bg-[#0A0A0A] text-[#FAF9F6] p-8 sm:p-10 border border-[#C5A880]/35 relative overflow-hidden">
                  
                  {/* Background branding */}
                  <div className="absolute right-10 bottom-0 text-7xl font-serif tracking-widest text-[#C5A880]/5 uppercase pointer-events-none select-none">
                    Elysée
                  </div>

                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center relative z-10 gap-6">
                    <div>
                      <span className="text-[10px] tracking-[0.4em] uppercase text-[#C5A880] font-semibold bg-[#C5A880]/10 px-3 py-1.5 border border-[#C5A880]/40 rounded-full">
                        {user.tier} Membership
                      </span>
                      <h1 className="font-serif text-3xl sm:text-5xl uppercase tracking-wider mt-4">
                        Welcome back, {user.name}
                      </h1>
                      <p className="text-xs text-neutral-400 font-light mt-1">
                        Maison Member since {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        onClick={() => setCurrentView("shop")}
                        className="bg-[#C5A880] hover:bg-[#FAF9F6] text-black text-xs tracking-widest uppercase font-bold py-3 px-6 transition-colors rounded-none"
                      >
                        Shop New Arrivals
                      </button>
                      <button
                        onClick={handleLogout}
                        className="bg-transparent hover:bg-white/10 text-white text-xs tracking-widest uppercase font-medium py-3 px-6 border border-white/20 hover:border-white transition-colors rounded-none"
                      >
                        Log Out
                      </button>
                    </div>
                  </div>

                  {/* VIP Perks Indicator */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mt-8 pt-8 border-t border-neutral-800 text-xs">
                    <div className="flex items-center space-x-3 text-neutral-300">
                      <Truck className="h-5 w-5 text-[#C5A880]" />
                      <span>Complimentary Worldwide Priority Courier</span>
                    </div>
                    <div className="flex items-center space-x-3 text-neutral-300">
                      <Gift className="h-5 w-5 text-[#C5A880]" />
                      <span>Trunk Show Invitations & Pre-order Slots</span>
                    </div>
                    <div className="flex items-center space-x-3 text-neutral-300">
                      <Sparkles className="h-5 w-5 text-[#C5A880]" />
                      <span>Dedicated Maison Concierge: Available 24/7</span>
                    </div>
                  </div>

                </div>

                {/* Main Dashboard Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Column: Order History */}
                  <div className="lg:col-span-8 space-y-6">
                    <h2 className="font-serif text-2xl uppercase tracking-wider text-black border-b border-neutral-200 pb-3 font-semibold">
                      Your Acquisition History
                    </h2>

                    {isLoadingOrders ? (
                      <div className="text-center py-10">
                        <RefreshCw className="h-8 w-8 animate-spin text-[#C5A880] mx-auto" />
                        <p className="text-xs text-neutral-500 mt-2 font-light">Retrieving archives...</p>
                      </div>
                    ) : userOrders.length === 0 ? (
                      <div className="text-center py-16 bg-[#F5F5F0] border border-dashed border-neutral-300">
                        <ShoppingBag className="h-8 w-8 text-[#C5A880] mx-auto mb-3" />
                        <h4 className="font-serif text-lg tracking-wide uppercase mb-1">No Orders Recorded Yet</h4>
                        <p className="text-xs text-neutral-500 font-light max-w-xs mx-auto leading-relaxed mb-6">
                          Any custom tailoring or ready-to-wear orders placed under your email will instantly appear here.
                        </p>
                        <button
                          onClick={() => setCurrentView("shop")}
                          className="bg-black text-white text-xs tracking-widest uppercase font-bold py-2.5 px-6"
                        >
                          Discover Boutique
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {userOrders.map((order) => (
                          <div key={order.id} className="bg-white border border-neutral-200 p-6 space-y-4 shadow-sm">
                            
                            {/* Order Title Line */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3 text-xs">
                              <div>
                                <span className="text-neutral-500 uppercase">Order Ref: </span>
                                <strong className="font-mono font-bold text-black text-sm">{order.orderNumber}</strong>
                              </div>
                              <div className="text-neutral-500">
                                Placed on {new Date(order.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                              </div>
                              <div>
                                <span className="bg-[#C5A880]/15 text-[#C5A880] font-semibold tracking-wider uppercase px-2.5 py-1 text-[9px] border border-[#C5A880]/30 rounded-full">
                                  Status: {order.status}
                                </span>
                              </div>
                            </div>

                            {/* Order Items List */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {order.items && order.items.map((item: any, idx: number) => (
                                <div key={idx} className="flex space-x-3 items-center text-xs">
                                  <div className="h-12 w-9 bg-neutral-100 border border-neutral-200 overflow-hidden flex-shrink-0">
                                    <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                                  </div>
                                  <div>
                                    <p className="font-serif font-bold text-black">{item.name}</p>
                                    <p className="text-[10px] text-neutral-500">
                                      Size: {item.size} • Color: {item.color} • Qty: {item.quantity}
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Order Footer summary & tracking */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between pt-3 border-t border-neutral-100 text-xs gap-3">
                              <div>
                                <span className="text-neutral-500 uppercase">Total Invoice: </span>
                                <strong className="text-black font-sans">${order.totalAmount.toLocaleString()} USD</strong>
                              </div>

                              <button
                                onClick={() => {
                                  setTrackingNumberInput(order.orderNumber);
                                  setTrackedOrder(order);
                                  setTrackingError(null);
                                  setCurrentView("order-tracking");
                                  window.scrollTo({ top: 0, behavior: "smooth" });
                                }}
                                className="inline-flex items-center text-[#C5A880] hover:text-black font-semibold transition-colors"
                              >
                                View Live Carrier Tracking <ChevronRight className="h-4 w-4 ml-0.5" />
                              </button>
                            </div>

                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Profile Preferences */}
                  <div className="lg:col-span-4 bg-[#F5F5F0] border border-neutral-200 p-6 space-y-6 h-fit">
                    
                    <h2 className="font-serif text-xl uppercase tracking-wider text-black border-b border-neutral-300 pb-2 font-semibold">
                      VIP Account Settings
                    </h2>

                    <div className="space-y-4 text-xs">
                      
                      <div className="flex flex-col space-y-1">
                        <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Prestige Name</label>
                        <input
                          type="text"
                          defaultValue={user.name}
                          id="pref-name"
                          className="bg-white border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                        />
                      </div>

                      <div className="flex flex-col space-y-1">
                        <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Private Mobile</label>
                        <input
                          type="tel"
                          defaultValue={user.phone || ""}
                          placeholder="+33 1 42 22 22 22"
                          id="pref-phone"
                          className="bg-white border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none"
                        />
                      </div>

                      <div className="flex flex-col space-y-1">
                        <label className="text-[9px] tracking-widest uppercase text-neutral-500 font-semibold">Preferred Language</label>
                        <select
                          id="pref-lang"
                          defaultValue={user.preferredLanguage}
                          className="bg-white border border-neutral-300 p-2.5 text-xs tracking-wider focus:outline-none focus:border-black rounded-none h-10"
                        >
                          <option value="English">English (EN)</option>
                          <option value="French">Français (FR)</option>
                          <option value="Italian">Italiano (IT)</option>
                          <option value="Japanese">日本語 (JA)</option>
                        </select>
                      </div>

                      <button
                        onClick={() => {
                          const name = (document.getElementById("pref-name") as HTMLInputElement).value;
                          const phone = (document.getElementById("pref-phone") as HTMLInputElement).value;
                          const lang = (document.getElementById("pref-lang") as HTMLSelectElement).value;
                          handleUpdateProfile(name, phone, lang);
                        }}
                        className="w-full bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black text-[10px] tracking-widest uppercase font-bold py-3 transition-colors duration-300 rounded-none border border-black"
                      >
                        Save Preferences
                      </button>

                    </div>

                    <div className="border-t border-neutral-300 pt-6 space-y-3 text-xs">
                      <h4 className="font-serif text-sm font-semibold text-black uppercase tracking-wider">Maison Private Concierge</h4>
                      <p className="text-neutral-500 font-light leading-relaxed">
                        For custom fittings, private trunk shows, or bespoke tailoring assistance, dial our private line or contact your dedicated advisor.
                      </p>
                      <div className="font-mono text-[11px] text-[#C5A880] font-bold space-y-1">
                        <div>Tel: +33 1 44 98 00 22</div>
                        <div>Email: concierge@maisonelysee.com</div>
                      </div>
                    </div>

                  </div>

                </div>

              </div>
            )}

          </div>
        )}

        {/* VIEW 7: LIVE ORDER TRACKING VIEW */}
        {currentView === "order-tracking" && (
          <div className="max-w-3xl mx-auto px-4 py-16 animate-fade-in">
            
            <div className="text-center mb-12">
              <p className="text-xs tracking-[0.4em] uppercase text-[#C5A880] mb-2 font-medium">Realtime Transit Vault</p>
              <h1 className="font-serif text-4xl sm:text-5xl uppercase tracking-wider text-black">
                Signature Order Tracking
              </h1>
              <div className="w-12 h-[1px] bg-[#C5A880] mx-auto mt-4"></div>
            </div>

            {/* Tracking Search Input Form */}
            <div className="bg-white border border-neutral-200 p-6 sm:p-8 mb-10 shadow-sm">
              <form onSubmit={trackOrder} className="space-y-4">
                <div className="flex flex-col space-y-2">
                  <label className="text-xs tracking-wider uppercase text-neutral-500 font-semibold">
                    Enter Your Maison Order Reference Number
                  </label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      required
                      placeholder="e.g. MAISON-2026-A4E2"
                      value={trackingNumberInput}
                      onChange={(e) => setTrackingNumberInput(e.target.value)}
                      className="bg-[#F5F5F0] border border-neutral-300 px-4 py-3 text-sm tracking-widest focus:outline-none focus:border-black rounded-none flex-grow font-mono uppercase"
                    />
                    <button
                      type="submit"
                      disabled={isTrackingLoading}
                      className="bg-[#0A0A0A] hover:bg-[#C5A880] text-[#FAF9F6] hover:text-black text-xs tracking-widest uppercase font-bold py-3 px-8 transition-colors duration-300 flex items-center justify-center space-x-2"
                    >
                      {isTrackingLoading ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Locating...</span>
                        </>
                      ) : (
                        <>
                          <Search className="h-4 w-4" />
                          <span>Locate Shipment</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>

              {trackingError && (
                <div className="bg-red-50 text-red-700 text-xs p-3 border border-red-200 mt-4 text-center">
                  ✗ {trackingError}
                </div>
              )}
            </div>

            {/* Tracked Order Result Details */}
            {trackedOrder && (
              <div className="bg-white border border-neutral-200 p-6 sm:p-8 space-y-8 shadow-sm animate-fade-in">
                
                {/* Header overview */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-neutral-100 pb-4 text-xs gap-2">
                  <div>
                    <span className="text-neutral-500 uppercase">Order Ref: </span>
                    <strong className="font-mono text-black font-bold text-sm">{trackedOrder.orderNumber}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-500 uppercase">Placed: </span>
                    <span className="text-black font-semibold">{new Date(trackedOrder.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                  </div>
                  <div>
                    <span className="bg-emerald-50 text-emerald-700 font-semibold tracking-wider uppercase px-2.5 py-1 text-[9px] border border-emerald-200 rounded-full">
                      Status: {trackedOrder.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Dynamic visual tracking stepper */}
                <div>
                  <h3 className="text-xs tracking-widest uppercase text-neutral-500 font-semibold mb-6">Real-Time Transit Progress</h3>
                  
                  <div className="relative">
                    {/* Background track line */}
                    <div className="absolute top-4 left-4 right-4 h-0.5 bg-neutral-200 pointer-events-none"></div>
                    
                    {/* Active highlighted line portion */}
                    <div className={`absolute top-4 left-4 h-0.5 bg-[#C5A880] pointer-events-none transition-all duration-500 ${
                      trackedOrder.status === "pending" ? "w-0" :
                      trackedOrder.status === "processing" ? "w-1/3" :
                      trackedOrder.status === "shipped" ? "w-2/3" : "w-[96%]"
                    }`}></div>

                    {/* Stepper Node Circles */}
                    <div className="flex justify-between items-start relative z-10 text-[9px] sm:text-[11px]">
                      
                      {/* Step 1 */}
                      <div className="flex flex-col items-center text-center max-w-[80px]">
                        <div className="h-8.5 w-8.5 rounded-full bg-[#0A0A0A] text-white flex items-center justify-center border-2 border-black">
                          <Check className="h-3.5 w-3.5" />
                        </div>
                        <span className="font-semibold text-black mt-2">Authorized</span>
                        <span className="text-[8px] text-neutral-400 font-light">Maison Vault</span>
                      </div>

                      {/* Step 2 */}
                      <div className="flex flex-col items-center text-center max-w-[80px]">
                        <div className={`h-8.5 w-8.5 rounded-full flex items-center justify-center border-2 ${
                          ["processing", "shipped", "delivered"].includes(trackedOrder.status)
                            ? "bg-[#0A0A0A] text-white border-black"
                            : "bg-white text-neutral-400 border-neutral-300"
                        }`}>
                          {["processing", "shipped", "delivered"].includes(trackedOrder.status) ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <span>2</span>
                          )}
                        </div>
                        <span className={`mt-2 ${["processing", "shipped", "delivered"].includes(trackedOrder.status) ? "font-semibold text-black" : "text-neutral-400"}`}>
                          Tailoring
                        </span>
                        <span className="text-[8px] text-neutral-400 font-light">Hand-Packaging</span>
                      </div>

                      {/* Step 3 */}
                      <div className="flex flex-col items-center text-center max-w-[80px]">
                        <div className={`h-8.5 w-8.5 rounded-full flex items-center justify-center border-2 ${
                          ["shipped", "delivered"].includes(trackedOrder.status)
                            ? "bg-[#C5A880] text-black border-[#C5A880]"
                            : "bg-white text-neutral-400 border-neutral-300"
                        }`}>
                          {["shipped", "delivered"].includes(trackedOrder.status) ? (
                            <Truck className="h-3.5 w-3.5" />
                          ) : (
                            <span>3</span>
                          )}
                        </div>
                        <span className={`mt-2 ${["shipped", "delivered"].includes(trackedOrder.status) ? "font-semibold text-black" : "text-neutral-400"}`}>
                          In Transit
                        </span>
                        <span className="text-[8px] text-neutral-400 font-light">DHL Priority Vault</span>
                      </div>

                      {/* Step 4 */}
                      <div className="flex flex-col items-center text-center max-w-[80px]">
                        <div className={`h-8.5 w-8.5 rounded-full flex items-center justify-center border-2 ${
                          trackedOrder.status === "delivered"
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-white text-neutral-400 border-neutral-300"
                        }`}>
                          {trackedOrder.status === "delivered" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <span>4</span>
                          )}
                        </div>
                        <span className={`mt-2 ${trackedOrder.status === "delivered" ? "font-semibold text-emerald-800" : "text-neutral-400"}`}>
                          Hand Delivered
                        </span>
                        <span className="text-[8px] text-neutral-400 font-light">Signature Required</span>
                      </div>

                    </div>
                  </div>

                </div>

                {/* Transit Details Text Box */}
                <div className="bg-[#F5F5F0] p-4 text-xs text-neutral-700 leading-relaxed font-light space-y-3">
                  <h4 className="font-serif font-bold text-black uppercase tracking-wider">Carrier Logs:</h4>
                  <div className="space-y-2 text-[11px]">
                    <div className="flex justify-between border-b border-neutral-200 pb-1.5">
                      <span className="text-neutral-400">Activity Location</span>
                      <span className="text-black font-semibold">DHL Air Hub (Paris Charles de Gaulle)</span>
                    </div>
                    <div className="flex justify-between border-b border-neutral-200 pb-1.5">
                      <span className="text-neutral-400">Current Status</span>
                      <span className="text-black font-semibold">Pre-authorized signature required, awaiting airline scheduling</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-400">Estimated Delivery Date</span>
                      <span className="text-[#C5A880] font-bold">Within 3-4 Business Days</span>
                    </div>
                  </div>
                </div>

                {/* Order Items Summary */}
                <div className="space-y-4">
                  <h3 className="text-xs tracking-widest uppercase text-neutral-500 font-semibold">Acquired Articles</h3>
                  <div className="space-y-3">
                    {trackedOrder.items && trackedOrder.items.map((item: any, idx: number) => (
                      <div key={idx} className="flex space-x-4 items-center text-xs pb-3 border-b border-neutral-100">
                        <div className="h-14 w-10 bg-neutral-100 border border-neutral-200 overflow-hidden flex-shrink-0">
                          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="flex-grow">
                          <h4 className="font-serif font-bold text-black">{item.name}</h4>
                          <p className="text-[10px] text-neutral-500">
                            Size: {item.size} • Color: {item.color} • Qty: {item.quantity}
                          </p>
                        </div>
                        <div className="text-right text-black font-semibold">
                          ${(item.price * item.quantity).toLocaleString()} USD
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between text-xs font-bold text-black pt-2">
                    <span className="uppercase tracking-wider">Total Invoice Paid</span>
                    <span>${trackedOrder.totalAmount.toLocaleString()} USD</span>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* Persistent Shopping Bag Slide-Over Panel */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop blur */}
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity" onClick={() => setCartOpen(false)}></div>
          
          <div className="relative w-full max-w-md bg-[#FAF9F6] text-[#0A0A0A] border-l border-[#C5A880]/30 shadow-2xl flex flex-col h-full z-10 transition-transform duration-300">
            
            {/* Slide-over Header */}
            <div className="p-6 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ShoppingBag className="h-5 w-5 text-[#C5A880]" />
                <span className="font-serif text-lg tracking-widest uppercase text-black font-semibold">Your Shopping Bag</span>
              </div>
              <button onClick={() => setCartOpen(false)} className="text-black hover:text-[#C5A880] p-1">
                <X className="h-6 w-6" />
              </button>
            </div>

            {/* Slide-over Items list */}
            <div className="flex-grow overflow-y-auto p-6 space-y-6">
              {cart.length === 0 ? (
                <div className="text-center py-20 space-y-4">
                  <ShoppingBag className="h-10 w-10 text-neutral-300 mx-auto" />
                  <p className="font-serif text-lg text-neutral-500">Your bag is completely empty.</p>
                  <p className="text-xs text-neutral-400 font-light">Select from our premium collections to begin.</p>
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      setCurrentView("shop");
                    }}
                    className="bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-[10px] tracking-widest uppercase font-bold py-3 px-6 transition-colors"
                  >
                    Explore Catalog
                  </button>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div key={idx} className="flex space-x-4 pb-6 border-b border-neutral-200/60 text-xs">
                    
                    {/* Item Image */}
                    <div className="h-24 w-18 bg-neutral-100 border border-neutral-200 overflow-hidden flex-shrink-0 cursor-pointer" onClick={() => { viewProduct(item.product); setCartOpen(false); }}>
                      <img src={item.product.imageUrl} alt={item.product.name} className="h-full w-full object-cover" />
                    </div>

                    {/* Item Text details */}
                    <div className="flex-grow flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h4 className="font-serif font-bold text-sm text-black hover:text-[#C5A880] cursor-pointer" onClick={() => { viewProduct(item.product); setCartOpen(false); }}>
                            {item.product.name}
                          </h4>
                          <button onClick={() => removeFromCart(idx)} className="text-neutral-400 hover:text-red-600 p-0.5">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[10px] text-neutral-500 font-light mt-1 uppercase tracking-wider">
                          Color: <strong className="text-black">{item.selectedColor}</strong> • Size: <strong className="text-black">{item.selectedSize}</strong>
                        </p>
                      </div>

                      {/* Quantity controls */}
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center border border-neutral-300 bg-white text-[10px]">
                          <button
                            onClick={() => updateCartQty(idx, item.quantity - 1)}
                            className="px-2.5 py-1 hover:bg-neutral-100 font-bold"
                          >
                            -
                          </button>
                          <span className="px-3 py-1 font-bold font-sans">{item.quantity}</span>
                          <button
                            onClick={() => updateCartQty(idx, item.quantity + 1)}
                            className="px-2.5 py-1 hover:bg-neutral-100 font-bold"
                          >
                            +
                          </button>
                        </div>
                        <div className="text-right text-black font-semibold font-sans">
                          ${(item.product.price * item.quantity).toLocaleString()} USD
                        </div>
                      </div>

                    </div>

                  </div>
                ))
              )}
            </div>

            {/* Slide-over Footer Tally & Checkout */}
            {cart.length > 0 && (
              <div className="p-6 bg-[#F5F5F0] border-t border-neutral-200 space-y-4 text-xs">
                
                <div className="flex justify-between items-center text-neutral-600">
                  <span>Estimated Subtotal</span>
                  <span className="text-base font-bold text-black font-sans">${getSubtotal().toLocaleString()} USD</span>
                </div>

                <p className="text-[10px] text-neutral-500 font-light italic">
                  * Shipping, tailored adjustments, and taxes are computed at checkout.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setCartOpen(false)}
                    className="border border-neutral-400 hover:border-black text-[10px] tracking-widest uppercase font-semibold py-3 transition-colors bg-white text-black"
                  >
                    Keep Browsing
                  </button>
                  <button
                    onClick={() => {
                      setCartOpen(false);
                      setCheckoutStep(1);
                      setCurrentView("checkout");
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="bg-[#0A0A0A] hover:bg-[#C5A880] text-white hover:text-black text-[10px] tracking-[0.2em] uppercase font-bold py-3 transition-colors border border-black shadow-lg"
                  >
                    Secure Checkout
                  </button>
                </div>

              </div>
            )}

          </div>
        </div>
      )}

      {/* Luxury Editorial Footer */}
      <footer className="bg-[#0A0A0A] text-[#FAF9F6] pt-20 pb-12 border-t border-[#C5A880]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 text-xs font-light tracking-wider text-neutral-400">
          
          {/* Logo & Brand Philosophy */}
          <div className="lg:col-span-2 space-y-4">
            <span className="font-serif text-2xl tracking-[0.2em] text-[#C5A880] uppercase block font-light">MAISON ELYSÉE</span>
            <p className="leading-relaxed text-neutral-400 max-w-sm">
              An architectural exploration of the pure silhouette. We handcraft generational, low-impact luxury clothing in France and Italy. Inspired by Parisian modernism and timeless high-end tailoring.
            </p>
            <div className="pt-2 flex items-center space-x-3 text-[10px] tracking-widest uppercase text-[#C5A880] font-semibold">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>All ateliers carbon-neutral certified</span>
            </div>
          </div>

          {/* Quick Shop Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-sm tracking-widest text-[#C5A880] uppercase font-semibold">The Collections</h4>
            <ul className="space-y-2.5">
              <li>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("outerwear"); }}
                  className="hover:text-[#FAF9F6] transition-colors text-left"
                >
                  Generational Outerwear
                </button>
              </li>
              <li>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("ready-to-wear"); }}
                  className="hover:text-[#FAF9F6] transition-colors text-left"
                >
                  Mulberry Silk Dresses
                </button>
              </li>
              <li>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("knitwear"); }}
                  className="hover:text-[#FAF9F6] transition-colors text-left"
                >
                  Cashmere Knitwear
                </button>
              </li>
              <li>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("tailoring"); }}
                  className="hover:text-[#FAF9F6] transition-colors text-left"
                >
                  Peaked Lapel Blazers
                </button>
              </li>
              <li>
                <button
                  onClick={() => { setCurrentView("shop"); setSelectedCategory("accessories"); }}
                  className="hover:text-[#FAF9F6] transition-colors text-left"
                >
                  Vegetable-Tanned Leather
                </button>
              </li>
            </ul>
          </div>

          {/* Services Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-sm tracking-widest text-[#C5A880] uppercase font-semibold">Maison Services</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => setCurrentView("order-tracking")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Track Delivery
                </button>
              </li>
              <li>
                <button onClick={() => { setCurrentView("account"); setAuthMode("register"); }} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Initiate VIP Membership
                </button>
              </li>
              <li>
                <button onClick={() => alert("Tailoring scheduler: Please email concierge@maisonelysee.com")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Artisanal Custom Fitting
                </button>
              </li>
              <li>
                <button onClick={() => alert("Gift Wrapping: All orders are wrapped in signature linen boxes for free.")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Gift Wrapping & Artistry
                </button>
              </li>
              <li>
                <button onClick={() => alert("Locations: Paris CDG, Milan Galleria, NY Fifth Ave")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Private Salon Locations
                </button>
              </li>
            </ul>
          </div>

          {/* Corporate Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-sm tracking-widest text-[#C5A880] uppercase font-semibold">The House</h4>
            <ul className="space-y-2.5">
              <li>
                <button onClick={() => alert("Our Story: Founded in 2026 to celebrate silent luxury.")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Our Atelier Philosophy
                </button>
              </li>
              <li>
                <button onClick={() => alert("Traceability: 100% of our silk is certified organic.")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Ecology & Traceability
                </button>
              </li>
              <li>
                <button onClick={() => alert("Careers: Write to hr@maisonelysee.com")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Sartorial Careers
                </button>
              </li>
              <li>
                <button onClick={() => alert("Press: contact@maisonelysee.com")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Press Inquiries
                </button>
              </li>
              <li>
                <button onClick={() => alert("Terms: Luxury consumer protection standards apply.")} className="hover:text-[#FAF9F6] transition-colors text-left">
                  Terms of Carriage
                </button>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom copyright and legal line */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16 pt-8 border-t border-neutral-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] tracking-widest text-neutral-500 uppercase">
          <div>
            © 2026 MAISON ELYSÉE PARIS. ALL RIGHTS RESERVED.
          </div>
          <div className="flex space-x-6">
            <button onClick={() => alert("Privacy Policy")} className="hover:text-[#FAF9F6] transition-colors">Privacy & Cookie Policy</button>
            <span>•</span>
            <button onClick={() => alert("Security Standards")} className="hover:text-[#FAF9F6] transition-colors">Vault Security</button>
            <span>•</span>
            <button onClick={() => alert("Accessibility")} className="hover:text-[#FAF9F6] transition-colors">Accessibility statement</button>
          </div>
        </div>
      </footer>

    </div>
  );
}
