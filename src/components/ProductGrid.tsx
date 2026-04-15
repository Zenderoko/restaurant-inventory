import { useProducts } from '../hooks/useProducts';
import { useOrders } from '../hooks/OrdersContext';
import { formatPrice } from '../lib/currency';
import type { Product } from '../types';

export function ProductGrid({ categoryId }: { categoryId: string | null }) {
  const { products, loading } = useProducts(categoryId || undefined);
  const { addToCart } = useOrders();

  if (loading) return <div className="p-4 text-center">Cargando productos...</div>;

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
      {products.map((product: Product) => (
        <button
          key={product.id}
          onClick={() => addToCart(product.id, product.name, product.price)}
          className="p-4 bg-white rounded-lg shadow hover:shadow-lg transition text-left hover:cursor-grab"
        >
          {product.image_url && (
            <img src={product.image_url} alt={product.name} className="w-full h-32 object-cover rounded mb-2" />
          )}
          <h3 className="font-semibold">{product.name}</h3>
          <p className="text-gray-600 text-sm line-clamp-2">{product.description}</p>
          <p className="text-green-600 font-bold mt-2">{formatPrice(product.price)}</p>
        </button>
      ))}
    </div>
  );
}
