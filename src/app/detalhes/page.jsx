"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { supabase } from "../../../config/supabase";
import { urlProduto } from "../../lib/site";

// Endereço antigo (/detalhes?id=...): leva para a página nova do produto
// (/produtos/nome-do-produto-xxxxxxxx), que o Google consegue ler.
function Redirecionar() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const [naoAchou, setNaoAchou] = useState(!id);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("produtos")
      .select("id, produto")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => (data ? router.replace(urlProduto(data)) : setNaoAchou(true)));
  }, [id, router]);

  return (
    <div className="container-page flex min-h-[50vh] flex-col items-center justify-center gap-4 bg-light py-20 text-center">
      {naoAchou ? (
        <>
          <p className="text-primary/70">Não encontramos esse produto.</p>
          <Link href="/#produtos" className="btn-primary">Ver todos os produtos</Link>
        </>
      ) : (
        <p className="text-primary/70">Carregando produto...</p>
      )}
    </div>
  );
}

export default function Detalhes() {
  return (
    <Suspense fallback={null}>
      <Redirecionar />
    </Suspense>
  );
}
