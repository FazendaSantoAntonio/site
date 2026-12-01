// Helpers SÓ de servidor: cliente com service_role e verificação de quem está chamando.
import { createClient } from "@supabase/supabase-js";

export function supabaseAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

/** Valida o token Bearer enviado pelo navegador e devolve o usuário (ou null). */
export async function usuarioDaRequisicao(request) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;

  const { data, error } = await supabaseAdmin().auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}

/** Devolve o usuário se for admin; senão, null. */
export async function adminDaRequisicao(request) {
  const user = await usuarioDaRequisicao(request);
  if (!user) return null;

  const { data } = await supabaseAdmin().from("profiles").select("role").eq("id", user.id).maybeSingle();
  return data?.role === "admin" ? user : null;
}
