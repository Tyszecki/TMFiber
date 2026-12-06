import "server-only";
import path from "node:path";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";

const fontDir = path.join(process.cwd(), "src", "lib", "pdf", "fonts");
Font.register({
  family: "PlexBatch",
  fonts: [
    { src: path.join(fontDir, "IBMPlexSans-Regular.woff"), fontWeight: 400 },
    { src: path.join(fontDir, "IBMPlexSans-SemiBold.woff"), fontWeight: 600 },
  ],
});

const s = StyleSheet.create({
  page: { fontFamily: "PlexBatch", fontSize: 10, padding: 36, color: "#1E2224" },
  h1: { fontSize: 16, fontWeight: 600, marginBottom: 4 },
  meta: { color: "#4A5054", marginBottom: 16 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderColor: "#D9D4C7", paddingVertical: 5 },
  th: { fontWeight: 600 },
  sku: { width: "25%" },
  name: { width: "55%" },
  qty: { width: "20%", textAlign: "right" },
  notes: { marginTop: 16 },
});

/** Supplier order sheet (English: the supplier is outside Poland). */
export async function renderBatchPdf(batch: { number: string; created_at: string; notes: string | null }, totals: { sku: string; name: string; qty: number }[]) {
  return renderToBuffer(
    <Document title={`Purchase order ${batch.number}`}>
      <Page size="A4" style={s.page}>
        <Text style={s.h1}>Purchase order {batch.number}</Text>
        <Text style={s.meta}>Date: {batch.created_at.slice(0, 10)}</Text>
        <View style={[s.row, s.th]}>
          <Text style={s.sku}>SKU</Text>
          <Text style={s.name}>Product</Text>
          <Text style={s.qty}>Quantity</Text>
        </View>
        {totals.map((t) => (
          <View key={t.sku} style={s.row}>
            <Text style={s.sku}>{t.sku}</Text>
            <Text style={s.name}>{t.name}</Text>
            <Text style={s.qty}>{t.qty}</Text>
          </View>
        ))}
        <View style={[s.row, s.th]}>
          <Text style={s.sku}>Total</Text>
          <Text style={s.name}> </Text>
          <Text style={s.qty}>{totals.reduce((a, t) => a + t.qty, 0)}</Text>
        </View>
        {batch.notes ? <Text style={s.notes}>Notes: {batch.notes}</Text> : null}
      </Page>
    </Document>,
  );
}
