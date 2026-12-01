import { REQUISITOS_SENHA } from "../../lib/senha";

// Checklist que acende conforme a pessoa digita a senha.
export default function RequisitosSenha({ senha = "" }) {
  return (
    <ul className="mt-2 grid gap-1 text-xs" aria-live="polite">
      {REQUISITOS_SENHA.map((r) => {
        const ok = r.ok(senha);
        return (
          <li key={r.id} className={ok ? "text-olive" : "text-primary/70"}>
            <span aria-hidden="true">{ok ? "✓" : "○"}</span> {r.rotulo}
            <span className="sr-only">{ok ? " (atendido)" : " (pendente)"}</span>
          </li>
        );
      })}
    </ul>
  );
}
