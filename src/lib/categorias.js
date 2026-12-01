// Categorias da loja. Para criar uma nova, basta adicionar aqui — o admin e a
// vitrine passam a usá-la automaticamente.
export const CATEGORIAS = [
  { valor: "queijos", rotulo: "Queijos" },
  { valor: "mel", rotulo: "Mel" },
  { valor: "azeite", rotulo: "Azeite" },
  { valor: "outros", rotulo: "Outros" },
];

export const rotuloCategoria = (valor) => CATEGORIAS.find((c) => c.valor === valor)?.rotulo ?? "Outros";
