import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import Screen from '../components/Screen';
import Button from '../components/Button';
import TextField from '../components/TextField';
import Chip from '../components/Chip';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { durationLabel, GROUP_LABELS, prettyDate, rupees } from '../utils/format';
import { colors, display } from '../theme';

export default function AdminScreen({ navigation }) {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [media, setMedia] = useState([]);
  const [title, setTitle] = useState('');
  const [resourceType, setResourceType] = useState('image');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (user?.role !== 'admin') {
      setLoading(false);
      setError('Administrator access is required.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const [bookingResponse, mediaResponse] = await Promise.all([api.adminBookings(), api.adminMedia()]);
      setBookings(bookingResponse.bookings);
      setMedia(mediaResponse.media);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const verifyPayment = async (booking, paymentStatus) => {
    setUpdating(booking.id);
    try {
      await api.updatePaymentStatus(booking.id, paymentStatus);
      await load();
    } catch (err) {
      Alert.alert('Could not update payment', err.message);
    } finally {
      setUpdating(null);
    }
  };

  const uploadMedia = async () => {
    if (!title.trim()) {
      Alert.alert('Add a title', 'Enter a short caption for this photo or video.');
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo permission needed', 'Allow library access to choose venue media.');
        return;
      }
      const selection = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: resourceType === 'video' ? ['videos'] : ['images'],
        allowsEditing: resourceType === 'image',
        quality: 0.8,
        videoMaxDuration: 90,
      });
      const asset = selection.assets?.[0];
      if (selection.canceled || !asset) return;
      const maximumSize = (resourceType === 'video' ? 75 : 10) * 1024 * 1024;
      if (asset.fileSize && asset.fileSize > maximumSize) {
        Alert.alert('File too large', `Choose a ${resourceType} smaller than ${resourceType === 'video' ? '75' : '10'} MB.`);
        return;
      }

      setUploading(true);
      const uploaded = await api.uploadAsset(asset.uri, 'venue', resourceType, asset.mimeType);
      await api.createMedia({ url: uploaded.url, resourceType: uploaded.resourceType, title: title.trim() });
      setTitle('');
      await load();
      Alert.alert('Media published', 'The item is now visible in the app gallery.');
    } catch (err) {
      Alert.alert('Upload failed', err.message);
    } finally {
      setUploading(false);
    }
  };

  const toggleMedia = async (item) => {
    setUpdating(`media-${item.id}`);
    try {
      await api.setMediaPublished(item.id, !item.is_published);
      await load();
    } catch (err) {
      Alert.alert('Could not update media', err.message);
    } finally {
      setUpdating(null);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.top}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={8} accessibilityLabel="Back">
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </Pressable>
        <Text style={styles.title}>Admin dashboard</Text>
      </View>
      {loading ? <ActivityIndicator size="large" color={colors.yellow} style={{ marginTop: 32 }} /> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!loading && !error ? (
        <>
          <Text style={styles.section}>Payment verification</Text>
          {bookings.filter((booking) => booking.paymentStatus === 'reported').length === 0 ? (
            <Text style={styles.muted}>No reported payments are waiting for review.</Text>
          ) : bookings.filter((booking) => booking.paymentStatus === 'reported').map((booking) => (
            <View key={booking.id} style={styles.card}>
              <Text style={styles.cardTitle}>{booking.customerName} · {rupees(booking.totalAmount)}</Text>
              <Text style={styles.muted}>{booking.customerEmail} · {booking.customerPhone}</Text>
              <Text style={styles.muted}>{prettyDate(booking.date)}, {booking.startLabel}–{booking.endLabel} · {booking.bookingCode}</Text>
              <Text style={styles.muted}>{durationLabel(booking.paidMinutes)} · {GROUP_LABELS[booking.groupType]} · {booking.playersCount} players</Text>
              <View style={styles.actions}>
                <Button title="Verify" icon="checkmark" onPress={() => verifyPayment(booking, 'verified')} loading={updating === booking.id} style={styles.actionButton} />
                <Button title="Reject" icon="close" variant="danger" onPress={() => verifyPayment(booking, 'rejected')} loading={updating === booking.id} style={styles.actionButton} />
              </View>
            </View>
          ))}

          <Text style={styles.section}>Venue photos and videos</Text>
          <View style={styles.card}>
            <TextField label="Caption" icon="text-outline" placeholder="e.g. Match highlights" value={title} onChangeText={setTitle} maxLength={80} />
            <Text style={styles.muted}>Images up to 10 MB; videos up to 75 MB and 90 seconds.</Text>
            <View style={styles.choices}>
              <Chip label="Photo" selected={resourceType === 'image'} onPress={() => setResourceType('image')} />
              <Chip label="Video" selected={resourceType === 'video'} onPress={() => setResourceType('video')} />
            </View>
            <Button title={uploading ? 'Uploading…' : 'Choose and publish'} icon="cloud-upload-outline" onPress={uploadMedia} loading={uploading} />
          </View>

          {media.map((item) => (
            <View key={item.id} style={styles.mediaRow}>
              {item.resource_type === 'image'
                ? <Image source={{ uri: item.url }} style={styles.thumbnail} />
                : <View style={[styles.thumbnail, styles.videoThumb]}><Ionicons name="videocam" size={28} color={colors.yellow} /></View>}
              <View style={styles.mediaInfo}>
                <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.muted}>{item.resource_type} · {item.is_published ? 'Published' : 'Hidden'}</Text>
              </View>
              <Button
                title={item.is_published ? 'Hide' : 'Publish'}
                variant="outline"
                onPress={() => toggleMedia(item)}
                loading={updating === `media-${item.id}`}
                style={styles.toggleButton}
              />
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 8 },
  title: { ...display, color: colors.white, fontSize: 24 },
  section: { ...display, color: colors.yellow, fontSize: 18, marginTop: 22, marginBottom: 10 },
  card: { backgroundColor: colors.navyCard, borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.navyBorder },
  cardTitle: { color: colors.white, fontWeight: '800', fontSize: 15 },
  muted: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  actionButton: { flex: 1 },
  choices: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  mediaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, marginBottom: 8, backgroundColor: colors.navyCard, borderRadius: 14 },
  thumbnail: { width: 52, height: 52, borderRadius: 8, backgroundColor: colors.navyDeep },
  videoThumb: { alignItems: 'center', justifyContent: 'center' },
  mediaInfo: { flex: 1 },
  toggleButton: { minHeight: 40 },
  error: { color: colors.error, marginTop: 18, textAlign: 'center' },
});
