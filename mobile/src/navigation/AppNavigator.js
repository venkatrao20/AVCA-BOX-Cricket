import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { logo } from '../components/Brand';
import { colors } from '../theme';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import BookScreen from '../screens/BookScreen';
import BookingsScreen from '../screens/BookingsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import BookingSuccessScreen from '../screens/BookingSuccessScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import AdminScreen from '../screens/AdminScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.navyDeep, card: colors.navyDeep, primary: colors.yellow },
};

const TAB_ICONS = {
  Home: 'home',
  Book: 'calendar',
  Bookings: 'receipt',
  Profile: 'person',
};

function MainTabs() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.yellow,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11.5 },
        tabBarStyle: {
          backgroundColor: colors.navyDeep,
          borderTopColor: colors.navyBorder,
          height: 62 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom + 6,
        },
        tabBarIcon: ({ color, focused, size }) => (
          <Ionicons name={focused ? TAB_ICONS[route.name] : `${TAB_ICONS[route.name]}-outline`} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Book" component={BookScreen} options={{ title: 'Book Slot' }} />
      <Tab.Screen name="Bookings" component={BookingsScreen} options={{ title: 'My Bookings' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { booting } = useAuth();

  if (booting) {
    return (
      <View style={styles.splash}>
        <Image source={logo} style={styles.splashLogo} />
        <ActivityIndicator color={colors.yellow} size="large" style={{ marginTop: 28 }} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Admin" component={AdminScreen} options={{ animation: 'slide_from_right' }} />
        <Stack.Screen
          name="BookingSuccess"
          component={BookingSuccessScreen}
          options={{ animation: 'fade_from_bottom', gestureEnabled: false }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: colors.navyDeep, alignItems: 'center', justifyContent: 'center' },
  splashLogo: { width: 180, height: 180 },
});
