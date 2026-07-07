import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatPKR } from "@/lib/format";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica", color: "#122421" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  orgName: { fontSize: 18, fontWeight: 700 },
  title: { fontSize: 16, fontWeight: 700 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#E2E9E7" },
  label: { color: "#5B6E6A" },
  amount: { fontSize: 20, fontWeight: 700, marginTop: 16, marginBottom: 16 },
  footer: { marginTop: 24, fontSize: 9, color: "#5B6E6A", borderTopWidth: 1, borderTopColor: "#E2E9E7", paddingTop: 8 },
});

export function ReceiptDocument({
  orgName,
  receiptNumber,
  clientName,
  paidAt,
  method,
  amountPaisa,
  whatsappNumber,
}: {
  orgName: string;
  receiptNumber: number | null;
  clientName: string;
  paidAt: string;
  method: string;
  amountPaisa: number;
  whatsappNumber: string | null;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.orgName}>{orgName}</Text>
          <Text style={styles.title}>Payment receipt{receiptNumber ? ` #${receiptNumber}` : ""}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Client</Text>
          <Text>{clientName}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Date</Text>
          <Text>{paidAt}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Method</Text>
          <Text>{method}</Text>
        </View>
        <Text style={styles.amount}>{formatPKR(amountPaisa)}</Text>
        {whatsappNumber && (
          <Text style={styles.footer}>
            Questions? Message {orgName} on WhatsApp at {whatsappNumber}.
          </Text>
        )}
      </Page>
    </Document>
  );
}
