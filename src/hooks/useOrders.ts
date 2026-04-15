import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Order } from '../types';

export interface CartItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('*, table:tables(*), customer:customers(*), items:order_items(*, product:products(*))')
      .order('created_at', { ascending: false })
      .limit(50);
    
    if (!error && data) setOrders(data);
    setLoading(false);
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const addToCart = (productId: string, productName: string, price: number, quantity = 1, notes = '') => {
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
  };

  const removeFromCart = (productId: string, notes = '') => {
    setCart(prev => prev.filter(item => !(item.productId === productId && item.notes === notes)));
  };

  const updateQuantity = (productId: string, quantity: number, notes = '') => {
    if (quantity <= 0) {
      removeFromCart(productId, notes);
      return;
    }
    setCart(prev => prev.map(item => 
      item.productId === productId && item.notes === notes
        ? { ...item, quantity }
        : item
    ));
  };

  const clearCart = () => setCart([]);

  const createOrder = async (orderType: 'dine_in' | 'takeaway' | 'delivery', tableId?: string, notes?: string) => {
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
    clearCart();
    fetchOrders();
    return order;
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']) => {
    await supabase.from('orders').update({ status, updated_at: new Date().toISOString() }).eq('id', orderId);
    fetchOrders();
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return { orders, activeOrder, setActiveOrder, cart, addToCart, removeFromCart, updateQuantity, clearCart, createOrder, updateOrderStatus, cartTotal, loading, refetch: fetchOrders };
}