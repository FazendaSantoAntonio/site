-- Fazenda Santo Antônio — migração 002
-- Frete dos Correios sem contrato: tabela por serviço, estado e faixa de peso,
-- preenchida pela loja em Admin → Frete. Seguro rodar mais de uma vez.

alter table freight_rules add column if not exists servico text not null default 'Correios PAC';
alter table freight_rules add column if not exists peso_ate_kg numeric(6, 2) not null default 30;

-- As 3 regras de exemplo do schema inicial eram só placeholders (sem faixa de
-- peso). Ficam desativadas: preencha a tabela real em Admin → Frete.
update freight_rules set ativo = false where regiao in ('Minas Gerais', 'Sudeste (SP, RJ, ES)', 'Demais estados');
