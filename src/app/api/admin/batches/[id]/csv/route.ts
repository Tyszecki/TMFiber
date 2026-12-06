import { batchCsv, loadBatch } from "@/lib/admin/batch-data.server";
import { getCurrentUser } from "@/lib/auth/user.server";

export async function GET(_req: Request, ctx: RouteContext<"/api/admin/batches/[id]/csv">) {
  const user = await getCurrentUser();
  if (user?.profile?.role !== "admin") return new Response("Not found", { status: 404 });
  const { id } = await ctx.params;
  const data = await loadBatch(id);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(batchCsv(data.totals, data.batch.notes), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${data.batch.number}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
