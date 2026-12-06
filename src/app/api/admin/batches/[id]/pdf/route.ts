import { loadBatch } from "@/lib/admin/batch-data.server";
import { getCurrentUser } from "@/lib/auth/user.server";
import { renderBatchPdf } from "@/lib/pdf/batch";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/batches/[id]/pdf">) {
  const user = await getCurrentUser();
  if (user?.profile?.role !== "admin") return new Response("Not found", { status: 404 });
  const { id } = await ctx.params;
  const data = await loadBatch(id);
  if (!data) return new Response("Not found", { status: 404 });
  const pdf = await renderBatchPdf(data.batch, data.totals);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${data.batch.number}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
