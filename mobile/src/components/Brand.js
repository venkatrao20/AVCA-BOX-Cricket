import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, display } from '../theme';

export const logo = require('../../assets/logo.png');

/** Logo + "AVCA BOX CRICKET" wordmark, styled like the poster header. */
export default function Brand({ size = 110, subtitle }) {
  return (
    <View style={styles.wrap}>
      <View style={[styles.ring, { width: size + 10, height: size + 10, borderRadius: (size + 10) / 2 }]}>
        <Image source={logo} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="AVCA Cricket Academy logo" />
      </View>
      <Text style={styles.avca}>AVCA</Text>
      <Text style={styles.box}>BOX CRICKET</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  ring: {
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.yellow,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 10,
  },
  avca: { ...display, color: colors.white, fontSize: 38, marginTop: 14, lineHeight: 42 },
  box: { ...display, color: colors.yellow, fontSize: 30, lineHeight: 34, marginTop: -2 },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 8, textAlign: 'center' },
});
