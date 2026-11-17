import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '../types';

interface FreightState {
  tipo: 'CIF' | 'RETIRA';
  transportadora: string;
  valor: number;
  prazo_dias: number;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (code: string, quantity: number) => void;
  removeFromCart: (code: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  freight: FreightState;
  setFreight: React.Dispatch<React.SetStateAction<FreightState>>;
  total: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('tudoparts_cart_items') || '[]');
    } catch {
      return [];
    }
  });

  const [freight, setFreight] = useState<FreightState>({
    tipo: 'CIF',
    transportadora: 'Braspress Rodoviário',
    valor: 58.90,
    prazo_dias: 3,
  });

  useEffect(() => {
    localStorage.setItem('tudoparts_cart_items', JSON.stringify(items));
  }, [items]);

  const addToCart = (product: Product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.codigo === product.codigo);
      if (existing) {
        const novaQtd = existing.qtd + quantity;
        const limite = product.estoque > 0 ? product.estoque : novaQtd;
        return prev.map((i) =>
          i.codigo === product.codigo ? { ...i, qtd: Math.min(novaQtd, limite) } : i
        );
      }
      const img = product.imagem_url || (product.fotos && product.fotos[0]) || '';
      return [
        ...prev,
        {
          codigo: product.codigo,
          nome: product.nome,
          preco: product.preco,
          estoque: product.estoque,
          imagem: img,
          qtd: Math.min(quantity, product.estoque > 0 ? product.estoque : quantity),
        },
      ];
    });
  };

  const updateQuantity = (code: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(code);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.codigo === code ? { ...i, qtd: quantity } : i))
    );
  };

  const removeFromCart = (code: string) => {
    setItems((prev) => prev.filter((i) => i.codigo !== code));
  };

  const clearCart = () => {
    setItems([]);
  };

  const totalItems = items.reduce((acc, i) => acc + i.qtd, 0);
  const subtotal = items.reduce((acc, i) => acc + i.qtd * i.preco, 0);
  const total = subtotal + (freight.tipo === 'CIF' ? freight.valor : 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        totalItems,
        subtotal,
        freight,
        setFreight,
        total,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    return {
      items: [],
      addToCart: () => {},
      updateQuantity: () => {},
      removeFromCart: () => {},
      clearCart: () => {},
      totalItems: 0,
      subtotal: 0,
      freight: { tipo: 'CARVALIMA' as const, valor: 0 },
      setFreight: () => {},
      total: 0,
    };
  }
  return ctx;
};

