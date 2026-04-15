import { useState } from 'react';
import { useOrders } from '../hooks/OrdersContext';
import { useTables } from '../hooks/useTables';
import { formatPrice } from '../lib/currency';

const DELIVERY_FEE = 2500;

export function Cart() {
  const { cart, updateQuantity, clearCart, cartTotal, createOrder } = useOrders();
  const { tables, updateTableStatus } = useTables();
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'delivery'>('takeaway');
  const [selectedTable, setSelectedTable] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [showDeliveryWarning, setShowDeliveryWarning] = useState(false);

  const deliveryTotal = orderType === 'delivery' ? DELIVERY_FEE : 0;
  const finalTotal = cartTotal + deliveryTotal;

  const handleOrderTypeChange = (type: 'dine_in' | 'takeaway' | 'delivery') => {
    setOrderType(type);
    if (type === 'delivery') {
      setShowDeliveryWarning(true);
      setTimeout(() => setShowDeliveryWarning(false), 5000);
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setIsCreating(true);

    const tableId = orderType === 'dine_in' ? selectedTable || undefined : undefined;
    const orderNotes = orderType === 'delivery'
      ? `${notes}${notes ? ' - ' : ''}[Delivery: ${formatPrice(DELIVERY_FEE)} extra]`.trim()
      : notes;

    await createOrder(orderType, tableId, orderNotes);

    if (orderType === 'dine_in' && selectedTable) {
      await updateTableStatus(selectedTable, 'occupied');
    }

    setNotes('');
    setSelectedTable('');
    setOrderType('takeaway');
    setIsCreating(false);
  };

  const availableTables = tables.filter(t => t.status === 'available');

  if (cart.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500">
        <p className="text-4xl mb-2">🛒</p>
        <p>Carrito vacío</p>
        <p className="text-sm">Añade productos del menú</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-white rounded-lg shadow">
      <h2 className="text-lg font-bold mb-4">Pedido Actual</h2>

      {showDeliveryWarning && (
        <div className="mb-4 p-3 bg-yellow-100 border border-yellow-400 rounded text-sm">
          ⚠️ El delivery tiene un costo adicional de <strong>{formatPrice(DELIVERY_FEE)}</strong>
        </div>
      )}

      <div className="space-y-2 mb-4">
        {cart.map((item, idx) => (
          <div key={`${item.productId}-${item.notes}-${idx}`} className="flex justify-between items-center border-b pb-2">
            <div className="flex-1">
              <p className="font-medium">{item.productName}</p>
              {item.notes && <p className="text-xs text-gray-500">Nota: {item.notes}</p>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => updateQuantity(item.productId, item.quantity - 1, item.notes)} className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300">-</button>
              <span className="w-8 text-center">{item.quantity}</span>
              <button onClick={() => updateQuantity(item.productId, item.quantity + 1, item.notes)} className="w-8 h-8 bg-gray-200 rounded hover:bg-gray-300">+</button>
              <span className="w-20 text-right font-medium text-green-600">{formatPrice(item.unitPrice * item.quantity)}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Tipo de pedido</label>
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => setOrderType('dine_in')} className={`p-2 rounded border ${orderType === 'dine_in' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white'}`}>
            🍽️ Aquí
          </button>
          <button onClick={() => setOrderType('takeaway')} className={`p-2 rounded border ${orderType === 'takeaway' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white'}`}>
            📦 Llevar
          </button>
          <button onClick={() => handleOrderTypeChange('delivery')} className={`p-2 rounded border ${orderType === 'delivery' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white'}`}>
            🛵 Delivery
          </button>
        </div>
      </div>

      {orderType === 'dine_in' && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Seleccionar Mesa</label>
          <select value={selectedTable} onChange={e => setSelectedTable(e.target.value)} className="w-full p-2 border rounded">
            <option value="">Selecciona una mesa...</option>
            {availableTables.map(table => (
              <option key={table.id} value={table.id}>
                {table.table_number} (Capacidad: {table.capacity})
              </option>
            ))}
            {availableTables.length === 0 && <option value="">No hay mesas disponibles</option>}
          </select>
        </div>
      )}

      {orderType === 'delivery' && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Dirección de entrega</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} className="w-full p-2 border rounded" rows={2} placeholder="Dirección completa..." />
        </div>
      )}

      {orderType !== 'delivery' && (
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Notas del pedido</label>
          <textarea  value={notes} onChange={e => setNotes(e.target.value)} className="w-full p-2 border rounded resize-none" rows={2}  placeholder="Notas especiales..."/>
        </div>
      )}

      <div className="flex justify-between items-center mb-4 p-2 bg-gray-100 rounded">
        <span className="text-lg font-bold">Total:</span>
        <div className="text-right">
          {deliveryTotal > 0 && (
            <div className="text-xs text-gray-500">+ {formatPrice(deliveryTotal)} delivery</div>
          )}
          <span className="text-2xl font-bold text-green-600">{formatPrice(finalTotal)}</span>
        </div>
      </div>

      <div className="flex gap-2">
        <button onClick={clearCart} className="px-4 py-3 bg-red-500 text-white rounded hover:bg-red-600">
          🗑️ Limpiar
        </button>
        <button onClick={handleCheckout} disabled={isCreating} className="flex-1 px-4 py-3 bg-green-600 text-white rounded font-bold hover:bg-green-700 disabled:opacity-50">
          {isCreating ? 'Creando...' : '✅ CREAR PEDIDO'}
        </button>
      </div>
    </div>
  );
}
