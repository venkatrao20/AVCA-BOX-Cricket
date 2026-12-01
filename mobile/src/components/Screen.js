import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { gradients } from '../theme';

/** Navy stadium gradient background used on every screen. */
export default function Screen({ children, scroll = true, contentStyle, refreshControl, edges = ['top'] }) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: edges.includes('top') ? insets.top + 12 : 12,
    paddingBottom: edges.includes('bottom') ? insets.bottom + 24 : 24,
  };

  return (
    <LinearGradient colors={gradients.screen} style={styles.flex}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top : 0}
      >
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.content, padding, contentStyle]}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
            refreshControl={refreshControl}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.content, padding, contentStyle]}>{children}</View>
        )}
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 18, flexGrow: 1 },
});
