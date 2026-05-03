import { useState } from 'react';
import { useCategories, useProducts } from '../hooks/useProducts';
import { supabase } from '../lib/supabase';
import { formatPrice } from '../lib/currency';
import type { Product, Category } from '../types';

export function AdminPanel() {
  const { categories } = useCategories();
  const { products, refetch } = useProducts();
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: '', show: false });

  const showToast = (message: string) => {
    setToast({ message, show: true });
    setTimeout(() => setToast({ message: '', show: false }), 3000);
  };

  const isPluralMatch = (name1: string, name2: string): boolean => {
    const n1 = name1.toLowerCase().trim();
    const n2 = name2.toLowerCase().trim();
    if (n1 === n2) return true;
    return n1 === n2 + 's' || n2 === n1 + 's' ||
           n1 === n2 + 'es' || n2 === n1 + 'es' ||
           n1 + 's' === n2 || n2 + 's' === n1 ||
           n1 + 'es' === n2 || n2 + 'es' === n1;
  };

  const deleteProduct = async (id: string) => {
    if (confirm('Eliminar producto?')) {
      await supabase.from('products').delete().eq('id', id);
      refetch();
    }
  };

  const deleteCategory = async (id: string) => {
    if (confirm('Eliminar categoria?')) {
      await supabase.from('categories').delete().eq('id', id);
      refetch();
    }
  };

  return (
    <div className="p-4 w-full">
      {toast.show && (
        <div className="fixed top-4 right-4 bg-yellow-500 text-white px-4 py-3 rounded-lg shadow-lg z-50 animate-fade-in">
          {toast.message}
        </div>
      )}

      <h1 className="text-2xl font-bold mb-4">Administración</h1>
      
      <div className="flex gap-2 mb-4">
        <button onClick={() => setActiveTab('products')} className={`px-4 py-2 rounded ${activeTab === 'products' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
          Productos
        </button>
        <button onClick={() => setActiveTab('categories')} className={`px-4 py-2 rounded ${activeTab === 'categories' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}>
          Categorias
        </button>
      </div>

      {activeTab === 'products' && (
        <div>
          <button onClick={() => setShowNewProduct(true)} className="mb-4 px-4 py-2 bg-green-600 text-white rounded">
            + Nuevo Producto
          </button>
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded shadow">
              <thead>
                <tr className="bg-gray-100">
                  <th className="p-2 text-left">Nombre</th>
                  <th className="p-2 text-left">Categoria</th>
                  <th className="p-2 text-left">Precio</th>
                  <th className="p-2 text-left">Tiempo(min)</th>
                  <th className="p-2 text-left">Disponible</th>
                  <th className="p-2 text-left">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map(product => (
                  <tr key={product.id} className="border-t">
                    <td className="p-2">{product.name}</td>
                    <td className="p-2">{product.category?.name || '-'}</td>
                    <td className="p-2 text-green-600 font-bold">{formatPrice(product.price)}</td>
                    <td className="p-2">{product.preparation_time_minutes}</td>
                    <td className="p-2">
                      <span className={`px-2 py-1 rounded text-white text-xs ${product.is_available ? 'bg-green-500' : 'bg-red-500'}`}>
                        {product.is_available ? 'Si' : 'No'}
                      </span>
                    </td>
                    <td className="p-2">
                      <button onClick={() => setEditingProduct(product)} className="text-blue-600 underline mr-2">Editar</button>
                      <button onClick={() => deleteProduct(product.id)} className="text-red-600 underline">Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div>
          <button onClick={() => setShowNewCategory(true)} className="mb-4 px-4 py-2 bg-green-600 text-white rounded">
            + Nueva Categoria
          </button>
          <div className="space-y-2">
             {categories.map(cat => (
               <div key={cat.id} className="flex justify-between items-center bg-white p-4 rounded shadow">
                 <div>
                   <div className="font-bold">{cat.name}</div>
                   <div className="text-sm text-gray-500">{cat.description}</div>
                 </div>
                 <div className="flex gap-2">
                   <span className={`px-2 py-1 rounded text-white text-xs ${cat.is_active ? 'bg-green-500' : 'bg-red-500'}`}>
                     {cat.is_active ? 'Activa' : 'Inactiva'}
                   </span>
                   <button onClick={() => setEditingCategory(cat)} className="text-blue-600 underline">Editar</button>
                   <button onClick={() => deleteCategory(cat.id)} className="text-red-600 underline">Eliminar</button>
                 </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {(editingProduct || showNewProduct) && (
        <ProductForm 
          product={editingProduct} 
          categories={categories}
          products={products}
          showToast={showToast}
          isPluralMatch={isPluralMatch}
          onSave={() => { setEditingProduct(null); setShowNewProduct(false); refetch(); }}
          onClose={() => { setEditingProduct(null); setShowNewProduct(false); }}
        />
      )}

      {(editingCategory || showNewCategory) && (
        <CategoryForm 
          category={editingCategory} 
          categories={categories}
          showToast={showToast}
          isPluralMatch={isPluralMatch}
          onSave={() => { setEditingCategory(null); setShowNewCategory(false); }}
          onClose={() => { setEditingCategory(null); setShowNewCategory(false); }}
        />
      )}
    </div>
  );
}

function ProductForm({ product, categories, products, onSave, onClose, showToast, isPluralMatch }: { product: Product | null; categories: Category[]; products: Product[]; onSave: () => void; onClose: () => void; showToast: (msg: string) => void; isPluralMatch: (a: string, b: string) => boolean }) {
  const [name, setName] = useState(product?.name || '');
  const [description, setDescription] = useState(product?.description || '');
  const [price, setPrice] = useState(product?.price || 0);
  const [categoryId, setCategoryId] = useState(product?.category_id || '');
  const [prepTime, setPrepTime] = useState(product?.preparation_time_minutes || 15);
  const [isAvailable, setIsAvailable] = useState(product?.is_available ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);

    if (!product) {
      const existing = products.find(p => isPluralMatch(p.name, name));
      if (existing) {
        showToast(`El producto "${name}" ya se encuentra disponible`);
        setSaving(false);
        onClose();
        return;
      }
    }

    const data = {
      name,
      description: description || null,
      price,
      category_id: categoryId || null,
      preparation_time_minutes: prepTime,
      is_available: isAvailable
    };
    
    if (product) {
      await supabase.from('products').update(data).eq('id', product.id);
    } else {
      await supabase.from('products').insert(data);
      showToast(`Producto "${name}" creado exitosamente`);
    }
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-xl font-bold mb-4">{product ? 'Editar' : 'Nuevo'} Producto</h3>
        
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium">Nombre</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full p-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium">Descripcion</label>
            <input value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium">Precio</label>
            <input type="number" step="0.01" value={price} onChange={e => setPrice(parseFloat(e.target.value))} className="w-full p-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium">Categoria</label>
            <select value={categoryId} onChange={e => setCategoryId(e.target.value)} className="w-full p-2 border rounded">
              <option value="">Seleccionar...</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium">Tiempo preparacion (min)</label>
            <input type="number" value={prepTime} onChange={e => setPrepTime(parseInt(e.target.value))} className="w-full p-2 border rounded" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isAvailable} onChange={e => setIsAvailable(e.target.checked)} />
            <label>Disponible</label>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2 bg-green-600 text-white rounded">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button onClick={onClose} className="px-4 py-2 border rounded">Cancelar</button>
        </div>
      </div>
    </div>
  );
}

function CategoryForm({ category, categories, onSave, onClose, showToast, isPluralMatch }: { category: Category | null; categories: Category[]; onSave: () => void; onClose: () => void; showToast: (msg: string) => void; isPluralMatch: (a: string, b: string) => boolean }) {
  const [name, setName] = useState(category?.name || '');
  const [description, setDescription] = useState(category?.description || '');
  const [displayOrder, setDisplayOrder] = useState(category?.display_order || 0);
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);

    if (!category) {
      const existing = categories.find(c => isPluralMatch(c.name, name));
      if (existing) {
        showToast(`La categoría "${name}" ya se encuentra disponible`);
        setSaving(false);
        onClose();
        return;
      }
    }

    const data = {
      name,
      description: description || null,
      display_order: displayOrder,
      is_active: isActive
    };
    
    if (category) {
      await supabase.from('categories').update(data).eq('id', category.id);
    } else {
      await supabase.from('categories').insert(data);
      showToast(`Categoría "${name}" creada exitosamente`);
    }
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full">
        <h3 className="text-xl font-bold mb-4">{category ? 'Editar' : 'Nueva'} Categoria</h3>
        
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium">Nombre</label>
            <input value={name} onChange={e => setName(e.target.value)} className="w-full p-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium">Descripcion</label>
            <input value={description} onChange={e => setDescription(e.target.value)} className="w-full p-2 border rounded" />
          </div>
          <div>
            <label className="block text-sm font-medium">Orden</label>
            <input type="number" value={displayOrder} onChange={e => setDisplayOrder(parseInt(e.target.value))} className="w-full p-2 border rounded" />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
            <label>Activa</label>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button onClick={handleSave} disabled={saving} className="flex-1 px-4 py-2 bg-green-600 text-white rounded">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
          <button onClick={onClose} className="px-4 py-2 border rounded">Cancelar</button>
        </div>
      </div>
    </div>
  );
}