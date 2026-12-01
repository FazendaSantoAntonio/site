-- Fazenda Santo Antônio — migração 003
-- Tokens do Melhor Envio (cotação automática dos Correios). Seguro rodar de novo.
-- Sem policies de propósito: só a service_role (servidor) acessa a tabela.

create table if not exists integracoes (
  id text primary key,
  dados jsonb not null,
  updated_at timestamptz not null default now()
);

alter table integracoes enable row level security;
