import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius } from '../theme';

export default function Chip({ label, sublabel, selected, disabled, onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        disabled && styles.disabled,
        pressed && !selected && { opacity: 0.8 },
        style,
      ]}
    >
      <Text style={[styles.label, selected && styles.labelSelected, disabled && styles.labelDisabled]}>{label}</Text>
      {sublabel ? (
        <Text style={[styles.sub, selected && styles.labelSelected, disabled && styles.labelDisabled]}>{sublabel}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderWidth: 1.5,
    borderColor: colors.navyBorder,
    backgroundColor: colors.navyCard,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.yellow, borderColor: colors.yellow },
  disabled: { backgroundColor: 'transparent', borderColor: '#1A2D5E', borderStyle: 'dashed' },
  label: { color: colors.white, fontWeight: '800', fontSize: 14 },
  sub: { color: colors.textMuted, fontSize: 11, marginTop: 2, fontWeight: '600' },
  labelSelected: { color: colors.navyDeep },
  labelDisabled: { color: '#4A5C8E', textDecorationLine: 'line-through' },
});
