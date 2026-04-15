import { useCategories } from '../hooks/useProducts';

export function CategoryList({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null) => void }) {
  const { categories, loading } = useCategories();

  if (loading) return <div className="p-4 text-center">Cargando...</div>;

  return (
    <div className="flex gap-2 p-4 overflow-x-auto">
      <button
        onClick={() => onSelect(null)}
        className={`px-4 py-2 rounded-lg whitespace-nowrap ${!selected ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
      >
        Todo
      </button>
      {categories.map(cat => (
        <button
          key={cat.id}
          onClick={() => onSelect(cat.id)}
          className={`px-4 py-2 rounded-lg whitespace-nowrap ${selected === cat.id ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}