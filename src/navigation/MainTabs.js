import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { WorkoutNavigator } from './WorkoutNavigator';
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
          const icons = {
            Workout: focused ? 'barbell' : 'barbell-outline',
            Diet: focused ? 'restaurant' : 'restaurant-outline',
            Trainer: focused ? 'chatbubble-ellipses' : 'chatbubble-ellipses-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] ?? 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Workout" options={{ title: strings.tabs.workout }}>
        {() => <WorkoutNavigator />}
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
