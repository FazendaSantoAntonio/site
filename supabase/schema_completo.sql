-- Fazenda Santo Antônio — schema COMPLETO (substitui todos os schema_*.sql antigos)
--
-- Banco novo/limpo: rode este arquivo inteiro no SQL Editor do Supabase.
-- Para apagar o que existe antes, rode primeiro o supabase/reset.sql.
-- Não traz produtos de exemplo: cadastre pelo painel /admin/produtos.

create extension if not exists pgcrypto;

-- ============================================================
-- PERFIS (estende auth.users)
-- ============================================================
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  cpf text,
  email text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

create policy "Usuário vê o próprio perfil"
  on profiles for select using (auth.uid() = id);

create policy "Admin vê todos os perfis"
  on profiles for select using (is_admin());

create policy "Usuário cria o próprio perfil"
  on profiles for insert with check (auth.uid() = id and role = 'customer');

create policy "Usuário atualiza o próprio perfil"
  on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Ninguém vira admin sozinho: só quem já é admin (ou o SQL Editor, onde
-- auth.uid() é nulo) consegue alterar o role.
create or replace function proteger_role_do_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not is_admin() then
    raise exception 'Você não pode alterar o tipo de conta.';
  end if;
  return new;
end;
$$;

create trigger proteger_role
  before update on profiles
  for each row execute function proteger_role_do_perfil();

-- Cria o perfil automaticamente quando alguém se cadastra
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone', new.email);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================
-- PRODUTOS
-- ============================================================
create table produtos (
  id uuid primary key default gen_random_uuid(),
  produto text not null,
  shortdescription text,
  valor numeric(10, 2) not null,
  imagens text[] not null default '{}',
  avaliacao numeric(2, 1) default 5.0,
  linkpagamento text,
  categoria text not null default 'queijos',
  -- venda por quilo: 'valor' é o preço do kg e o cliente compra em passos de passo_kg
  venda_por_kg boolean not null default false,
  passo_kg numeric(4, 2) not null default 0.5,
  ativo boolean not null default true,
  -- usados no cálculo do frete (Correios). Ajuste por produto no admin.
  peso_kg numeric(6, 2) not null default 0.5,
  altura_cm numeric(6, 2) not null default 10,
  largura_cm numeric(6, 2) not null default 15,
  comprimento_cm numeric(6, 2) not null default 15,
  created_at timestamptz not null default now()
);

alter table produtos enable row level security;

create policy "Produtos ativos são públicos para leitura"
  on produtos for select using (ativo = true);

create policy "Admin gerencia produtos"
  on produtos for all using (is_admin()) with check (is_admin());

-- ============================================================
-- ENDEREÇOS
-- ============================================================
create table addresses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  label text default 'Principal',
  cep text not null,
  street text not null,
  number text not null,
  complement text,
  neighborhood text not null,
  city text not null,
  state text not null,
  is_default boolean not null default true,
  created_at timestamptz not null default now()
);

alter table addresses enable row level security;

create policy "Usuário gerencia os próprios endereços"
  on addresses for all
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

create policy "Admin vê todos os endereços"
  on addresses for select using (is_admin());

-- ============================================================
-- FRETE — tabela dos Correios cadastrada pela loja (sem contrato não há
-- consulta automática). Cada linha = serviço + estados + faixa de peso.
-- A loja posta manualmente; o site só simula e cobra o valor.
-- ============================================================
create table freight_rules (
  id uuid primary key default gen_random_uuid(),
  servico text not null default 'Correios PAC',  -- ex: "Correios PAC", "Correios SEDEX"
  regiao text not null,                          -- rótulo livre: "Minas Gerais", "Sudeste"...
  estados text[] not null default '{}',          -- UFs cobertas; vazio = regra padrão
  peso_ate_kg numeric(6, 2) not null default 30, -- a regra vale para pedidos até este peso
  preco numeric(10, 2) not null,
  prazo_dias int not null default 7,
  ordem int not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);

alter table freight_rules enable row level security;

create policy "Frete é público para leitura"
  on freight_rules for select using (ativo = true);

create policy "Admin gerencia o frete"
  on freight_rules for all using (is_admin()) with check (is_admin());

-- ============================================================
-- INTEGRAÇÕES — tokens do Melhor Envio (cotação de frete dos Correios).
-- Sem nenhuma policy de propósito: só a service_role (servidor) acessa.
-- ============================================================
create table integracoes (
  id text primary key,
  dados jsonb not null,
  updated_at timestamptz not null default now()
);

