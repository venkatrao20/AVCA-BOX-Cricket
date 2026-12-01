import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Chip from '../components/Chip';
import Button from '../components/Button';
import TextField from '../components/TextField';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { validateBooking } from '../utils/validation';
import { addDays, dateParts, durationLabel, GROUP_LABELS, prettyDate, rupees, todayIST } from '../utils/format';
import { colors, display } from '../theme';

const DEFAULT_DURATIONS = [60, 90, 120, 150, 180, 240];
const DAYS_AHEAD = 14;
const GROUP_ICONS = { friends: 'people', family: 'home', corporate: 'briefcase' };

export default function BookScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const today = todayIST();
  const dates = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(today, i)), [today]);

  const [durations, setDurations] = useState(DEFAULT_DURATIONS);
  const [date, setDate] = useState(today);
  const [duration, setDuration] = useState(120);
  const [startTime, setStartTime] = useState(null);
  const [groupType, setGroupType] = useState('friends');
  const [playersCount, setPlayersCount] = useState(8);
  const [teamName, setTeamName] = useState('');

  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);

  useEffect(() => {
    setPaymentConfirmed(false);
  }, [user?.id]);

  useEffect(() => {
    api.venue().then((v) => v.pricing?.allowedDurations && setDurations(v.pricing.allowedDurations)).catch(() => {});
  }, []);

  const loadSlots = useCallback(async () => {
    setSlotsLoading(true);
    setSlotsError('');
    try {
      const data = await api.availability(date, duration);
      setSlots(data.slots);
      // Drop the selection if it is no longer available
      setStartTime((current) => (current && data.slots.some((s) => s.startTime === current && s.available) ? current : null));
    } catch (err) {
      setSlots([]);
      setSlotsError(err.message);
    } finally {
      setSlotsLoading(false);
    }
  }, [date, duration]);

  // Reload slots whenever the tab gains focus or date/duration change
  useFocusEffect(
    useCallback(() => {
      loadSlots();
    }, [loadSlots])
  );

  // Live price preview from the server
  useEffect(() => {
    if (!startTime) {
      setQuote(null);
      return;
    }
    let cancelled = false;
    setQuoteLoading(true);
    api
      .quote({ date, startTime, durationMinutes: duration })
      .then((d) => !cancelled && setQuote(d.quote))
      .catch((err) => !cancelled && setFormError(err.message))
      .finally(() => !cancelled && setQuoteLoading(false));
    return () => {
      cancelled = true;
    };
  }, [date, startTime, duration, user?.id]);

  const clearError = (key) => {
    setErrors((e) => ({ ...e, [key]: undefined }));
    setFormError('');
  };

  const onConfirm = async () => {
    const found = validateBooking({ startTime, groupType, playersCount, teamName });
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError(Object.values(found)[0]);
      return;
    }
    setSubmitting(true);
    setFormError('');
    try {
      const { booking } = await api.createBooking({
        date,
        startTime,
        durationMinutes: duration,
        groupType,
        playersCount,
        teamName: teamName.trim() || undefined,
        paymentConfirmed: true,
      });
      refreshUser().catch(() => {});
      setStartTime(null);
      setPaymentConfirmed(false);
      setTeamName('');
      navigation.navigate('BookingSuccess', { booking });
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      if (err.status === 409) loadSlots(); // someone else just took this slot
    } finally {
      setSubmitting(false);
    }
  };

  const availableCount = slots.filter((s) => s.available).length;

  return (
    <Screen>
      <Text style={styles.screenTitle}>Book a slot</Text>
      <Text style={styles.screenSub}>Pick a date, duration and start time</Text>

      {/* Date */}
      <Section title="Date" icon="calendar-outline">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hList}>
          {dates.map((d, i) => {
            const p = dateParts(d);
            const selected = d === date;
            return (
              <Pressable
                key={d}
                onPress={() => { setDate(d); setPaymentConfirmed(false); }}
                style={[styles.dateChip, selected && styles.dateChipSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.dateDay, selected && styles.dark]}>{i === 0 ? 'Today' : p.day}</Text>
                <Text style={[styles.dateNum, selected && styles.dark]}>{p.date}</Text>
                <Text style={[styles.dateMonth, selected && styles.dark]}>{p.month}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </Section>

      {/* Duration */}
      <Section title="Duration" icon="hourglass-outline">
        <View style={styles.wrap}>
          {durations.map((m) => (
            <View key={m}>
              <Chip label={durationLabel(m)} selected={duration === m} onPress={() => { setDuration(m); setPaymentConfirmed(false); }} style={styles.durChip} />
              {m >= 120 ? (
                <View style={styles.freeTag}>
                  <Text style={styles.freeTagText}>+30 FREE</Text>
                </View>
              ) : null}
            </View>
          ))}
        </View>
        {duration >= 120 ? (
          <Text style={styles.bonusNote}>🎉 You get 30 minutes extra play time for free!</Text>
        ) : (
          <Text style={styles.hint}>Book 2 hours or more to get 30 minutes FREE.</Text>
        )}
      </Section>

      {/* Slots */}
      <Section
        title="Start time"
        icon="time-outline"
        right={!slotsLoading && !slotsError ? <Text style={styles.hint}>{availableCount} available</Text> : null}
      >
        {slotsLoading ? (
          <ActivityIndicator color={colors.yellow} style={{ paddingVertical: 24 }} />
        ) : slotsError ? (
          <View style={styles.slotError}>
            <Text style={styles.errorText}>{slotsError}</Text>
            <Button title="Retry" variant="outline" onPress={loadSlots} style={{ marginTop: 10 }} />
          </View>
        ) : availableCount === 0 ? (
          <Text style={styles.hint}>No slots left for this date and duration. Try another day or a shorter duration.</Text>
        ) : (
          <View style={styles.slotGrid}>
            {slots.filter((s) => s.reason !== 'past').map((s) => (
              <Chip
                key={s.startTime}
                label={s.startLabel}
                disabled={!s.available}
                selected={startTime === s.startTime}
                onPress={() => {
                  setStartTime(s.startTime);
                  setPaymentConfirmed(false);
                  clearError('startTime');
                }}
                style={styles.slotChip}
              />
            ))}
          </View>
        )}
        {errors.startTime ? <Text style={styles.errorText}>{errors.startTime}</Text> : null}
      </Section>

      {/* Group */}
      <Section title="Playing with" icon="people-outline">
        <View style={styles.groupRow}>
          {Object.entries(GROUP_LABELS).map(([value, label]) => {
            const selected = groupType === value;
            return (
              <Pressable
                key={value}
                onPress={() => setGroupType(value)}
                style={[styles.groupCard, selected && styles.groupSelected]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Ionicons name={GROUP_ICONS[value]} size={24} color={selected ? colors.navyDeep : colors.yellow} />
                <Text style={[styles.groupLabel, selected && styles.dark]}>{label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.playersRow}>
          <Text style={styles.playersLabel}>Number of players</Text>
          <View style={styles.stepper}>
            <StepBtn icon="remove" disabled={playersCount <= 2} onPress={() => setPlayersCount((n) => Math.max(2, n - 1))} />
            <Text style={styles.playersCount}>{playersCount}</Text>
            <StepBtn icon="add" disabled={playersCount >= 24} onPress={() => setPlayersCount((n) => Math.min(24, n + 1))} />
          </View>
        </View>
        {errors.playersCount ? <Text style={styles.errorText}>{errors.playersCount}</Text> : null}

        <TextField
          label="Team name (optional)"
          icon="shield-outline"
          placeholder="e.g. E-City Strikers"
          maxLength={40}
          value={teamName}
          onChangeText={(t) => {
            setTeamName(t);
            clearError('teamName');
          }}
          error={errors.teamName}
          style={{ marginTop: 14, marginBottom: 0 }}
        />
      </Section>

      {/* Summary */}
      {startTime ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Booking summary</Text>
          {quoteLoading || !quote ? (
            <ActivityIndicator color={colors.yellow} style={{ paddingVertical: 16 }} />
          ) : (
            <>
              <Row label="Date" value={prettyDate(date)} />
              <Row label="Time" value={`${quote.startLabel} – ${quote.endLabel}`} />
              <Row label="Paid time" value={durationLabel(quote.paidMinutes)} />
              {quote.bonusMinutes ? <Row label="Free bonus time" value={`+${quote.bonusMinutes} min`} highlight /> : null}
              <Row label={`Price (${rupees(quote.hourlyRate)}/hr)`} value={rupees(quote.baseAmount)} />
              {quote.discountAmount ? <Row label="First booking 20% OFF" value={`– ${rupees(quote.discountAmount)}`} highlight /> : null}
              <View style={styles.summaryDivider} />
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>{rupees(quote.totalAmount)}</Text>
              </View>
              <Text style={styles.payNote}>Pay online by scanning the PhonePe QR below.</Text>
              {!quote.available ? <Text style={styles.errorText}>{quote.unavailableReason}</Text> : null}
            </>
          )}
        </View>
      ) : null}

      {startTime && quote?.available ? (
        user ? (
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>Pay with PhonePe</Text>
            <Text style={styles.paymentAmount}>Pay exactly {rupees(quote.totalAmount)}</Text>
            <Image source={require('../../assets/phonepe-qr.jpeg')} style={styles.paymentQr} resizeMode="contain" accessibilityLabel="AVCA PhonePe payment QR code" />
            <Text style={styles.paymentNote}>
              Scan with PhonePe and complete payment to YALAMANCHI VENKATRAO. After paying, confirm below. The app records your payment claim, but it cannot independently verify UPI transfers; venue staff will verify it. A slot is secured only after booking succeeds, so contact the venue if another player takes it while you pay.
            </Text>
            <Pressable
              onPress={() => setPaymentConfirmed((value) => !value)}
              style={styles.paymentCheck}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: paymentConfirmed }}
            >
              <Ionicons name={paymentConfirmed ? 'checkbox' : 'square-outline'} size={22} color={paymentConfirmed ? colors.green : colors.textMuted} />
              <Text style={styles.paymentCheckText}>I completed the PhonePe payment for {rupees(quote.totalAmount)}.</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.paymentCard}>
            <Text style={styles.paymentTitle}>Sign in to continue</Text>
            <Text style={styles.paymentNote}>Your slot and price are ready. Sign in or create an account to see the payment QR and confirm your booking.</Text>
            <Button
              title="Log in or create account"
              icon="log-in-outline"
              onPress={() => navigation.getParent()?.getParent()?.navigate('Login', { returnTo: 'Book' })}
              style={{ marginTop: 12 }}
            />
          </View>
        )
      ) : null}

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}

      <Button
        title={!user && startTime ? 'Log in to pay & book' : paymentConfirmed ? 'Confirm paid booking' : startTime ? 'Pay and confirm booking' : 'Select a start time'}
        icon={!user ? 'log-in-outline' : 'checkmark-circle'}
        onPress={() => !user
          ? navigation.getParent()?.getParent()?.navigate('Login', { returnTo: 'Book' })
          : onConfirm()}
        loading={submitting}
        disabled={!startTime || (quote && !quote.available) || (Boolean(user) && !paymentConfirmed)}
        style={{ marginTop: 16 }}
      />
    </Screen>
  );
}

function Section({ title, icon, right, children }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={18} color={colors.yellow} />
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={{ flex: 1 }} />
        {right}
      </View>
      {children}
    </View>
  );
}

function Row({ label, value, highlight }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={[styles.rowValue, highlight && { color: colors.green }]}>{value}</Text>
    </View>
  );
}

