# Restaurant POS System

Sistema de gestión de pedidos para restaurante con React, TypeScript, Vite y Supabase.

## Estado Actual del Proyecto

El proyecto es una aplicacion completa de POS (Point of Sale) para restaurantes con las siguientes funcionalidades:

### Funcionalidades Implementadas

#### 1. Gestion de Pedidos (Caja)

- Seleccion de productos por categoria
- Agregar productos al carrito
- Tres tipos de pedido:dine_in (para aqui), takeaway (para llevar), delivery (delivery)
- Seleccion de mesa para pedidos dine_in
- Notas especiales por producto
- Costo adicional para delivery ($2.500 CLP)
- Total automatico del pedido

#### 2. Vista de Cocina

- Lista de pedidos pendientes y en preparacion
- Filtrar por estado (pendiente/preparando/listo)
- Botones para cambiar estado: Iniciar -> Preparando -> Listo -> Entregado
- Ver productos de cada pedido
- Ver notas del pedido
- Modal para editar/cancelar pedido

#### 3. Historial de Pedidos

- Lista de todos los pedidos
- Editar pedido (cambiar cantidades, agregar productos del catalogo)
- Eliminar pedido
- Exportar ventas del dia (archivo .txt)
- Ver estado, tipo, fecha y total de cada pedido

#### 4. Panel de Administracion (Admin)

- Gestion de productos: crear, editar, eliminar, disponibilidad
- Gestion de categorias: crear, editar, activar/desactivar
- Tabla con todos los productos y sus precios

#### 5. Caracteristicas Tecnicas

- Moneda: CLP (Peso Chileno)
- Precios en formato CLP ($2.500, $12.500, etc.)
- UI con botones animados (shadow, hover, active scale)
- Context API para manejo global del estado
- Integracion con Supabase (base de datos local)

### Estructura del Proyecto

```
├── src/
│   ├── components/
│   │   ├── AdminPanel.tsx    # Panel de administracion
│   │   ├── Cart.tsx          # Carrito de compras
│   │   ├── CategoryList.tsx # Lista de categorias
│   │   ├── KitchenView.tsx # Vista de cocina
│   │   └── ProductGrid.tsx  # Grid de productos
│   ├── hooks/
│   │   ├── OrdersContext.tsx # Context para pedidos
│   │   ├── useProducts.ts    # Hook productos/categorias
│   │   └── useTables.ts      # Hook mesas
│   ├── lib/
│   │   ├── currency.ts      # Formato de precios CLP
│   │   └── supabase.ts       # Cliente Supabase
│   ├── pages/
│   │   └── Main.tsx          # App principal
│   └── types/
│       └── index.ts         # Tipos TypeScript
├── supabase/
│   ├── config.toml          # Configuracion Supabase
│   ├── docker-compose.yml  # Servicios Docker
│   └── schema.sql           # Schema de base de datos
├── .env                    # Variables entorno
├── package.json
├── vite.config.ts
└── tailwind.config.js
```

### Base de Datos (Supabase)

Tablas:

- **categories**: categorias de productos
- **products**: catalogo de productos
- **tables**: mesas del restaurante
- **orders**: pedidos realizados
- **order_items**: items de cada pedido
- **customers**: clientes (para delivery)

### Como Iniciar el Proyecto

#### Prerrequisitos

- Node.js 18+
- Docker Desktop
- Supabase CLI

#### Pasos

1. **Iniciar Docker Desktop**

2. **Iniciar Supabase Local**

```bash
supabase start
```

3. **Aplicar Schema** (si es la primera vez)

```bash
docker exec -i supabase_db_Restaurant-System psql -U postgres -d postgres < supabase/schema.sql
```

4. **Insertar datos de prueba**

```sql
-- Categorias
INSERT INTO categories (name, description, display_order) VALUES
('Bebidas', 'Bebidas frias y calientes', 1),
('Comida', 'Platos principales', 2),
('Postres', 'Dulces y desserts', 3);

-- Productos
INSERT INTO products (category_id, name, description, price, preparation_time_minutes)
SELECT c.id, p.name, p.description, p.price, p.prep_time
FROM categories c
CROSS JOIN (VALUES
  ('Coca Cola', 'Refresco de cola', 2500, 2),
  ('Jugo Natural', 'Jugo de naranja natural', 3500, 3),
  ('Hamburguesa Classic', 'Hamburguesa con queso', 12500, 15),
  ('Hot Dog', 'Pan con salchicha', 8500, 10),
  ('Flan', 'Flan de caramelo', 5500, 5)
) p(name, description, price, prep_time)
WHERE c.name = CASE p.name
  WHEN 'Coca Cola' THEN 'Bebidas'
  WHEN 'Jugo Natural' THEN 'Bebidas'
  WHEN 'Hamburguesa Classic' THEN 'Comida'
  WHEN 'Hot Dog' THEN 'Comida'
  WHEN 'Flan' THEN 'Postres'
END;

-- Mesas
INSERT INTO tables (table_number, capacity) VALUES
('Mesa 1', 4), ('Mesa 2', 4), ('Mesa 3', 6), ('Mesa 4', 2), ('Barra 1', 2);
```

5. **Iniciar servidor de desarrollo**

```bash
npm run dev
```

La aplicacion estara disponible en `http://localhost:5173` (o puerto siguiente libre)

### Comandos Disponibles

| Comando           | Descripcion                    |
| ----------------- | ------------------------------ |
| `npm run dev`     | Iniciar servidor de desarrollo |
| `npm run build`   | Compilar para produccion       |
| `npm run lint`    | Verificar codigo               |
| `npm run preview` | Previsualizar build            |
| `supabase start`  | Iniciar Supabase local         |
| `supabase stop`   | Detener Supabase local         |
| `supabase studio` | Abrir SQL Editor               |

### Flujo de Uso

1. **Caja**: Seleccionar productos -> Elegir tipo pedido -> Crear pedido
2. **Cocina**: Ver pedidos pendientes -> Iniciar -> Marcar listo -> Entregar
3. **Historial**: Ver todos los pedidos -> Editar/Eliminar -> Exportar ventas

### Notas Importantes

- Los precios estan en CLP (Peso Chileno)
- Delivery tiene costo adicional de $2.500
- Los pedidos cancelados no se incluyen en el total de ventas
- El export de ventas solo incluye pedidos del dia actual
- Los cambios en el panel Admin se reflejan inmediatamente en el POS

### Posibles Mejoras Futuras

- Autenticacion de usuarios
- Reportes mas detallados (PDF real, graficos)
- Inventario automatico
- Sistema de reservas
- Integracion con impresoras
- Modo offline
- Aplicacion movil separate
