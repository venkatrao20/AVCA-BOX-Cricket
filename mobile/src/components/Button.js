import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, display, gradients, radius } from '../theme';

/** variant: 'primary' (yellow) | 'outline' | 'danger' | 'ghost' */
export default function Button({ title, onPress, loading, disabled, variant = 'primary', icon, style }) {
  const isDisabled = disabled || loading;
  const textColor = variant === 'primary' ? colors.navyDeep : variant === 'danger' ? colors.white : colors.yellow;

  const content = (
    <View style={styles.inner}>
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={textColor} style={{ marginRight: 8 }} /> : null}
          <Text style={[styles.text, { color: textColor }]}>{title}</Text>
        </>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        variant === 'outline' && styles.outline,
        variant === 'ghost' && styles.ghost,
        { opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        style,
      ]}
    >
      {variant === 'primary' || variant === 'danger' ? (
        <LinearGradient
          colors={variant === 'primary' ? gradients.yellow : gradients.red}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      ) : (
        content
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, overflow: 'hidden', minHeight: 54 },
  gradient: { flex: 1, justifyContent: 'center' },
  inner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, minHeight: 54 },
  outline: { borderWidth: 2, borderColor: colors.yellow, justifyContent: 'center' },
  ghost: { justifyContent: 'center' },
  text: { ...display, fontSize: 17 },
});
