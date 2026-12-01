import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, Linking, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { VideoView, useVideoPlayer } from 'expo-video';
import Screen from '../components/Screen';
import Button from '../components/Button';
import { logo } from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { colors, display, gradients } from '../theme';

// Poster content - used until /api/venue responds (and if the server is offline)
const FALLBACK = {
  venue: {
    address: 'Electronic City Phase 1, Hulimangala, Bengaluru',
    phones: ['7892493942', '9550039882'],
    mapsQuery: 'Hulimangala, Electronic City Phase 1, Bengaluru',
  },
  pricing: { hourlyRate: null, openLabel: '6:00 AM', closeLabel: '12:00 AM' },
  features: [
    { icon: 'people', text: 'Enjoy exciting box cricket matches with your friends and family.' },
    { icon: 'pricetag', text: 'Special discounted booking prices for our grand opening.' },
    { icon: 'trophy', text: 'Perfect for friends, families and corporate teams.' },
  ],
};

export default function HomeScreen({ navigation }) {
  const { user, stats, refreshUser } = useAuth();
  const [data, setData] = useState(FALLBACK);
  const [media, setMedia] = useState([]);
  const [mediaError, setMediaError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const heroMotion = useRef(new Animated.Value(0)).current;

  const load = useCallback(async () => {
    const [venueResult, mediaResult] = await Promise.allSettled([api.venue(), api.media()]);
    if (venueResult.status === 'fulfilled') setData(venueResult.value);
    if (mediaResult.status === 'fulfilled') {
      setMedia(mediaResult.value.media || []);
      setMediaError('');
    } else {
      setMediaError(mediaResult.reason.message);
    }
    if (user) refreshUser().catch(() => {});
  }, [refreshUser, user]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Animated.spring(heroMotion, {
      toValue: 1,
      speed: 14,
      bounciness: 7,
      useNativeDriver: true,
    }).start();
  }, [heroMotion]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const firstName = user?.fullName?.split(' ')[0] || 'Player';
  const isFirst = stats ? stats.isFirstBooking : true;
  const openMaps = () =>
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.venue.mapsQuery)}`);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.yellow} colors={[colors.navy]} />}>
      {/* Header */}
      <View style={styles.header}>
        <Image source={logo} style={styles.headerLogo} />
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>Hello, {firstName} 👋</Text>
          <Text style={styles.helloSub}>Ready for your next match?</Text>
        </View>
      </View>

      {/* Hero */}
      <Animated.View style={[styles.hero, { opacity: heroMotion, transform: [{ translateY: heroMotion.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }]}>
        <Text style={styles.heroAvca}>AVCA</Text>
        <Text style={styles.heroBox}>BOX CRICKET</Text>
        <LinearGradient colors={gradients.yellow} style={styles.ribbon} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <Text style={styles.ribbonText}>GRAND OPENING</Text>
        </LinearGradient>
        <Text style={styles.heroLine}>Book Now & Enjoy</Text>
        <Text style={styles.heroLineYellow}>Special Opening Discounts!</Text>
      </Animated.View>

      {media.length ? (
        <View style={styles.gallery}>
          <Text style={styles.galleryTitle}>From the AVCA box</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.galleryList}>
            {media.map((item) => <VenueMedia key={item.id} item={item} />)}
          </ScrollView>
        </View>
      ) : mediaError ? (
        <Text style={styles.galleryError}>Venue media could not be loaded: {mediaError}</Text>
      ) : null}

      {/* Offers */}
      <View style={styles.offers}>
        <LinearGradient colors={gradients.red} style={[styles.offerCard, styles.offerRed]}>
          <Text style={styles.offerBig}>20%</Text>
          <Text style={styles.offerOff}>OFF</Text>
          <Text style={styles.offerSmall}>for First-Time Bookings</Text>
          {isFirst ? (
            <View style={styles.eligible}>
              <Ionicons name="checkmark-circle" size={13} color={colors.navyDeep} />
              <Text style={styles.eligibleText}>You're eligible</Text>
            </View>
          ) : null}
        </LinearGradient>
        <View style={[styles.offerCard, styles.offerNavy]}>
          <Text style={styles.offerSmallTop}>Book 2 Hours & Get</Text>
          <Text style={styles.offerYellow} numberOfLines={1} adjustsFontSizeToFit>30 Minutes</Text>
          <Text style={styles.offerFree}>FREE!</Text>
        </View>
      </View>

      <Button title="Book your slot now" icon="calendar" onPress={() => navigation.navigate('Book')} style={{ marginTop: 18 }} />

      {/* Features */}
      <View style={styles.features}>
        {data.features.map((f) => (
          <View key={f.icon} style={styles.feature}>
            <View style={styles.featureIcon}>
              <Ionicons name={f.icon} size={22} color={colors.yellow} />
            </View>
            <Text style={styles.featureText}>{f.text}</Text>
          </View>
        ))}
      </View>

      {/* Info */}
      <View style={styles.infoCard}>
        <Pressable style={styles.infoRow} onPress={openMaps} accessibilityRole="link">
          <Ionicons name="location" size={26} color={colors.yellow} />
          <View style={{ flex: 1 }}>
            <Text style={styles.infoLabel}>Location</Text>
            <Text style={styles.infoValue}>{data.venue.address}</Text>
          </View>
          <Ionicons name="navigate-outline" size={20} color={colors.textMuted} />
        </Pressable>
        <View style={styles.divider} />
        <View style={styles.infoRow}>
          <Ionicons name="time" size={26} color={colors.yellow} />
          <View style={{ flex: 1 }}>
            <Text style={styles.infoLabel}>Open daily</Text>
            <Text style={styles.infoValue}>
              {data.pricing.openLabel} – {data.pricing.closeLabel}
              {data.pricing.hourlyRate ? `  ·  ₹${data.pricing.hourlyRate}/hr` : ''}
            </Text>
          </View>
        </View>
        <View style={styles.divider} />
        <Text style={[styles.infoLabel, { marginBottom: 10 }]}>Call for bookings</Text>
        <View style={styles.callRow}>
          {data.venue.phones.map((p) => (
            <Pressable key={p} style={styles.callBtn} onPress={() => Linking.openURL(`tel:+91${p}`)} accessibilityRole="button">
              <Ionicons name="call" size={18} color={colors.navyDeep} />
              <Text style={styles.callText}>{p}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Text style={styles.tagline}>AVCA – Play. Compete. Celebrate!</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  headerLogo: { width: 52, height: 52 },
  hello: { color: colors.white, fontSize: 20, fontWeight: '800' },
  helloSub: { color: colors.textMuted, marginTop: 2 },

  hero: { alignItems: 'center', paddingVertical: 6 },
  gallery: { marginTop: 22 },
  galleryTitle: { ...display, color: colors.yellow, fontSize: 18, marginBottom: 10 },
  galleryList: { gap: 12, paddingRight: 6 },
  mediaCard: { width: 240, overflow: 'hidden', borderRadius: 16, backgroundColor: colors.navyCard, borderWidth: 1, borderColor: colors.navyBorder },
  mediaImage: { width: '100%', height: 150, backgroundColor: colors.navyDeep },
  mediaVideo: { width: '100%', height: 150, backgroundColor: colors.navyDeep },
  mediaTitle: { color: colors.white, fontWeight: '700', padding: 10 },
  galleryError: { color: colors.error, marginTop: 14, fontSize: 13 },
  heroAvca: { ...display, color: colors.white, fontSize: 46, lineHeight: 50 },
  heroBox: { ...display, color: colors.yellow, fontSize: 40, lineHeight: 44, transform: [{ rotate: '-2deg' }] },
  ribbon: { paddingHorizontal: 22, paddingVertical: 6, marginTop: 10, borderRadius: 6, transform: [{ rotate: '-2deg' }] },
  ribbonText: { ...display, color: colors.navyDeep, fontSize: 22 },
  heroLine: { color: colors.white, fontSize: 19, fontWeight: '800', fontStyle: 'italic', marginTop: 12 },
  heroLineYellow: { color: colors.yellow, fontSize: 19, fontWeight: '800', fontStyle: 'italic' },

  offers: { flexDirection: 'row', gap: 12, marginTop: 20 },
  offerCard: { flex: 1, borderRadius: 18, padding: 14, alignItems: 'center', justifyContent: 'center', minHeight: 150 },
  offerRed: { transform: [{ rotate: '-2deg' }] },
  offerNavy: { backgroundColor: colors.navyCard, borderWidth: 1.5, borderColor: colors.yellow },
  offerBig: { ...display, color: colors.white, fontSize: 46, lineHeight: 50 },
  offerOff: { ...display, color: colors.yellow, fontSize: 26, lineHeight: 28 },
  offerSmall: { color: colors.white, fontWeight: '800', fontStyle: 'italic', textAlign: 'center', marginTop: 4 },
  offerSmallTop: { color: colors.white, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  offerYellow: { ...display, color: colors.yellow, fontSize: 21, marginTop: 6, textAlign: 'center' },
  offerFree: { ...display, color: colors.yellow, fontSize: 38, lineHeight: 42 },
  eligible: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.yellow,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 8,
  },
  eligibleText: { color: colors.navyDeep, fontSize: 11, fontWeight: '800' },

  features: { marginTop: 24, gap: 12 },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(18, 40, 95, 0.6)',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  featureIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.navyDeep,
  },
  featureText: { color: colors.white, flex: 1, fontWeight: '600', lineHeight: 20 },

  infoCard: {
    marginTop: 22,
    backgroundColor: colors.navyCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  infoLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  infoValue: { color: colors.white, fontSize: 15, fontWeight: '700', marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.navyBorder, marginVertical: 14 },
  callRow: { flexDirection: 'row', gap: 10 },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.yellow,
    borderRadius: 12,
    paddingVertical: 12,
  },
  callText: { color: colors.navyDeep, fontWeight: '900', fontSize: 15 },
  tagline: { ...display, color: colors.yellow, fontSize: 20, textAlign: 'center', marginTop: 26, textTransform: 'none' },
});

function VenueMedia({ item }) {
  return item.resource_type === 'video' ? <VenueVideo item={item} /> : (
    <View style={styles.mediaCard}>
      <Image source={{ uri: item.url }} style={styles.mediaImage} resizeMode="cover" />
      <Text style={styles.mediaTitle} numberOfLines={2}>{item.title}</Text>
    </View>
  );
}

function VenueVideo({ item }) {
  const player = useVideoPlayer(item.url, (instance) => {
    instance.loop = false;
    instance.muted = true;
  });
  return (
    <View style={styles.mediaCard}>
      <VideoView player={player} style={styles.mediaVideo} contentFit="cover" nativeControls />
      <Text style={styles.mediaTitle} numberOfLines={2}>{item.title}</Text>
    </View>
  );
}
