-- O frete agora é sempre cotado na SuperFrete: a tabela de preços fixa
-- (freight_rules) e os tokens do Melhor Envio (integracoes) não são mais usados.
drop table if exists freight_rules cascade;
drop table if exists integracoes cascade;
