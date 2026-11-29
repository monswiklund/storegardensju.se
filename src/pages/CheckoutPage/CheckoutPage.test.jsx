import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../contexts/ToastContext", () => ({ useToast: () => ({ info: vi.fn() }) }));
import CheckoutPage from "./CheckoutPage.jsx";
import { ProductContext } from "../../components/layout/ProductContext/ProductContext.jsx";
import { CartContext } from "../../components/layout/CartContext/CartContext.jsx";

const renderWithSubtotal = (subtotal) => {
  const cart = [{ id: "vas", name: "Vas", price: subtotal, quantity: 1, images: [] }];
  const { container } = render(
    <MemoryRouter>
      <CartContext.Provider value={{ cart, getTotal: () => subtotal, syncWithProducts: () => [] }}>
        <ProductContext.Provider value={{ products: [], loading: true, error: null, load: () => {} }}>
          <CheckoutPage />
        </ProductContext.Provider>
      </CartContext.Provider>
    </MemoryRouter>
  );
  // Amounts in on-screen order: Delsumma, Frakt, Totalt.
  return [...container.querySelectorAll(".order-total-row span:last-child")].map(
    (cell) => cell.textContent
  );
};

describe("CheckoutPage totals", () => {
  it("shows the 49 kr shipping as its own row, so the rows add up to Totalt", () => {
    expect(renderWithSubtotal(450)).toEqual(["450 kr", "49 kr", "499 kr"]);
  });

  it("charges no shipping from 500 kr", () => {
    const [subtotal, shipping, total] = renderWithSubtotal(500);
    expect(subtotal).toBe("500 kr");
    expect(shipping).not.toMatch(/\d/);
    expect(total).toBe("500 kr");
  });
});
