import { useState } from "react";
import { CategoryList } from "../components/CategoryList";
import { ProductGrid } from "../components/ProductGrid";
import { Cart } from "../components/Cart";
import { KitchenView } from "../components/KitchenView";
import { AdminPanel } from "../components/AdminPanel";
import { OrdersProvider, useOrders } from "../hooks/OrdersContext";
import { useTables } from "../hooks/useTables";
import { useCategories, useProducts } from "../hooks/useProducts";
import { supabase } from "../lib/supabase";
import { formatPrice } from "../lib/currency";
import type { Order, Product } from "../types";

type Tab = "orders" | "kitchen" | "products" | "admin" | "tables";

function AppContent() {
  return <AppContentInner />;
}

function AppContentInner() {
  const [activeTab, setActiveTab] = useState<Tab>("products");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addProductCallback, setAddProductCallback] = useState<
    ((p: Product) => void) | null
  >(null);

  const openPicker = (callback: (p: Product) => void) => {
    setAddProductCallback(() => callback);
    setPickerOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-blue-600 text-white p-4 flex justify-between items-center">
        <h1 className="text-xl font-bold">Local Comida - POS</h1>
        <button
          onClick={() => setActiveTab("admin")}
          className="text-sm bg-gray-700 px-3 py-1 rounded hover:bg-gray-800"
        >
          ⚙️ Admin
        </button>
      </header>

      <nav className="bg-white shadow flex">
        <button
          onClick={() => setActiveTab("products")}
          className={`flex-1 p-4 font-medium ${activeTab === "products" ? "border-b-2 border-blue-600 text-blue-600" : ""}`}
        >
          Pedidos
        </button>
        <button
          onClick={() => setActiveTab("orders")}
          className={`flex-1 p-4 font-medium ${activeTab === "orders" ? "border-b-2 border-blue-600 text-blue-600" : ""}`}
        >
          Historial
        </button>
        <button
          onClick={() => setActiveTab("kitchen")}
          className={`flex-1 p-4 font-medium ${activeTab === "kitchen" ? "border-b-2 border-blue-600 text-blue-600" : ""}`}
        >
          Cocina
        </button>
        <button
          onClick={() => setActiveTab("tables")}
          className={`flex-1 p-4 font-medium ${activeTab === "tables" ? "border-b-2 border-blue-600 text-blue-600" : ""}`}
        >
          Mesas
        </button>
      </nav>

      <main className="flex flex-col md:flex-row">
        {activeTab === "products" && (
          <>
            <div className="flex-1">
              <CategoryList
                selected={selectedCategory}
                onSelect={setSelectedCategory}
              />
              <ProductGrid categoryId={selectedCategory} />
            </div>
            <div className="w-full md:w-96 p-4">
              <Cart />
            </div>
          </>
        )}

        {activeTab === "orders" && (
          <OrderHistory onEditOrder={setSelectedOrder} />
        )}
        {activeTab === "kitchen" && (
          <KitchenView onEditOrder={setSelectedOrder} />
        )}
        {activeTab === "tables" && <TablesView />}
        {activeTab === "admin" && <AdminPanel />}
      </main>

      {selectedOrder && (
        <OrderModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onOpenPicker={openPicker}
        />
      )}

      {pickerOpen && (
        <ProductPicker
          onSelect={(product) => {
            addProductCallback?.(product);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
    </div>
  );
}

function TablesView() {
  const { tables, updateTableStatus } = useTables();

  const occupiedTables = tables.filter((t) => t.status === "occupied");
  const availableTables = tables.filter((t) => t.status === "available");

  return (
    <div className="p-4 w-full">
      <h2 className="text-xl font-bold mb-4">Gestión de Mesas</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold mb-3 text-red-600">
            Mesas Ocupadas ({occupiedTables.length})
          </h3>
          <div className="space-y-2">
            {occupiedTables.map((table) => (
              <div
                key={table.id}
                className="bg-red-50 border-2 border-red-200 p-4 rounded-lg shadow-sm flex justify-between items-center"
              >
                <div>
                  <div className="font-bold text-lg">
                    Mesa {table.table_number}
                  </div>
                  <div className="text-sm text-gray-600">
                    Capacidad: {table.capacity} personas
                  </div>
                </div>
                <button
                  onClick={() => updateTableStatus(table.id, "available")}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg shadow hover:bg-green-700 active:scale-95 transition-all font-medium"
                >
                  Liberar Mesa
                </button>
              </div>
            ))}
            {occupiedTables.length === 0 && (
              <p className="text-gray-500 italic">No hay mesas ocupadas</p>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-3 text-green-600">
            Mesas Disponibles ({availableTables.length})
          </h3>
          <div className="space-y-2">
            {availableTables.map((table) => (
              <div
                key={table.id}
                className="bg-green-50 border-2 border-green-200 p-4 rounded-lg shadow-sm"
              >
                <div className="font-bold text-lg">
                  Mesa {table.table_number}
                </div>
                <div className="text-sm text-gray-600">
                  Capacidad: {table.capacity} personas
                </div>
              </div>
            ))}
            {availableTables.length === 0 && (
              <p className="text-gray-500 italic">No hay mesas disponibles</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductPicker({
  onSelect,
  onClose,
}: {
  onSelect: (product: Product) => void;
  onClose: () => void;
}) {
  const { categories } = useCategories();
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const { products } = useProducts(selectedCat || undefined);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl p-6 max-w-lg w-full max-h-[80vh] overflow-y-auto shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">Seleccionar Producto</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 hover:bg-red-500 hover:text-white transition-all duration-200 shadow-md active:scale-95 text-xl font-bold"
          >
            &times;
          </button>
        </div>

        {/* Seleccion de categorias, Todos/Bebidas/Comida/Postres */}
        <div className="flex gap-2 mb-4 flex-wrap">
          <button
            onClick={() => setSelectedCat(null)}
            className={`px-4 py-2 rounded-full shadow-md active:scale-95 transition-all ${!selectedCat ? "bg-blue-600 text-white" : "bg-gray-200 hover:bg-gray-300"}`}
          >
            Todos
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`px-4 py-2 rounded-full shadow-md active:scale-95 transition-all ${selectedCat === cat.id ? "bg-blue-600 text-white" : "bg-gray-200 hover:bg-gray-300"}`}
            >
              {cat.name}
            </button>
          ))}
        </div>
        {/* Productos que se muestran en el grid */}
        <div className="space-y-2 max-h-[50vh] overflow-y-auto">
          {products.map((product) => (
            <button
              key={product.id}
              onClick={() => onSelect(product)}
              className="w-full p-4 text-left bg-gray-50 hover:bg-blue-50 hover:shadow-md rounded-lg border-2 border-transparent hover:border-blue-300 transition-all duration-200"
            >
              <div className="font-medium text-lg">{product.name}</div>
              <div className="text-sm text-gray-500">{product.description}</div>
              <div className="text-green-600 font-bold text-lg">
                {formatPrice(product.price)}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function OrderModal({
  order,
  onClose,
  onOpenPicker,
}: {
  order: Order;
  onClose: () => void;
  onOpenPicker?: (callback: (p: Product) => void) => void;
}) {
  const { updateOrderStatus, updateOrderItems, refetchOrders } = useOrders();
  const [showConfirm, setShowConfirm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [items, setItems] = useState(
    order.items?.map((i) => ({
      productId: i.product_id || "",
      productName: i.product?.name || "Producto",
      quantity: i.quantity,
      unitPrice: i.unit_price,
      notes: i.notes || "",
    })) || [],
  );

  const addItemFromPicker = (product: Product) => {
    setItems([
      ...items,
      {
        productId: product.id,
        productName: product.name,
        quantity: 1,
        unitPrice: product.price,
        notes: "",
      },
    ]);
  };

  const updateItem = (index: number, field: string, value: string | number) => {
    setItems(
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    const validItems = items.filter((i) => i.productName && i.productId);
    await updateOrderItems(order.id, validItems);
    setIsEditing(false);
  };

  const handleCancelOrder = async () => {
    await updateOrderStatus(order.id, "cancelled");
    refetchOrders();
    onClose();
  };

  const total = items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">Pedido #{order.id.slice(0, 8)}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 hover:bg-red-500 hover:text-white transition-all duration-200 shadow-md active:scale-95 text-xl font-bold"
          >
            &times;
          </button>
        </div>

        <div className="mb-4">
          <p>
            <strong>Tipo:</strong> {order.order_type}
          </p>
          <p>
            <strong>Estado:</strong> {order.status}
          </p>
          <p>
            <strong>Fecha:</strong>{" "}
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <div className="mb-4">
          <div className="flex justify-between items-center mb-2">
            <h4 className="font-semibold">Productos:</h4>
            {order.status !== "cancelled" &&
              order.status !== "delivered" &&
              !isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-3 py-1 text-sm bg-blue-500 text-white rounded-full shadow-md hover:bg-blue-600 active:scale-95 transition-all"
                >
                  Editar
                </button>
              )}
          </div>

          {isEditing ? (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg shadow-sm"
                >
                  <span className="flex-1 text-sm font-medium">
                    {item.productName}
                  </span>
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(idx, "quantity", parseInt(e.target.value) || 1)
                    }
                    className="w-16 p-2 border rounded text-sm text-center shadow-inner"
                    min="1"
                  />
                  <span className="w-20 text-sm font-bold text-green-600">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </span>
                  <button
                    onClick={() => removeItem(idx)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-red-100 hover:bg-red-500 hover:text-white transition-all duration-200 shadow active:scale-95 text-red-500 font-bold"
                  >
                    &times;
                  </button>
                </div>
              ))}
              <button
                onClick={() => onOpenPicker?.(addItemFromPicker)}
                className="w-full py-2 text-sm bg-green-500 text-white rounded-lg shadow-md hover:bg-green-600 active:scale-95 transition-all font-medium"
              >
                + Agregar del catalogo
              </button>
            </div>
          ) : (
            <div>
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex justify-between text-sm border-b py-1"
                >
                  <span>
                    {item.quantity}x {item.productName}
                  </span>
                  <span>{formatPrice(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-between font-bold mt-2 pt-2 border-t">
            <span>Total:</span>
            <span className="text-green-600 text-lg">
              {formatPrice(isEditing ? total : order.total)}
            </span>
          </div>
        </div>

        {order.notes && (
          <div className="mb-4 p-3 bg-yellow-50 rounded-lg border border-yellow-200 shadow-sm">
            <strong>Notas:</strong> {order.notes}
          </div>
        )}

        {isEditing ? (
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleSave}
              className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg shadow-md hover:bg-green-700 active:scale-95 transition-all font-bold"
            >
              Guardar Cambios
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-3 bg-gray-300 rounded-lg shadow-md hover:bg-gray-400 active:scale-95 transition-all"
            >
              Cancelar
            </button>
          </div>
        ) : order.status !== "cancelled" && order.status !== "delivered" ? (
          <div className="flex gap-2 mt-6">
            {!showConfirm ? (
              <button
                onClick={() => setShowConfirm(true)}
                className="flex-1 px-4 py-3 bg-red-500 text-white rounded-lg shadow-md hover:bg-red-600 active:scale-95 transition-all font-bold"
              >
                🚫 Cancelar Pedido
              </button>
            ) : (
              <div className="flex-1 flex flex-col gap-2">
                <p className="text-red-600 font-semibold text-center">
                  ¿Confirmar?
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={handleCancelOrder}
                    className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg shadow-md hover:bg-red-700 active:scale-95 transition-all font-bold"
                  >
                    Sí, cancelar
                  </button>
                  <button
                    onClick={() => setShowConfirm(false)}
                    className="flex-1 px-4 py-3 bg-gray-300 rounded-lg shadow-md hover:bg-gray-400 active:scale-95 transition-all"
                  >
                    No
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <button
          onClick={onClose}
          className="w-full mt-4 px-4 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-100 active:scale-95 transition-all font-medium shadow-sm"
        >
          Cerrar
        </button>
      </div>
    </div>
  );
}

function OrderHistory({
  onEditOrder,
}: {
  onEditOrder: (order: Order) => void;
}) {
  const { orders, refetchOrders } = useOrders();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<{
    id: string;
    show: boolean;
  } | null>(null);

  const deleteOrder = async (orderId: string) => {
    await supabase.from("orders").delete().eq("id", orderId);
    await supabase.from("order_items").delete().eq("order_id", orderId);
    refetchOrders();
    setShowDeleteConfirm(null);
  };

  const exportPDF = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = orders.filter(
      (o) => new Date(o.created_at) >= today && o.status !== "cancelled",
    );
    const totalVentas = todayOrders.reduce((sum, o) => sum + o.total, 0);

    const content = `
RESUMEN DE VENTAS DEL DIA
${new Date().toLocaleDateString("es-CL")}

Total Pedidos: ${todayOrders.length}
Total Venta: ${formatPrice(totalVentas)}

DETALLE:
${todayOrders
  .map(
    (o) => `
- #${o.id.slice(0, 8)} | ${o.order_type} | ${o.status} | ${formatPrice(o.total)}
`,
  )
  .join("")}

Generado por Local Comida POS
    `.trim();

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ventas_${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 w-full">
      <h2 className="text-xl font-bold mb-4">Historial de Pedidos</h2>

      <div className="flex gap-2 mb-4">
        <button
          onClick={exportPDF}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow hover:bg-blue-700"
        >
          📄 Exportar Ventas
        </button>
      </div>

      <div className="space-y-2">
        {orders.map((order) => (
          <div
            key={order.id}
            className="bg-white p-4 rounded shadow cursor-pointer hover:shadow-md transition"
          >
            <div className="flex justify-between items-center">
              <span className="font-medium">#{order.id.slice(0, 8)}</span>
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditOrder(order);
                  }}
                  className="text-blue-600 text-sm hover:underline"
                >
                  Editar
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm({ id: order.id, show: true });
                  }}
                  className="text-red-500 text-sm hover:underline"
                >
                  Eliminar
                </button>
                <span
                  className={`px-2 py-1 rounded text-xs text-white ${
                    order.status === "pending"
                      ? "bg-yellow-500"
                      : order.status === "preparing"
                        ? "bg-blue-500"
                        : order.status === "ready"
                          ? "bg-green-500"
                          : order.status === "delivered"
                            ? "bg-gray-500"
                            : "bg-red-500"
                  }`}
                >
                  {order.status === "pending"
                    ? "Pendiente"
                    : order.status === "preparing"
                      ? "Preparando"
                      : order.status === "ready"
                        ? "Listo"
                        : order.status === "delivered"
                          ? "Entregado"
                          : "Cancelado"}
                </span>
              </div>
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {order.order_type === "dine_in"
                ? "🍽️ Para aquí"
                : order.order_type === "takeaway"
                  ? "📦 Para llevar"
                  : "🛵 Delivery"}
            </div>
            <div className="text-gray-500 text-sm">
              {new Date(order.created_at).toLocaleString()}
            </div>
            <div className="font-bold mt-2 text-lg">
              {formatPrice(order.total)}
            </div>
          </div>
        ))}
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm">
            <h3 className="text-lg font-bold mb-4">¿Eliminar pedido?</h3>
            <p className="text-red-600 mb-4">
              Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => deleteOrder(showDeleteConfirm.id)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded"
              >
                Sí, eliminar
              </button>
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2 bg-gray-300 rounded"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function App() {
  return (
    <OrdersProvider>
      <AppContent />
    </OrdersProvider>
  );
}
