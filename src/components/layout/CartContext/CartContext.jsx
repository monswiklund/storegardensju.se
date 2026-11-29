// File: src/context/CartContext.jsx
import {
  createContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";

export const CartContext = createContext();

const isValidItem = (item) =>
  item !== null &&
  typeof item === "object" &&
  typeof item.id === "string" &&
  typeof item.priceId === "string" &&
  typeof item.price === "number" &&
  Array.isArray(item.images) &&
  Number.isInteger(item.quantity) &&
  item.quantity > 0;

// The stored cart is untrusted: anything but a list of well-formed items is dropped.
function readStoredCart() {
  try {
    const stored = JSON.parse(localStorage.getItem("cart"));
    return Array.isArray(stored) ? stored.filter(isValidItem) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState(readStoredCart);

  const [isCartOpen, setIsCartOpen] = useState(false);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {
      // Ignore storage write failures.
    }
  }, [cart]);

  // Kolla om produkt redan finns i cart
  const isInCart = useCallback(
    (productId) => cart.some((p) => p.id === productId),
    [cart]
  );

  const addItem = useCallback((product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((p) => p.id === product.id);
      if (idx > -1) {
        // Produkt finns redan - för unika produkter, lägg inte till igen
        // Om produkten har stock > 1, tillåt ökning upp till stock
        const currentItem = prev[idx];
        const maxQty = product.stock || 1; // Default 1 för unika produkter
        const newQty = Math.min(currentItem.quantity + qty, maxQty);

        if (newQty === currentItem.quantity) {
          // Redan max antal, returnera oförändrat
          return prev;
        }

        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: newQty };
        return copy;
      }
      return [...prev, { ...product, quantity: qty }];
    });
    setIsCartOpen(true);
  }, []);

  const removeItem = useCallback(
    (id) => setCart((prev) => prev.filter((p) => p.id !== id)),
    []
  );

  const updateQuantity = useCallback(
    (id, quantity) =>
      setCart((prev) =>
        prev.map((p) => (p.id === id ? { ...p, quantity } : p))
      ),
    []
  );

  /**
   * Brings the cart in line with the live product list: price, priceId, stock, name and images
   * come from the product, and an item whose product is gone or sold out is removed.
   * Returns the names of the removed items.
   */
  const syncWithProducts = useCallback(
    (products) => {
      const removed = [];
      const next = [];
      for (const item of cart) {
        const live = products.find((p) => p.id === item.id);
        if (!live || !live.active) {
          removed.push(item.name);
          continue;
        }
        const { price, priceId, stock, name, images } = live;
        next.push({ ...item, price, priceId, stock, name, images, quantity: Math.min(item.quantity, stock || 1) });
      }
      if (JSON.stringify(next) !== JSON.stringify(cart)) setCart(next);
      return removed;
    },
    [cart]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    // Rensa även localStorage direkt för säkerhets skull
    try {
      localStorage.removeItem("cart");
    } catch {
      // Ignore storage removal failures.
    }
  }, []);

  // Beräkna totalsumma (memoized)
  const total = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const getTotal = useCallback(() => total, [total]);

  // Antal items totalt (memoized)
  const itemCount = useMemo(
    () => cart.reduce((count, item) => count + item.quantity, 0),
    [cart]
  );
  const getItemCount = useCallback(() => itemCount, [itemCount]);

  return (
    <CartContext.Provider
      value={{
        cart,
        addItem,
        removeItem,
        updateQuantity,
        syncWithProducts,
        clearCart,
        getTotal,
        getItemCount,
        isInCart,
        isCartOpen,
        openCart,
        closeCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
