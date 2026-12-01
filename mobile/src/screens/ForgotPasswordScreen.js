import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Screen from '../components/Screen';
import TextField from '../components/TextField';
import Button from '../components/Button';
import { api } from '../api/client';
import { colors, display } from '../theme';
import { validateEmail, validatePassword } from '../utils/validation';

export default function ForgotPasswordScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [resetting, setResetting] = useState(false);

  const sendCode = async () => {
    const invalidEmail = validateEmail(email);
    if (invalidEmail) {
      setError(invalidEmail);
      return;
    }
    setSending(true);
    setError('');
    try {
      const result = await api.requestPasswordReset(email.trim().toLowerCase());
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const reset = async () => {
    const invalidPassword = validatePassword(password, 'New password');
    if (!/^[a-f\d]{64}$/i.test(token.trim()) || invalidPassword) {
      setError(!/^[a-f\d]{64}$/i.test(token.trim()) ? 'Paste the 64-character reset code from the email.' : invalidPassword);
      return;
    }
    setResetting(true);
    setError('');
    try {
      const result = await api.resetPassword({ token: token.trim(), newPassword: password });
      setMessage(result.message);
      setTimeout(() => navigation.navigate('Login'), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Reset your password</Text>
        <Text style={styles.subtitle}>We’ll email a one-time reset code if the address is registered.</Text>
        <TextField
          label="Account email"
          icon="mail-outline"
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />
        <Button title="Email reset code" icon="mail" onPress={sendCode} loading={sending} />
        <TextField
          label="Reset code"
          icon="key-outline"
          placeholder="Paste the code from your email"
          autoCapitalize="none"
          autoCorrect={false}
          value={token}
          onChangeText={setToken}
          style={{ marginTop: 22 }}
        />
        <TextField
          label="New password"
          icon="lock-closed-outline"
          placeholder="Create a strong password"
          secure
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
          helper="8+ characters with uppercase, lowercase, a number and a symbol"
        />
        <Button title="Set new password" icon="checkmark" onPress={reset} loading={resetting} />
        {message ? <Text style={styles.message}>{message}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Text onPress={() => navigation.goBack()} style={styles.back}>Back to login</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { justifyContent: 'center' },
  card: { backgroundColor: colors.navyCard, borderRadius: 22, padding: 20, borderWidth: 1, borderColor: colors.navyBorder },
  title: { ...display, color: colors.white, fontSize: 24 },
  subtitle: { color: colors.textMuted, marginTop: 8, marginBottom: 18, lineHeight: 20 },
  message: { color: colors.green, textAlign: 'center', marginTop: 12 },
  error: { color: colors.error, textAlign: 'center', marginTop: 12 },
  back: { color: colors.yellow, fontWeight: '800', textAlign: 'center', padding: 16 },
});
