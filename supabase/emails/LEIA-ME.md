# Modelos de e-mail do Supabase

Supabase → Authentication → Email Templates. Para cada modelo: troque o *Subject* e cole o HTML no corpo (*Source*).

| Aba no Supabase | Subject | Arquivo |
|---|---|---|
| Confirm signup | Confirme seu e-mail — Fazenda Santo Antônio | `confirmar-cadastro.html` |
| Invite user | Você foi convidado — Fazenda Santo Antônio | `convite.html` |
| Magic link | Seu link de acesso — Fazenda Santo Antônio | `link-magico.html` |
| Change Email Address | Confirme seu novo e-mail — Fazenda Santo Antônio | `alterar-email.html` |
| Reset Password | Redefinir sua senha — Fazenda Santo Antônio | `recuperar-senha.html` |
| Reauthentication | Código de confirmação — Fazenda Santo Antônio | `reautenticacao.html` |

As variáveis `{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .NewEmail }}` e `{{ .Token }}` são do Supabase: não mexa nelas.
O logo é carregado de `https://www.queijofazendasantoantonio.com.br/logo.png`.
