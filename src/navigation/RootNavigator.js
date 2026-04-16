import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { MainTabs } from './MainTabs';
import { LoginScreen } from '../screens/LoginScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';

const Stack = createNativeStackNavigator();

export function RootNavigator({ isLoggedIn, onLogin, onLogout }) {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        {isLoggedIn ? (
          <Stack.Screen name="MainTabs" options={{ headerShown: false }}>
            {() => <MainTabs onLogout={onLogout} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Welcome" options={{ headerShown: false }}>
              {(props) => <WelcomeScreen {...props} />}
            </Stack.Screen>
            <Stack.Screen name="Onboarding" options={{ headerShown: false }}>
              {() => <LoginScreen onLogin={onLogin} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
