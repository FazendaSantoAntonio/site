"use client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTruckFast, faCircleInfo } from "@fortawesome/free-solid-svg-icons";

// O frete é cotado automaticamente na SuperFrete (PAC e SEDEX dos Correios).
// Não há mais tabela de preços para manter.
export default function AdminFrete() {
  return (
    <div className="max-w-2xl">
      <h1 className="section-title">Frete</h1>
      <p className="mt-2 text-primary/70">O valor do frete é calculado automaticamente a cada pedido.</p>

      <div className="card-surface mt-6 flex flex-col gap-4 p-6 text-sm text-primary">
        <p className="flex items-center gap-2 font-display text-lg">
          <FontAwesomeIcon icon={faTruckFast} className="text-terracotta" />
          Como funciona
        </p>
        <ul className="ml-5 list-disc space-y-2 text-primary/80">
          <li>
            O site consulta a <strong>SuperFrete</strong> e mostra ao cliente o <strong>PAC</strong> e o{" "}
            <strong>SEDEX</strong> dos Correios, com valor e prazo, usando o CEP de destino e o peso e as
            medidas de cada produto.
          </li>
          <li>
            Pedidos a partir de <strong>R$ 1.000,00</strong> têm frete grátis, e a <strong>retirada na
            fazenda</strong> nunca tem frete.
          </li>
          <li>
            Se a SuperFrete não responder, o cliente vê um aviso com um botão para chamar no{" "}
            <strong>WhatsApp</strong>, e você passa o valor na conversa.
          </li>
          <li>
            Para postar, gere a etiqueta no painel da SuperFrete (<strong>web.superfrete.com</strong>): o
            valor da etiqueta é debitado do seu saldo ou pago no Pix/cartão ali mesmo.
          </li>
        </ul>
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-xl border border-gold/40 bg-gold/10 p-4 text-sm text-primary">
        <FontAwesomeIcon icon={faCircleInfo} className="mt-0.5 text-terracotta" />
        <p>
          <strong>Mantenha o peso e as medidas dos produtos corretos</strong> (em Produtos). Se a
          embalagem real for diferente, a SuperFrete recalcula o valor na postagem e a loja paga a
          diferença.
        </p>
      </div>
    </div>
  );
}
