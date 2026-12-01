// Regra de senha do site: mínimo de 8 caracteres, com maiúscula, número e
// caractere especial. A mesma regra deve estar ligada no Supabase
// (Authentication → Sign In / Providers → Password), que é quem de fato barra
// senhas fracas vindas de fora do site.
export const REQUISITOS_SENHA = [
  { id: "tamanho", rotulo: "Pelo menos 8 caracteres", ok: (s) => s.length >= 8 },
  { id: "maiuscula", rotulo: "Uma letra maiúscula", ok: (s) => /\p{Lu}/u.test(s) },
  { id: "numero", rotulo: "Um número", ok: (s) => /\d/.test(s) },
  { id: "especial", rotulo: "Um caractere especial (ex.: ! @ # $ %)", ok: (s) => /[^\p{L}\p{N}\s]/u.test(s) },
];

export const senhaValida = (s = "") => REQUISITOS_SENHA.every((r) => r.ok(s));

export const MENSAGEM_SENHA =
  "A senha precisa ter 8 ou mais caracteres, com uma letra maiúscula, um número e um caractere especial.";
