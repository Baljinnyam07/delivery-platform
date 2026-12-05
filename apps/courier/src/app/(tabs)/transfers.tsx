import { Feather } from "@expo/vector-icons";
import { formatDateTime, formatMNT, formatPhone } from "@delivery/shared";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { TabScreen } from "@/components/screen";
import { Button, Card, EmptyState, ErrorBanner, Loading, text } from "@/components/ui";
import { confirmTransfer, fetchPendingTransfers, type PendingTransfer } from "@/features/deliveries/api";
import { emitDeliveriesChanged } from "@/lib/events";
import { useToast } from "@/lib/toast";
import { useQuery } from "@/lib/use-query";
import { colors } from "@/theme";

/** One order waiting for its bank transfer: check the account, then confirm. */
function TransferCard({ t }: { t: PendingTransfer }) {
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await confirmTransfer(t.id);
      toast(`${t.code}: төлбөр баталгаажлаа. Курьерүүдэд гарлаа.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Алдаа гарлаа.", "error");
      emitDeliveriesChanged();
    } finally {
      setBusy(false);
      setAsking(false);
    }
  }

  return (
    <Card style={{ marginBottom: 12 }}>
      <View style={styles.top}>
        <Text style={text.code}>{t.code}</Text>
        <Text style={text.secondary}>{formatDateTime(t.created_at)}</Text>
      </View>
      <Text style={[text.amount, styles.amount]}>{formatMNT(t.amount_due)}</Text>
      <Text style={text.bodyStrong}>{t.customer_name}</Text>
      <Pressable onPress={() => void Linking.openURL(`tel:${t.customer_phone}`)} style={styles.row} accessibilityRole="link">
        <Feather name="phone" size={15} color={colors.primary} style={{ marginTop: 3 }} />
        <Text style={[text.body, { color: colors.primary }]}>{formatPhone(t.customer_phone)}</Text>
      </Pressable>
      <View style={styles.row}>
        <Feather name="map-pin" size={15} color={colors.textSecondary} style={{ marginTop: 3 }} />
        <Text style={[text.secondary, { flex: 1 }]}>{t.address}</Text>
      </View>
      {t.package_description ? (
        <View style={styles.row}>
          <Feather name="package" size={15} color={colors.textSecondary} style={{ marginTop: 3 }} />
          <Text style={[text.secondary, { flex: 1 }]}>{t.package_description}</Text>
        </View>
      ) : null}
      {asking ? (
        <View style={styles.ask}>
          <Text style={[text.body, { textAlign: "center" }]}>
            Дансанд {formatMNT(t.amount_due)} орсныг шалгасан уу?
          </Text>
          <View style={styles.buttons}>
            <Button label="Болих" variant="secondary" onPress={() => setAsking(false)} disabled={busy} style={{ flex: 1 }} />
            <Button label="Тийм, орсон" icon="check" onPress={confirm} loading={busy} style={{ flex: 1 }} />
          </View>
        </View>
      ) : (
        <Button label="Төлбөр орсон" icon="check-circle" onPress={() => setAsking(true)} style={{ marginTop: 14 }} />
      )}
    </Card>
  );
}

export default function TransfersScreen() {
  const { data, error, loading, refreshing, refresh, reload } = useQuery(fetchPendingTransfers);

  return (
    <TabScreen title="Данс" subtitle="Дансаар төлөх захиалга — дансаа шалгаад баталгаажуулна" refreshing={refreshing} onRefresh={refresh}>
      {error ? <ErrorBanner message={error} onRetry={reload} /> : null}
      {loading ? <Loading /> : null}
      {data && data.length === 0 ? (
        <EmptyState icon="credit-card" title="Шалгах төлбөр алга" body="Дансаар захиалга ирэхэд энд харагдана." />
      ) : null}
      {data?.map((t) => <TransferCard key={t.id} t={t} />)}
      {data && data.length > 0 ? (
        <Text style={[text.secondary, { textAlign: "center", marginTop: 4 }]}>
          Гүйлгээний утга дээр харилцагчийн утасны дугаар байна. Баталгаажуулсны дараа курьерүүдэд гарна.
        </Text>
      ) : null}
    </TabScreen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  amount: { fontSize: 22, marginBottom: 6 },
  row: { flexDirection: "row", gap: 6, marginTop: 4 },
  ask: { marginTop: 14, gap: 10 },
  buttons: { flexDirection: "row", gap: 10 },
});
