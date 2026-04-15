import { useState } from 'react';
import { useOrders } from '../hooks/OrdersContext';
import type { Order } from '../types';

const statusColors: Record<Order['status'], string> = {
  pending: 'bg-yellow-500',
  preparing: 'bg-blue-500',
  ready: 'bg-green-500',
  delivered: 'bg-gray-500',
  cancelled: 'bg-red-500'
};

const statusLabels: Record<Order['status'], string> = {
  pending: 'Pendiente',
  preparing: 'Preparando',
  ready: 'Listo',
  delivered: 'Entregado',
  cancelled: 'Cancelado'
};

export function KitchenView({ onEditOrder }: { onEditOrder?: (order: Order) => void }) {
  const { orders, updateOrderStatus, loading } = useOrders();
  const [filter, setFilter] = useState<'all' | 'pending' | 'preparing' | 'ready'>('all');
  const [showAll, setShowAll] = useState(false);

  const pendingOrders = orders.filter(o => {
    if (filter === 'all') return o.status === 'pending' || o.status === 'preparing';
    return o.status === filter;
  });

  const handleStart = async (orderId: string) => {
    await updateOrderStatus(orderId, 'preparing');
  };

  const handleReady = async (orderId: string) => {
    await updateOrderStatus(orderId, 'ready');
  };

  const handleDeliver = async (orderId: string) => {
    await updateOrderStatus(orderId, 'delivered');
  };

  if (loading) return <div className="p-8 text-center">Cargando pedidos...</div>;

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">Cocina - Pedidos</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowAll(!showAll)} className={`px-3 py-1 rounded ${showAll ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
            {showAll ? 'Solo activos' : 'Ver todos'}
          </button>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
          Todos ({orders.filter(o => o.status === 'pending' || o.status === 'preparing').length})
        </button>
        <button onClick={() => setFilter('pending')} className={`px-4 py-2 rounded ${filter === 'pending' ? 'bg-yellow-500 text-white' : 'bg-gray-200'}`}>
          Pendientes ({orders.filter(o => o.status === 'pending').length})
        </button>
        <button onClick={() => setFilter('preparing')} className={`px-4 py-2 rounded ${filter === 'preparing' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}>
          Preparando ({orders.filter(o => o.status === 'preparing').length})
        </button>
        <button onClick={() => setFilter('ready')} className={`px-4 py-2 rounded ${filter === 'ready' ? 'bg-green-500 text-white' : 'bg-gray-200'}`}>
          Listos ({orders.filter(o => o.status === 'ready').length})
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {pendingOrders.map(order => (
          <div key={order.id} className={`bg-white rounded-lg shadow p-4 border-l-4 ${order.status === 'pending' ? 'border-yellow-500' : order.status === 'preparing' ? 'border-blue-500' : 'border-green-500'}`}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <span className="font-bold text-lg">#{order.id.slice(0, 8)}</span>
                <span className={`ml-2 px-2 py-1 rounded text-white text-xs ${statusColors[order.status]}`}>
                  {statusLabels[order.status]}
                </span>
              </div>
              <span className="text-gray-500 text-sm">
                {new Date(order.created_at).toLocaleTimeString()}
              </span>
            </div>

            <div className="mb-2">
              <span className="text-sm font-medium bg-gray-100 px-2 py-1 rounded">
                {order.order_type === 'dine_in' ? `🍽️ ${order.table?.table_number || 'Mesa'}` : order.order_type === 'takeaway' ? '📦 Para llevar' : '🛵 Delivery'}
              </span>
            </div>

            <div className="space-y-2 mb-4 bg-gray-50 p-2 rounded">
              {order.items?.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center">
                  <span className="font-medium">
                    <span className="bg-orange-500 text-white rounded-full w-6 h-6 inline-flex items-center justify-center text-xs mr-2">
                      {item.quantity}
                    </span>
                    {item.product?.name || 'Producto'}
                  </span>
                  {item.notes && <span className="text-xs text-orange-600 bg-orange-100 px-2 py-0.5 rounded">📝 {item.notes}</span>}
                </div>
              ))}
            </div>

            {order.notes && (
              <p className="text-sm text-gray-600 mb-2 bg-yellow-50 p-2 rounded border border-yellow-200">
                ⚠️ Nota: {order.notes}
              </p>
            )}

            <div className="flex gap-2 mb-2">
              <button onClick={() => onEditOrder?.(order)} className="flex-1 px-2 py-1 bg-gray-200 rounded text-sm">
                📝 Editar
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {order.status === 'pending' && (
                <button onClick={() => handleStart(order.id)} className="col-span-2 px-3 py-3 bg-blue-600 text-white rounded font-bold text-lg">
                  ▶️ INICIAR PEDIDO
                </button>
              )}
              {order.status === 'preparing' && (
                <button onClick={() => handleReady(order.id)} className="col-span-2 px-3 py-3 bg-green-600 text-white rounded font-bold text-lg">
                  ✅ LISTO PARA ENTREGAR
                </button>
              )}
              {order.status === 'ready' && (
                <button onClick={() => handleDeliver(order.id)} className="col-span-2 px-3 py-3 bg-gray-600 text-white rounded font-bold text-lg">
                  📤 ENTREGADO
                </button>
              )}
            </div>
          </div>
        ))}
        {pendingOrders.length === 0 && (
          <div className="col-span-full text-center text-gray-500 py-8 text-xl">
            ✅ No hay pedidos pendientes
          </div>
        )}
      </div>
    </div>
  );
}