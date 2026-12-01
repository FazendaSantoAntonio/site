-- Fazenda Santo Antônio — migração 001
-- Rode no SQL Editor (banco que já tem o schema_completo.sql aplicado).
-- Seguro rodar mais de uma vez.

-- Categorias na vitrine
alter table produtos add column if not exists categoria text not null default 'queijos';

-- E-mail no perfil (histórico de pedidos e admin)
alter table profiles add column if not exists email text;
update profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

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
