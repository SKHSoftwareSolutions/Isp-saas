import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatPKR } from "@/lib/format";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica", color: "#122421" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  orgName: { fontSize: 18, fontWeight: 700 },
  title: { fontSize: 16, fontWeight: 700 },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: "#E2E9E7" },
  label: { color: "#5B6E6A" },
  table: { marginTop: 16, marginBottom: 16 },
  tableHeader: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#122421", paddingBottom: 4, marginBottom: 4 },
  tableRow: { flexDirection: "row", paddingVertical: 3 },
  col1: { width: "50%" },
  col2: { width: "25%", textAlign: "right" },
  col3: { width: "25%", textAlign: "right" },
  balanceRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
  footer: { marginTop: 24, fontSize: 9, color: "#5B6E6A", borderTopWidth: 1, borderTopColor: "#E2E9E7", paddingTop: 8 },
});

export function InvoiceDocument({
  orgName,
  clientName,
  cnic,
  period,
  amountPaisa,
  payments,
  balancePaisa,
  whatsappNumber,
}: {
  orgName: string;
  clientName: string;
  cnic: string | null;
  period: string;
  amountPaisa: number;
  payments: { date: string; method: string; amountPaisa: number }[];
  balancePaisa: number;
  whatsappNumber: string | null;
}) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.orgName}>{orgName}</Text>
          <Text style={styles.title}>Invoice</Text>
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Client</Text>
          <Text>{clientName}</Text>
        </View>
        {cnic && (
          <View style={styles.row}>
            <Text style={styles.label}>CNIC</Text>
            <Text>{cnic}</Text>
          </View>
        )}
        <View style={styles.row}>
          <Text style={styles.label}>Billing period</Text>
          <Text>{period}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Amount</Text>
          <Text>{formatPKR(amountPaisa)}</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Payment date</Text>
            <Text style={styles.col2}>Method</Text>
            <Text style={styles.col3}>Amount</Text>
          </View>
          {payments.map((p, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.col1}>{p.date}</Text>
              <Text style={styles.col2}>{p.method}</Text>
              <Text style={styles.col3}>{formatPKR(p.amountPaisa)}</Text>
            </View>
          ))}
          {payments.length === 0 && (
            <View style={styles.tableRow}>
              <Text>No payments recorded yet</Text>
            </View>
          )}
        </View>

        <View style={styles.balanceRow}>
          <Text style={{ fontWeight: 700 }}>Balance due</Text>
          <Text style={{ fontWeight: 700 }}>{formatPKR(balancePaisa)}</Text>
        </View>

        {whatsappNumber && (
          <Text style={styles.footer}>
            For questions about this invoice, message {orgName} on WhatsApp at {whatsappNumber}.
          </Text>
        )}
      </Page>
    </Document>
  );
}
