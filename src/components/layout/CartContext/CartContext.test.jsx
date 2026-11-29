import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CartContext, CartProvider } from "./CartContext.jsx";
import { useContext } from "react";

const item = (overrides = {}) => ({
  id: "kopp",
  name: "Kopp",
  price: 280,
  priceId: "price_1",
  images: ["/kopp.webp"],
  stock: 1,
  quantity: 1,
  ...overrides,
});

const liveProduct = (overrides = {}) => ({
  id: "kopp",
  name: "Kopp",
  price: 300,
  priceId: "price_2",
  images: ["/ny.webp"],
  stock: 1,
  active: true,
  ...overrides,
});

const renderCart = () => renderHook(() => useContext(CartContext), { wrapper: CartProvider });

describe("CartProvider stored cart", () => {
  beforeEach(() => localStorage.clear());

  it.each([
    ["null", "null"],
    ["an object", "{}"],
    ["broken JSON", "{"],
  ])("starts empty when the stored value is %s", (_name, raw) => {
    localStorage.setItem("cart", raw);
    expect(renderCart().result.current.cart).toEqual([]);
  });

  it("drops items with missing or mistyped fields and keeps valid ones", () => {
    const noPriceId = { ...item({ id: "a" }), priceId: undefined };
    localStorage.setItem(
      "cart",
      JSON.stringify([item(), noPriceId, item({ id: "b", price: "280" }), item({ id: "c", images: null }), null, "x"]),
    );
    expect(renderCart().result.current.cart.map((i) => i.id)).toEqual(["kopp"]);
  });
});

describe("CartProvider actions", () => {
  beforeEach(() => localStorage.clear());

  it("caps quantity at stock when the same product is added again", () => {
    const { result } = renderCart();
    act(() => result.current.addItem(item({ stock: 2 }), 1));
    act(() => result.current.addItem(item({ stock: 2 }), 5));
    expect(result.current.cart[0].quantity).toBe(2);
  });

  it("syncWithProducts takes live data and removes sold or missing items, returning their names", () => {
    localStorage.setItem("cart", JSON.stringify([item(), item({ id: "vas", name: "Vas" }), item({ id: "skal", name: "Skål" })]));
    const { result } = renderCart();

    let removed;
    act(() => {
      removed = result.current.syncWithProducts([liveProduct(), liveProduct({ id: "vas", name: "Vas", active: false })]);
    });

    expect(removed).toEqual(["Vas", "Skål"]);
    expect(result.current.cart).toEqual([
      expect.objectContaining({ id: "kopp", price: 300, priceId: "price_2", images: ["/ny.webp"] }),
    ]);
  });
});
