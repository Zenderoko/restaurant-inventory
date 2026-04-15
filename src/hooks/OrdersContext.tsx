import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { Order } from '../types';

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

interface OrdersContextType {
  orders: Order[];
  cart: CartItem[];
  loading: boolean;
  addToCart: (productId: string, productName: string, price: number, quantity?: number, notes?: string) => void;
  removeFromCart: (productId: string, notes?: string) => void;
  updateQuantity: (productId: string, quantity: number, notes?: string) => void;
  clearCart: () => void;
  createOrder: (orderType: 'dine_in' | 'takeaway' | 'delivery', tableId?: string, notes?: string) => Promise<Order | null>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  updateOrderItems: (orderId: string, items: CartItem[], notes?: string) => Promise<void>;
  cartTotal: number;
  refetchOrders: () => void;
}

const OrdersContext = createContext<OrdersContextType | null>(null);

export function OrdersProvider({ children }: { children: ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    const { data } = await supabase
      .from('orders')
      .select('*, table:tables(*), customer:customers(*), items:order_items(*, product:products(*))')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setOrders(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const addToCart = useCallback((productId: string, productName: string, price: number, quantity = 1, notes = '') => {
    setCart(prev => {
      const existing = prev.find(item => item.productId === productId && item.notes === notes);
      if (existing) {
        return prev.map(item => 
          item.productId === productId && item.notes === notes
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { productId, productName, quantity, unitPrice: price, notes }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string, notes = '') => {
    setCart(prev => prev.filter(item => !(item.productId === productId && item.notes === notes)));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number, notes = '') => {
    if (quantity <= 0) {
      removeFromCart(productId, notes);
      return;
    }
    setCart(prev => prev.map(item => 
      item.productId === productId && item.notes === notes
        ? { ...item, quantity }
        : item
    ));
  }, [removeFromCart]);

  const clearCart = useCallback(() => setCart([]), []);

  const createOrder = useCallback(async (orderType: 'dine_in' | 'takeaway' | 'delivery', tableId?: string, notes?: string) => {
    if (cart.length === 0) return null;
    const total = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    
    const { data: order, error } = await supabase
      .from('orders')
      .insert({ table_id: tableId, order_type: orderType, total, notes, status: 'pending' })
      .select()
      .single();

    if (error || !order) return null;

    const items = cart.map(item => ({
      order_id: order.id,
      product_id: item.productId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      subtotal: item.unitPrice * item.quantity,
      notes: item.notes
    }));

    await supabase.from('order_items').insert(items);
    setCart([]);
    fetchOrders();
    return order;
  }, [cart, fetchOrders]);

  const updateOrderStatus = useCallback(async (orderId: string, status: Order['status']) => {
    await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
    fetchOrders();
  }, [fetchOrders]);

  const updateOrderItems = useCallback(async (orderId: string, items: CartItem[], notes?: string) => {
    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    await supabase.from('orders').update({ total, notes, updated_at: new Date().toISOString() }).eq('id', orderId);
    await supabase.from('order_items').delete().eq('order_id', orderId);
    const newItems = items.map(item => ({
      order_id: orderId,
      product_id: item.productId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      subtotal: item.unitPrice * item.quantity,
      notes: item.notes
    }));
    await supabase.from('order_items').insert(newItems);
    fetchOrders();
  }, [fetchOrders]);

  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <OrdersContext.Provider value={{
      orders, cart, loading, addToCart, removeFromCart, updateQuantity, clearCart, createOrder, updateOrderStatus, updateOrderItems, cartTotal, refetchOrders: fetchOrders
    }}>
      {children}
    </OrdersContext.Provider>
  );
}

export function useOrders() {
  const context = useContext(OrdersContext);
  if (!context) throw new Error('useOrders must be used within OrdersProvider');
  return context;
}