-- Produtos vendidos por quilo: `valor` passa a ser o preço do kg e o cliente
-- compra em passos (padrão 0,5 kg). Rode no SQL Editor do Supabase.
alter table produtos add column if not exists venda_por_kg boolean not null default false;
alter table produtos add column if not exists passo_kg numeric(4, 2) not null default 0.5;
