import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { durationLabel, GROUP_LABELS, prettyDate, rupees } from '../utils/format';
import { colors, display } from '../theme';

export default function BookingsScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('upcoming');
  const [data, setData] = useState({ upcoming: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const load = useCallback(async () => {
    if (!user) {
      setData({ upcoming: [], history: [] });
      setLoading(false);
      setError('');
      return;
    }
    try {
      setError('');
      const res = await api.myBookings();
      setData({ upcoming: res.upcoming, history: res.history });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const confirmCancel = (booking) => {
    Alert.alert(
      'Cancel booking?',
      `${prettyDate(booking.date)}, ${booking.startLabel} – ${booking.endLabel}\nCode: ${booking.bookingCode}`,
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Cancel booking',
          style: 'destructive',
          onPress: async () => {
            setCancellingId(booking.id);
            try {
              await api.cancelBooking(booking.id);
              await load();
              refreshUser().catch(() => {});
            } catch (err) {
              Alert.alert('Could not cancel', err.message);
            } finally {
              setCancellingId(null);
            }
          },
        },
      ]
    );
  };

  const list = data[tab];

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.yellow} colors={[colors.navy]} />}>
      <Text style={styles.title}>My bookings</Text>

      <View style={styles.tabs}>
        {[
          ['upcoming', `Upcoming (${data.upcoming.length})`],
          ['history', `History (${data.history.length})`],
        ].map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={[styles.tab, tab === key && styles.tabActive]}>
            <Text style={[styles.tabText, tab === key && styles.tabTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={colors.yellow} size="large" style={{ marginTop: 40 }} />
      ) : !user ? (
        <View style={styles.empty}>
          <Ionicons name="lock-closed-outline" size={48} color={colors.yellow} />
          <Text style={styles.emptyText}>Sign in to see and manage your bookings.</Text>
          <Button
            title="Log in or create account"
            icon="log-in-outline"
            onPress={() => navigation.getParent()?.getParent()?.navigate('Login', { returnTo: 'Bookings' })}
            style={{ marginTop: 16, alignSelf: 'stretch' }}
          />
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Ionicons name="cloud-offline-outline" size={48} color={colors.textMuted} />
          <Text style={styles.emptyText}>{error}</Text>
          <Button title="Retry" variant="outline" onPress={load} style={{ marginTop: 14, alignSelf: 'stretch' }} />
        </View>
      ) : list.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="baseball-outline" size={52} color={colors.textMuted} />
          <Text style={styles.emptyText}>
            {tab === 'upcoming' ? 'No upcoming matches. Time to book the box!' : 'No past bookings yet.'}
          </Text>
          {tab === 'upcoming' ? (
            <Button title="Book a slot" icon="calendar" onPress={() => navigation.navigate('Book')} style={{ marginTop: 16, alignSelf: 'stretch' }} />
          ) : null}
        </View>
      ) : (
        list.map((b) => (
          <View key={b.id} style={[styles.card, b.status === 'cancelled' && styles.cardCancelled]}>
            <View style={styles.cardHead}>
              <Text style={styles.code}>{b.bookingCode}</Text>
              <StatusPill booking={b} />
            </View>
            <Text style={styles.when}>{prettyDate(b.date)}</Text>
            <Text style={styles.time}>
              {b.startLabel} – {b.endLabel}
            </Text>
            <Text style={styles.meta}>
              {durationLabel(b.paidMinutes)}
              {b.bonusMinutes ? ` + ${b.bonusMinutes} min free` : ''} · {GROUP_LABELS[b.groupType]} · {b.playersCount} players
              {b.teamName ? ` · ${b.teamName}` : ''}
            </Text>
            <View style={styles.cardFoot}>
              <View>
                <Text style={styles.amount}>{rupees(b.totalAmount)}</Text>
                {b.discountAmount ? <Text style={styles.saved}>Saved {rupees(b.discountAmount)}</Text> : null}
                {b.paymentStatus === 'reported' ? <Text style={styles.paymentStatus}>Payment awaiting venue verification</Text> : null}
                {b.paymentStatus === 'rejected' ? <Text style={styles.paymentRejected}>Payment needs attention — contact the venue</Text> : null}
              </View>
              {b.canCancel ? (
                <Pressable onPress={() => confirmCancel(b)} disabled={cancellingId === b.id} style={styles.cancelBtn}>
                  {cancellingId === b.id ? (
                    <ActivityIndicator color={colors.error} size="small" />
                  ) : (
                    <Text style={styles.cancelText}>Cancel</Text>
                  )}
                </Pressable>
              ) : null}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}

function StatusPill({ booking }) {
  const map = booking.status === 'cancelled'
    ? { label: 'Cancelled', bg: 'rgba(255,107,107,0.15)', color: colors.error }
    : booking.isUpcoming
      ? { label: 'Confirmed', bg: 'rgba(34,197,94,0.15)', color: colors.green }
      : { label: 'Completed', bg: 'rgba(169,184,224,0.15)', color: colors.textMuted };
  return (
    <View style={[styles.pill, { backgroundColor: map.bg }]}>
      <Text style={[styles.pillText, { color: map.color }]}>{map.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { ...display, color: colors.white, fontSize: 30, marginBottom: 14 },
  tabs: { flexDirection: 'row', backgroundColor: colors.navyCard, borderRadius: 14, padding: 4, marginBottom: 16 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabActive: { backgroundColor: colors.yellow },
  tabText: { color: colors.textMuted, fontWeight: '800' },
  tabTextActive: { color: colors.navyDeep },
  empty: { alignItems: 'center', marginTop: 50, paddingHorizontal: 10 },
  emptyText: { color: colors.textMuted, textAlign: 'center', marginTop: 12, fontSize: 15 },
  card: {
    backgroundColor: colors.navyCard,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.navyBorder,
    borderLeftWidth: 5,
    borderLeftColor: colors.yellow,
  },
  cardCancelled: { borderLeftColor: colors.error, opacity: 0.75 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { color: colors.yellow, fontWeight: '900', letterSpacing: 1.5 },
  pill: { borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3 },
  pillText: { fontSize: 12, fontWeight: '800' },
  when: { color: colors.white, fontSize: 18, fontWeight: '800', marginTop: 8 },
  time: { color: colors.white, fontSize: 15, fontWeight: '600', marginTop: 2 },
  meta: { color: colors.textMuted, marginTop: 6, fontSize: 13 },
  cardFoot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  amount: { color: colors.white, fontSize: 20, fontWeight: '900' },
  saved: { color: colors.green, fontSize: 12, fontWeight: '700' },
  paymentStatus: { color: colors.yellow, fontSize: 11, fontWeight: '700', marginTop: 4 },
  paymentRejected: { color: colors.error, fontSize: 11, fontWeight: '700', marginTop: 4 },
  cancelBtn: { borderWidth: 1.5, borderColor: colors.error, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8, minWidth: 84, alignItems: 'center' },
  cancelText: { color: colors.error, fontWeight: '800' },
});
