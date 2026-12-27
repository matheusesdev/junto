import { acordar } from "@/lib/acordar";
import { veioDaVercel } from "@/lib/vercel";

/** Chamado a cada 4 horas, dia e noite, para o banco nunca ficar parado. Se falhar, o erro aparece nos registros da Vercel. */
export async function GET(pedido: Request) {
  if (!veioDaVercel(pedido)) return new Response(null, { status: 401 });
  const em = await acordar();
  console.log("banco acordado");
  return Response.json({ em });
}
