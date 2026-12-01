import { forwardRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '../theme';

const TextField = forwardRef(function TextField(
  { label, icon, error, secure, style, onBlur, helper, ...inputProps },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const borderColor = error ? colors.error : focused ? colors.yellow : colors.navyBorder;

  return (
    <View style={[styles.wrap, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, { borderColor }]}>
        {icon ? (
          <Ionicons name={icon} size={20} color={focused ? colors.yellow : colors.textMuted} style={styles.icon} />
        ) : null}
        <TextInput
          ref={ref}
          style={styles.input}
          textAlignVertical="center"
          placeholderTextColor="#6F82B8"
          selectionColor={colors.yellow}
          secureTextEntry={secure && hidden}
          {...(secure ? { autoCapitalize: 'none', autoCorrect: false } : {})}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          accessibilityLabel={label}
          {...inputProps}
        />
        {secure ? (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityLabel="Toggle password visibility">
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={colors.error} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : helper ? (
        <Text style={styles.helper}>{helper}</Text>
      ) : null}
    </View>
  );
});

export default TextField;

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { color: colors.textMuted, fontSize: 13, fontWeight: '700', marginBottom: 6, letterSpacing: 0.4 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(6, 20, 51, 0.7)',
    borderWidth: 1.5,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, color: colors.white, fontSize: 16, paddingVertical: 12 },
  errorRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 5 },
  error: { color: colors.error, fontSize: 12.5, flex: 1 },
  helper: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
});
