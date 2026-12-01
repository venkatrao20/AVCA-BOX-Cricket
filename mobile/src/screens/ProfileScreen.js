import { useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import TextField from '../components/TextField';
import Button from '../components/Button';
import Chip from '../components/Chip';
import { logo } from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import { cleanPhone, stripEmpty, validateName, validatePassword, validatePhone } from '../utils/validation';
import { ROLE_LABELS } from '../utils/format';
import * as ImagePicker from 'expo-image-picker';
import { colors, display } from '../theme';

export default function ProfileScreen({ navigation }) {
  const { user, stats, setUser, logout } = useAuth();
  const [mode, setMode] = useState(null); // null | 'edit' | 'password'
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  if (!user) {
    return (
      <Screen>
        <View style={styles.guest}>
          <Ionicons name="person-circle-outline" size={82} color={colors.yellow} />
          <Text style={styles.name}>Welcome to AVCA</Text>
          <Text style={styles.guestText}>Create an account to book slots, save your profile and manage your matches.</Text>
          <Button title="Log in" icon="log-in-outline" onPress={() => navigation.getParent()?.getParent()?.navigate('Login', { returnTo: 'Profile' })} style={{ marginTop: 20, alignSelf: 'stretch' }} />
          <Button title="Create account" icon="person-add-outline" variant="outline" onPress={() => navigation.getParent()?.getParent()?.navigate('Register', { returnTo: 'Profile' })} style={{ marginTop: 10, alignSelf: 'stretch' }} />
        </View>
      </Screen>
    );
  }

  const updateAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Photo permission needed', 'Allow photo-library access to choose a profile picture.');
        return;
      }
      const selection = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      const image = selection.assets?.[0];
      if (selection.canceled || !image) return;
      if (image.fileSize && image.fileSize > 10 * 1024 * 1024) {
        Alert.alert('Image too large', 'Choose an image smaller than 10 MB.');
        return;
      }

      setUploadingAvatar(true);
      const uploaded = await api.uploadAsset(image.uri, 'avatar', 'image', image.mimeType);
      const result = await api.updateAvatar(uploaded.url);
      setUser(result.user);
    } catch (err) {
      Alert.alert('Could not update photo', err.message);
    } finally {
      setUploadingAvatar(false);
    }
  };

  const initials = user.fullName
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const onLogout = () =>
    Alert.alert('Log out?', 'You will need to log in again to book slots.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: logout },
    ]);

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={updateAvatar} disabled={uploadingAvatar} style={styles.avatar}>
          {user.avatarUrl ? <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} /> : <Text style={styles.initials}>{initials}</Text>}
          {uploadingAvatar ? <ActivityIndicator color={colors.navyDeep} style={StyleSheet.absoluteFill} /> : null}
        </Pressable>
        <Pressable onPress={updateAvatar} disabled={uploadingAvatar}>
          <Text style={styles.changePhoto}>{uploadingAvatar ? 'Uploading photo…' : 'Change profile photo'}</Text>
        </Pressable>
        <Text style={styles.name}>{user.fullName}</Text>
        <View style={styles.roleBadge}>
          <Ionicons name="baseball" size={14} color={colors.navyDeep} />
          <Text style={styles.roleText}>{ROLE_LABELS[user.playerRole]}</Text>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat value={stats?.totalBookings ?? '–'} label="Bookings" />
        <Stat value={stats ? `${Math.round((stats.totalMinutes / 60) * 10) / 10}` : '–'} label="Hours played" />
        <Stat value={stats?.isFirstBooking ? '20%' : '✓'} label={stats?.isFirstBooking ? 'Offer waiting' : 'Member'} />
      </View>

      {mode === 'edit' ? (
        <EditProfile user={user} onDone={(u) => { if (u) setUser(u); setMode(null); }} />
      ) : mode === 'password' ? (
        <ChangePassword onDone={() => setMode(null)} />
      ) : (
        <>
          <View style={styles.card}>
            <Info icon="mail" label="Email" value={user.email} />
            <Info icon="call" label="Mobile" value={`+91 ${user.phone}`} />
            <Info icon="calendar" label="Member since" value={new Date(user.createdAt).toDateString().slice(4)} last />
          </View>
          <Button title="Edit profile" icon="create-outline" variant="outline" onPress={() => setMode('edit')} style={{ marginTop: 16 }} />
          <Button title="Change password" icon="key-outline" variant="outline" onPress={() => setMode('password')} style={{ marginTop: 12 }} />
          {user.role === 'admin' ? <Button title="Admin dashboard" icon="shield-checkmark-outline" onPress={() => navigation.getParent()?.getParent()?.navigate('Admin')} style={{ marginTop: 12 }} /> : null}
          <Button title="Log out" icon="log-out-outline" variant="danger" onPress={onLogout} style={{ marginTop: 12 }} />
        </>
      )}

      <View style={styles.footer}>
        <Image source={logo} style={{ width: 44, height: 44 }} />
        <Text style={styles.footerText}>AVCA Cricket Academy · Trust The Process</Text>
      </View>
    </Screen>
  );
}

