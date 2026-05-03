create table if not exists categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  display_order int default 0,
  is_active boolean default true,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists products (
  id uuid default gen_random_uuid() primary key,
  category_id uuid references categories(id) on delete cascade,
  name text not null,
  description text,
  price numeric(10,2) not null,
  image_url text,
  is_available boolean default true,
  preparation_time_minutes int default 15,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists tables (
  id uuid default gen_random_uuid() primary key,
  table_number text not null unique,
  capacity int default 4,
  status text default 'available' check (status in ('available', 'occupied', 'reserved')),
  created_at timestamp with time zone default now()
);

create table if not exists orders (
  id uuid default gen_random_uuid() primary key,
  table_id uuid references tables(id),
  order_type text not null check (order_type in ('dine_in', 'takeaway', 'delivery')),
  status text default 'pending' check (status in ('pending', 'preparing', 'ready', 'delivered', 'cancelled')),
  total numeric(10,2) default 0,
  notes text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

create table if not exists order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references orders(id) on delete cascade,
  product_id uuid references products(id),
  quantity int not null,
  unit_price numeric(10,2) not null,
  subtotal numeric(10,2) not null,
  notes text,
  created_at timestamp with time zone default now()
);

create table if not exists customers (
  id uuid default gen_random_uuid() primary key,
  name text,
  phone text,
  address text,
  created_at timestamp with time zone default now()
);

alter table orders add column customer_id uuid references customers(id);

create index idx_products_category on products(category_id);
create index idx_orders_status on orders(status);
create index idx_orders_created on orders(created_at);
create index idx_order_items_order on order_items(order_id);