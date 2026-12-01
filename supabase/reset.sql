-- Fazenda Santo Antônio — APAGA tudo do e-commerce (tabelas, funções, policies).
-- ATENÇÃO: irreversível. Confira se está no projeto Supabase certo.
-- Depois rode o schema_completo.sql.
--
-- Os usuários de Authentication → Users NÃO são apagados (exclua pelo painel
-- se quiser; os perfis somem junto). Quem continuar lá ficará sem perfil —
-- nesse caso, apague o usuário e cadastre de novo.
-- As fotos já enviadas ao bucket "produtos" também ficam (apague em Storage).

-- 1. Policies do Storage (dependem de is_admin(), então vão primeiro)
drop policy if exists "Fotos de produtos são públicas para leitura" on storage.objects;
drop policy if exists "Admin faz upload de fotos de produtos" on storage.objects;
drop policy if exists "Admin atualiza fotos de produtos" on storage.objects;
drop policy if exists "Admin remove fotos de produtos" on storage.objects;

-- 2. Tabelas (levam junto as próprias policies)
drop table if exists order_items cascade;
drop table if exists orders cascade;
drop table if exists coupons cascade;
drop table if exists freight_rules cascade;
drop table if exists addresses cascade;
drop table if exists produtos cascade;
drop table if exists integracoes cascade;
drop table if exists profiles cascade;

-- 3. Funções
drop function if exists validate_coupon(text, numeric);
drop function if exists salvar_dados_pagamento(uuid, text, jsonb);
drop function if exists proteger_role_do_perfil() cascade;
drop function if exists is_admin() cascade;
drop function if exists handle_new_user() cascade;