function EditProfile({ user, onDone }) {
  const [form, setForm] = useState({ fullName: user.fullName, phone: user.phone, playerRole: user.playerRole });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const found = stripEmpty({ fullName: validateName(form.fullName), phone: validatePhone(form.phone) });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await api.updateProfile({ fullName: form.fullName.trim(), phone: cleanPhone(form.phone), playerRole: form.playerRole });
      Alert.alert('Saved', res.message);
      onDone(res.user);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Edit profile</Text>
      <TextField label="Full name" icon="person-outline" value={form.fullName} maxLength={60}
        onChangeText={(v) => { setForm({ ...form, fullName: v }); setErrors({ ...errors, fullName: undefined }); }} error={errors.fullName} />
      <TextField label="Mobile number" icon="call-outline" keyboardType="phone-pad" value={form.phone} maxLength={14}
        onChangeText={(v) => { setForm({ ...form, phone: v }); setErrors({ ...errors, phone: undefined }); }} error={errors.phone} />
      <Text style={styles.label}>Playing role</Text>
      <View style={styles.roles}>
        {Object.entries(ROLE_LABELS).map(([value, label]) => (
          <Chip key={value} label={label} selected={form.playerRole === value} onPress={() => setForm({ ...form, playerRole: value })} style={{ paddingVertical: 8 }} />
        ))}
      </View>
      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      <Button title="Save changes" onPress={save} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={() => onDone(null)} style={{ marginTop: 4 }} />
    </View>
  );
}

function ChangePassword({ onDone }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key) => (v) => {
    setForm({ ...form, [key]: v });
    setErrors({ ...errors, [key]: undefined });
  };

  const save = async () => {
    const found = stripEmpty({
      currentPassword: form.currentPassword ? null : 'Current password is required',
      newPassword:
        validatePassword(form.newPassword, 'New password') ||
        (form.newPassword === form.currentPassword ? 'New password must be different' : null),
      confirm: form.confirm !== form.newPassword ? 'Passwords do not match' : null,
    });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      const res = await api.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      Alert.alert('Done', res.message);
      onDone();
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Change password</Text>
      <TextField label="Current password" icon="lock-closed-outline" secure value={form.currentPassword} onChangeText={set('currentPassword')} error={errors.currentPassword} />
      <TextField label="New password" icon="key-outline" secure value={form.newPassword} onChangeText={set('newPassword')} error={errors.newPassword}
        helper="8+ chars with uppercase, lowercase, number & special character" />
      <TextField label="Confirm new password" icon="shield-checkmark-outline" secure value={form.confirm} onChangeText={set('confirm')} error={errors.confirm} />
      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      <Button title="Update password" onPress={save} loading={saving} />
      <Button title="Cancel" variant="ghost" onPress={onDone} style={{ marginTop: 4 }} />
    </View>
  );
}

function Stat({ value, label }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Info({ icon, label, value, last }) {
  return (
    <View style={[styles.info, !last && styles.infoBorder]}>
      <Ionicons name={icon} size={20} color={colors.yellow} />
      <View style={{ flex: 1 }}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: 8 },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.navyBorder,
  },
  avatarImage: { width: '100%', height: '100%', borderRadius: 46 },
  changePhoto: { color: colors.yellow, fontWeight: '700', marginTop: 8 },
  initials: { ...display, color: colors.navyDeep, fontSize: 34 },
  name: { color: colors.white, fontSize: 24, fontWeight: '900', marginTop: 12 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.yellow,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    marginTop: 8,
  },
  roleText: { color: colors.navyDeep, fontWeight: '800', fontSize: 13 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 22 },
  stat: {
    flex: 1,
    backgroundColor: colors.navyCard,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  statValue: { ...display, color: colors.yellow, fontSize: 24 },
  statLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700', marginTop: 2 },
  card: {
    marginTop: 18,
    backgroundColor: colors.navyCard,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  cardTitle: { color: colors.white, fontSize: 20, fontWeight: '800', marginBottom: 14 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12 },
  infoBorder: { borderBottomWidth: 1, borderBottomColor: colors.navyBorder },
  infoLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  infoValue: { color: colors.white, fontSize: 15, fontWeight: '700', marginTop: 2 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '700', marginBottom: 8 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  formError: { color: colors.error, textAlign: 'center', marginBottom: 10 },
  footer: { alignItems: 'center', marginTop: 30, gap: 8 },
  footerText: { color: colors.textMuted, fontSize: 12 },
  guest: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  guestText: { color: colors.textMuted, textAlign: 'center', lineHeight: 21, marginTop: 8 },
});
