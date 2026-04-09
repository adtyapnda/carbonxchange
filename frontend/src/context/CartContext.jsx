import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext();

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  const addToCart = (listing, tons) => {
    const maxAvail = listing.available;
    setItems((prev) => {
      const existing = prev.find((item) => item.listing.id === listing.id);
      if (existing) {
        return prev.map((item) =>
          item.listing.id === listing.id
            ? { ...item, tons: Math.min(item.tons + tons, maxAvail) }
            : item
        );
      }
      return [...prev, { listing, tons: Math.min(tons, maxAvail) }];
    });
  };

  const removeFromCart = (listingId) => {
    setItems((prev) => prev.filter((item) => item.listing.id !== listingId));
  };

  const updateQuantity = (listingId, tons) => {
    if (tons <= 0) {
      removeFromCart(listingId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.listing.id === listingId
          ? { ...item, tons: Math.min(tons, item.listing.available) }
          : item
      )
    );
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, item) => sum + item.tons, 0);
  const totalPrice = items.reduce(
    (sum, item) => sum + item.tons * item.listing.pricePerTon,
    0
  );

  return (
    <CartContext.Provider
      value={{ items, addToCart, removeFromCart, updateQuantity, clearCart, totalItems, totalPrice }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