function StepBtn({ icon, onPress, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.stepBtn, disabled && { opacity: 0.4 }]} hitSlop={6}>
      <Ionicons name={icon} size={20} color={colors.navyDeep} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screenTitle: { ...display, color: colors.white, fontSize: 30 },
  screenSub: { color: colors.textMuted, marginBottom: 6 },
  section: { marginTop: 20 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { color: colors.white, fontWeight: '800', fontSize: 16 },
  hList: { gap: 10, paddingRight: 8 },
  dateChip: {
    width: 64,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: colors.navyCard,
    borderWidth: 1.5,
    borderColor: colors.navyBorder,
  },
  dateChipSelected: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  dateDay: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  dateNum: { color: colors.white, fontSize: 22, fontWeight: '900', marginVertical: 2 },
  dateMonth: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  dark: { color: colors.navyDeep },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  durChip: { minWidth: 72 },
  freeTag: {
    position: 'absolute',
    top: -8,
    right: -6,
    backgroundColor: colors.red,
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  freeTagText: { color: colors.white, fontSize: 9, fontWeight: '900' },
  bonusNote: { color: colors.green, marginTop: 10, fontWeight: '700' },
  hint: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  slotGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotChip: { width: '31.5%', paddingHorizontal: 4 },
  slotError: { paddingVertical: 10 },
  groupRow: { flexDirection: 'row', gap: 10 },
  groupCard: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: colors.navyCard,
    borderWidth: 1.5,
    borderColor: colors.navyBorder,
  },
  groupSelected: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  groupLabel: { color: colors.white, fontWeight: '800' },
  playersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    backgroundColor: colors.navyCard,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1.5,
    borderColor: colors.navyBorder,
  },
  playersLabel: { color: colors.white, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center' },
  playersCount: { color: colors.white, fontSize: 20, fontWeight: '900', minWidth: 28, textAlign: 'center' },
  summary: {
    marginTop: 22,
    backgroundColor: colors.navyCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1.5,
    borderColor: colors.yellow,
  },
  summaryTitle: { ...display, color: colors.yellow, fontSize: 18, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  rowLabel: { color: colors.textMuted },
  rowValue: { color: colors.white, fontWeight: '700' },
  summaryDivider: { height: 1, backgroundColor: colors.navyBorder, marginVertical: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: colors.white, fontSize: 18, fontWeight: '800' },
  totalValue: { ...display, color: colors.yellow, fontSize: 26 },
  payNote: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  paymentCard: { marginTop: 18, padding: 16, borderRadius: 18, backgroundColor: colors.navyCard, borderWidth: 1, borderColor: colors.navyBorder, alignItems: 'center' },
  paymentTitle: { color: colors.white, fontSize: 18, fontWeight: '900' },
  paymentAmount: { color: colors.yellow, fontSize: 17, fontWeight: '800', marginTop: 6 },
  paymentQr: { width: 220, height: 410, maxWidth: '100%', marginTop: 8, backgroundColor: colors.white, borderRadius: 8 },
  paymentNote: { color: colors.textMuted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 10 },
  paymentCheck: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch', marginTop: 16, paddingVertical: 8 },
  paymentCheckText: { flex: 1, color: colors.white, fontWeight: '700' },
  errorText: { color: colors.error, marginTop: 8, fontSize: 13 },
  formError: {
    color: colors.error,
    backgroundColor: 'rgba(255,107,107,0.1)',
    padding: 10,
    borderRadius: 10,
    marginTop: 14,
    textAlign: 'center',
  },
});
