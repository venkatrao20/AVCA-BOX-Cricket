import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Screen from '../components/Screen';
import Brand from '../components/Brand';
import TextField from '../components/TextField';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { validateIdentifier, validateLogin } from '../utils/validation';
import { colors } from '../theme';

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const passwordRef = useRef(null);
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (key) => (value) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    setFormError('');
  };

  const onSubmit = async () => {
    const found = validateLogin(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      await login(form.identifier.trim(), form.password);
    } catch (err) {
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      <Brand size={120} subtitle="Play. Compete. Celebrate!" />

      <View style={styles.card}>
        <Text style={styles.title}>Welcome back, player</Text>
        <Text style={styles.subtitle}>Log in to book your box cricket slot</Text>

        <TextField
          label="Email or mobile number"
          icon="person-outline"
          placeholder="you@example.com or 98765 43210"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          autoComplete="username"
          returnKeyType="next"
          value={form.identifier}
          onChangeText={update('identifier')}
          onBlur={() => form.identifier && setErrors((e) => ({ ...e, identifier: validateIdentifier(form.identifier) }))}
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={errors.identifier}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          icon="lock-closed-outline"
          placeholder="Your password"
          secure
          autoComplete="current-password"
          returnKeyType="go"
          value={form.password}
          onChangeText={update('password')}
          onSubmitEditing={onSubmit}
          error={errors.password}
        />

        {formError ? <Text style={styles.formError}>{formError}</Text> : null}

        <Button title="Log in" icon="log-in-outline" onPress={onSubmit} loading={loading} style={{ marginTop: 6 }} />
      </View>

      <Pressable onPress={() => navigation.navigate('Register')} style={styles.switch} hitSlop={8}>
        <Text style={styles.switchText}>
          New to AVCA? <Text style={styles.switchLink}>Create a player account</Text>
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  card: {
    marginTop: 28,
    backgroundColor: 'rgba(18, 40, 95, 0.75)',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.navyBorder,
  },
  title: { color: colors.white, fontSize: 22, fontWeight: '800' },
  subtitle: { color: colors.textMuted, marginTop: 4, marginBottom: 20 },
  formError: {
    color: colors.error,
    backgroundColor: 'rgba(255,107,107,0.1)',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    textAlign: 'center',
  },
  switch: { marginTop: 22, alignItems: 'center' },
  switchText: { color: colors.textMuted, fontSize: 15 },
  switchLink: { color: colors.yellow, fontWeight: '800' },
});