alter table integracoes enable row level security;

-- ============================================================
-- CUPONS
-- ============================================================
create table coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value numeric(10, 2) not null,
  min_order_value numeric(10, 2) default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table coupons enable row level security;

create policy "Admin gerencia cupons"
  on coupons for all using (is_admin()) with check (is_admin());

-- Ninguém lista cupons; o carrinho só pergunta "esse código vale?"
create or replace function validate_coupon(coupon_code text, order_subtotal numeric)
returns table (valid boolean, discount_type text, discount_value numeric, message text)
language plpgsql
security definer
set search_path = public
as $$
declare
  c coupons;
begin
  select * into c from coupons
    where upper(code) = upper(coupon_code) and active = true
    limit 1;

  if c is null then
    return query select false, null::text, null::numeric, 'Cupom não encontrado ou inativo.';
    return;
  end if;

  if c.expires_at is not null and c.expires_at < now() then
    return query select false, null::text, null::numeric, 'Cupom expirado.';
    return;
  end if;

  if order_subtotal < c.min_order_value then
    return query select false, null::text, null::numeric,
      format('Pedido mínimo de R$ %s para usar esse cupom.', c.min_order_value);
    return;
  end if;

  return query select true, c.discount_type, c.discount_value, 'Cupom aplicado!';
end;
$$;

-- ============================================================
-- PEDIDOS
-- Só o servidor (/api/pedidos/criar, com service_role) cria pedidos: ele
-- recalcula preço, cupom, frete e total. Por isso não há policy de INSERT
-- para clientes.
-- ============================================================
create table orders (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  address_id uuid references addresses(id),
  status text not null default 'pendente'
    check (status in ('pendente', 'pago', 'preparando', 'enviado', 'entregue', 'cancelado')),
  subtotal numeric(10, 2) not null,
  frete numeric(10, 2) not null default 0,
  frete_servico text,
  desconto numeric(10, 2) not null default 0,
  total numeric(10, 2) not null,
  coupon_code text,
  payment_provider text default 'pix',
  payment_id text,
  payment_method text check (payment_method in ('pix', 'boleto', 'credit_card')),
  payment_details jsonb,
  payment_status text not null default 'pendente'
    check (payment_status in ('pendente', 'pago', 'falhou', 'reembolsado')),
  created_at timestamptz not null default now()
);

alter table orders enable row level security;

create policy "Cliente vê os próprios pedidos"
  on orders for select using (auth.uid() = profile_id);

create policy "Admin gerencia todos os pedidos"
  on orders for all using (is_admin()) with check (is_admin());

create table order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  produto_id uuid references produtos(id) on delete set null,
  titulo text not null,
  preco_unitario numeric(10, 2) not null,
  quantidade int not null check (quantidade > 0),
  subtotal numeric(10, 2) not null
);

alter table order_items enable row level security;

create policy "Cliente vê itens dos próprios pedidos"
  on order_items for select using (
    exists (select 1 from orders where orders.id = order_items.order_id and orders.profile_id = auth.uid())
  );

create policy "Admin gerencia todos os itens de pedido"
  on order_items for all using (is_admin()) with check (is_admin());

-- Pix estático: o cliente salva só o "copia e cola" no próprio pedido
-- pendente — nunca status, valor ou qualquer outro campo.
create or replace function salvar_dados_pagamento(pedido_id uuid, metodo text, detalhes jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update orders
    set payment_method = metodo,
        payment_details = detalhes
    where id = pedido_id
      and profile_id = auth.uid()
      and status = 'pendente'
      and metodo = 'pix';
end;
$$;

grant execute on function salvar_dados_pagamento(uuid, text, jsonb) to authenticated;

-- ============================================================
-- STORAGE — fotos dos produtos
-- ============================================================
insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do nothing;

create policy "Fotos de produtos são públicas para leitura"
  on storage.objects for select using (bucket_id = 'produtos');

create policy "Admin faz upload de fotos de produtos"
  on storage.objects for insert with check (bucket_id = 'produtos' and is_admin());

create policy "Admin atualiza fotos de produtos"
  on storage.objects for update using (bucket_id = 'produtos' and is_admin());

create policy "Admin remove fotos de produtos"
  on storage.objects for delete using (bucket_id = 'produtos' and is_admin());

-- ============================================================
-- Para tornar alguém admin, depois que a pessoa se cadastrar pelo site:
--   update profiles set role = 'admin' where id = 'uuid-do-usuario';
-- (uuid em Authentication → Users). Rode pelo SQL Editor.
-- ============================================================
