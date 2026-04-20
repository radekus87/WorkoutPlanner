import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { DietScreen } from '../screens/DietScreen';
import { TrainerScreen } from '../screens/TrainerScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import strings from '../localization/strings';

const Tab = createBottomTabNavigator();

export function MainTabs({ onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          borderTopColor: '#e2e8f0',
          backgroundColor: '#fff',
        },
        tabBarIcon: ({ color, size, focused }) => {
          if (route.name === 'Workout') {
            return (
              <Ionicons
                name={focused ? 'barbell' : 'barbell-outline'}
                size={size}
                color={color}
              />
            );
          }

          if (route.name === 'Diet') {
            return (
              <Ionicons
                name={focused ? 'restaurant' : 'restaurant-outline'}
                size={size}
                color={color}
              />
            );
          }

          if (route.name === 'Trainer') {
            return (
              <Ionicons
                name={focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline'}
                size={size}
                color={color}
              />
            );
          }

          return (
            <Ionicons
              name={focused ? 'person' : 'person-outline'}
              size={size}
              color={color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Workout" options={{ title: strings.tabs.workout }}>
        {() => <HomeScreen />}
      </Tab.Screen>
      <Tab.Screen name="Diet" options={{ title: strings.tabs.diet }}>
        {() => <DietScreen />}
      </Tab.Screen>
      <Tab.Screen name="Trainer" options={{ title: strings.tabs.trainer }}>
        {() => <TrainerScreen />}
      </Tab.Screen>
      <Tab.Screen name="Profile" options={{ title: strings.tabs.profile }}>
        {() => <ProfileScreen onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
