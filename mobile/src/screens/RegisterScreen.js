import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Screen from '../components/Screen';
import Brand from '../components/Brand';
import TextField from '../components/TextField';
import Button from '../components/Button';
import Chip from '../components/Chip';
import { useAuth } from '../context/AuthContext';
import {
  cleanPhone,
  passwordChecks,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateRegister,
} from '../utils/validation';
import { ROLE_LABELS } from '../utils/format';
import { colors } from '../theme';

const FIELD_VALIDATORS = {
  fullName: validateName,
  email: validateEmail,
  phone: validatePhone,
  password: validatePassword,
};

export default function RegisterScreen({ navigation, route }) {
  const { register } = useAuth();
  const refs = { email: useRef(null), phone: useRef(null), password: useRef(null), confirm: useRef(null) };
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    playerRole: 'all_rounder',
    acceptTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setFormError('');
  };

  // Validate a single field when the user leaves it
  const blur = (key) => () => {
    if (!form[key]) return;
    if (key === 'confirmPassword') {
      setErrors((e) => ({ ...e, confirmPassword: form.confirmPassword !== form.password ? 'Passwords do not match' : undefined }));
    } else {
      setErrors((e) => ({ ...e, [key]: FIELD_VALIDATORS[key](form[key]) || undefined }));
    }
  };

  const onSubmit = async () => {
    const found = validateRegister(form);
    setErrors(found);
    if (Object.keys(found).length) {
      setFormError('Please fix the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: cleanPhone(form.phone),
        password: form.password,
        confirmPassword: form.confirmPassword,
        playerRole: form.playerRole,
      });
      navigation.popToTop();
    } catch (err) {
      setErrors(err.fieldErrors || {}); // server-side validation errors show on the fields
      setFormError(err.message);
      setLoading(false);
    }
  };

  const checks = passwordChecks(form.password);

  return (
    <Screen edges={['top', 'bottom']}>
      <Pressable onPress={() => navigation.goBack()} style={styles.back} hitSlop={10} accessibilityLabel="Back">
        <Ionicons name="arrow-back" size={24} color={colors.white} />
      </Pressable>

      <Brand size={84} />

      <View style={styles.offerBanner}>
        <Ionicons name="gift" size={20} color={colors.navyDeep} />
        <Text style={styles.offerText}>Sign up today and get 20% OFF your first booking!</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.title}>Create player account</Text>

        <TextField
          label="Full name"
          icon="person-outline"
          placeholder="e.g. Virat Sharma"
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="next"
          maxLength={60}
          value={form.fullName}
          onChangeText={update('fullName')}
          onBlur={blur('fullName')}
          onSubmitEditing={() => refs.email.current?.focus()}
          error={errors.fullName}
        />
        <TextField
          ref={refs.email}
          label="Email"
          icon="mail-outline"
          placeholder="you@example.com"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="email"
          returnKeyType="next"
          maxLength={120}
          value={form.email}
          onChangeText={update('email')}
          onBlur={blur('email')}
          onSubmitEditing={() => refs.phone.current?.focus()}
          error={errors.email}
        />
        <TextField
          ref={refs.phone}
          label="Mobile number"
          icon="call-outline"
          placeholder="10-digit mobile number"
          keyboardType="phone-pad"
          autoComplete="tel"
          returnKeyType="next"
          maxLength={14}
          value={form.phone}
          onChangeText={update('phone')}
          onBlur={blur('phone')}
          onSubmitEditing={() => refs.password.current?.focus()}
          error={errors.phone}
        />

        <Text style={styles.label}>Playing role</Text>
        <View style={styles.roles}>
          {Object.entries(ROLE_LABELS).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              selected={form.playerRole === value}
              onPress={() => update('playerRole')(value)}
              style={styles.roleChip}
            />
          ))}
        </View>

        <TextField
          ref={refs.password}
          label="Password"
          icon="lock-closed-outline"
          placeholder="Create a strong password"
          secure
          autoComplete="new-password"
          returnKeyType="next"
          maxLength={64}
          value={form.password}
          onChangeText={update('password')}
          onBlur={blur('password')}
          onSubmitEditing={() => refs.confirm.current?.focus()}
          error={errors.password}
        />
        {form.password ? (
          <View style={styles.checks}>
            {checks.map((c) => (
              <View key={c.label} style={styles.check}>
                <Ionicons name={c.ok ? 'checkmark-circle' : 'ellipse-outline'} size={14} color={c.ok ? colors.green : colors.textMuted} />
                <Text style={[styles.checkText, c.ok && { color: colors.green }]}>{c.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <TextField
          ref={refs.confirm}
          label="Confirm password"
          icon="shield-checkmark-outline"
          placeholder="Re-enter password"
          secure
          autoComplete="new-password"
          returnKeyType="done"
          maxLength={64}
          value={form.confirmPassword}
          onChangeText={update('confirmPassword')}
          onBlur={blur('confirmPassword')}
          error={errors.confirmPassword}
        />

        <Pressable style={styles.terms} onPress={() => update('acceptTerms')(!form.acceptTerms)} accessibilityRole="checkbox" accessibilityState={{ checked: form.acceptTerms }}>
          <Ionicons
            name={form.acceptTerms ? 'checkbox' : 'square-outline'}
            size={22}
            color={errors.terms ? colors.error : form.acceptTerms ? colors.yellow : colors.textMuted}
          />
          <Text style={styles.termsText}>I agree to follow the AVCA venue rules and play fair.</Text>
        </Pressable>
        {errors.terms ? <Text style={styles.termsError}>{errors.terms}</Text> : null}

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <Button title="Create account" icon="person-add-outline" onPress={onSubmit} loading={loading} style={{ marginTop: 8 }} />
      </View>

      <Pressable onPress={() => navigation.navigate('Login', { returnTo: route.params?.returnTo })} style={styles.switch} hitSlop={8}>
        <Text style={styles.switchText}>
          Already registered? <Text style={styles.switchLink}>Log in</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: { width: 40, height: 40, justifyContent: 'center' },
  offerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.yellow,
    borderRadius: 12,
    padding: 12,
    marginTop: 18,
    transform: [{ rotate: '-1deg' }],
  },
  offerText: { color: colors.navyDeep, fontWeight: '800', flex: 1 },
  card: {
    marginTop: 18,
    backgroundColor: 'rgba(18, 40, 95, 0.75)',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  title: { color: colors.white, fontSize: 22, fontWeight: '800', marginBottom: 18 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '700', marginBottom: 8, letterSpacing: 0.4 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  roleChip: { paddingVertical: 8, paddingHorizontal: 12 },
  checks: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: -6, marginBottom: 14 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  checkText: { color: colors.textMuted, fontSize: 12 },
  terms: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  termsText: { color: colors.textMuted, flex: 1, fontSize: 13.5 },
  termsError: { color: colors.error, fontSize: 12.5, marginTop: 6 },
  formError: {
    color: colors.error,
    backgroundColor: 'rgba(255,107,107,0.1)',
    padding: 10,
    borderRadius: 10,
    marginTop: 12,
    textAlign: 'center',
  },
  switch: { marginTop: 22, alignItems: 'center' },
  switchText: { color: colors.textMuted, fontSize: 15 },
  switchLink: { color: colors.yellow, fontWeight: '800' },
});
