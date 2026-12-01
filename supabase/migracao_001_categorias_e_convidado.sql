-- Fazenda Santo Antônio — migração 001
-- Rode no SQL Editor (banco que já tem o schema_completo.sql aplicado).
-- Seguro rodar mais de uma vez.

-- Categorias na vitrine
alter table produtos add column if not exists categoria text not null default 'queijos';

-- Contato do cliente (compra como convidado não tem e-mail no login)
alter table profiles add column if not exists contact_email text;

-- Ao pagar, o status do pagamento acompanha o status do pedido
-- (nada a fazer no banco; feito no admin).
