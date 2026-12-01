import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { durationLabel, GROUP_LABELS, prettyDate, rupees } from '../utils/format';
import { colors, display } from '../theme';

export default function BookingSuccessScreen({ navigation, route }) {
  const { booking } = route.params;

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      <View style={styles.badge}>
        <Ionicons name="checkmark" size={56} color={colors.navyDeep} />
      </View>
      <Text style={styles.title}>Booking confirmed!</Text>
      <Text style={styles.sub}>See you on the pitch. The booking is confirmed; AVCA will verify your reported QR payment.</Text>

      <View style={styles.ticket}>
        <Text style={styles.codeLabel}>Booking code</Text>
        <Text style={styles.code} selectable>{booking.bookingCode}</Text>
        <View style={styles.dash} />
        <Line icon="calendar" text={prettyDate(booking.date)} />
        <Line icon="time" text={`${booking.startLabel} – ${booking.endLabel}`} />
        <Line
          icon="hourglass"
          text={`${durationLabel(booking.paidMinutes)}${booking.bonusMinutes ? ` + ${booking.bonusMinutes} min FREE` : ''}`}
        />
        <Line
          icon="people"
          text={`${GROUP_LABELS[booking.groupType]} · ${booking.playersCount} players${booking.teamName ? ` · ${booking.teamName}` : ''}`}
        />
        {booking.offersApplied.map((o) => (
          <Line key={o} icon="pricetag" text={o} green />
        ))}
        <View style={styles.dash} />
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>PhonePe payment</Text>
          <Text style={styles.total}>{rupees(booking.totalAmount)}</Text>
        </View>
        <Text style={styles.paymentNote}>
          {booking.paymentStatus === 'verified' ? 'Payment verified.' : 'Payment reported — awaiting venue verification.'}
        </Text>
      </View>

      <Button title="View my bookings" icon="receipt" onPress={() => navigation.navigate('Main', { screen: 'Bookings' })} />
      <Button
        title="Back to home"
        variant="ghost"
        onPress={() => navigation.navigate('Main', { screen: 'Home' })}
        style={{ marginTop: 6 }}
      />
    </Screen>
  );
}

function Line({ icon, text, green }) {
  return (
    <View style={styles.line}>
      <Ionicons name={icon} size={18} color={green ? colors.green : colors.yellow} />
      <Text style={[styles.lineText, green && { color: colors.green }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  badge: {
    alignSelf: 'center',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
  },
  title: { ...display, color: colors.white, fontSize: 30, textAlign: 'center', marginTop: 18 },
  sub: { color: colors.textMuted, textAlign: 'center', marginTop: 6 },
  ticket: {
    backgroundColor: colors.navyCard,
    borderRadius: 22,
    padding: 20,
    marginVertical: 24,
    borderWidth: 1.5,
    borderColor: colors.yellow,
  },
  codeLabel: { color: colors.textMuted, textAlign: 'center', fontWeight: '700', textTransform: 'uppercase', fontSize: 12 },
  code: { color: colors.yellow, fontSize: 30, fontWeight: '900', textAlign: 'center', letterSpacing: 3, marginTop: 4 },
  dash: { borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.navyBorder, marginVertical: 16 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5 },
  lineText: { color: colors.white, fontWeight: '600', flex: 1 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: colors.white, fontWeight: '800', fontSize: 16 },
  total: { ...display, color: colors.yellow, fontSize: 28 },
  paymentNote: { color: colors.textMuted, textAlign: 'center', fontSize: 12, marginTop: 8 },
});
