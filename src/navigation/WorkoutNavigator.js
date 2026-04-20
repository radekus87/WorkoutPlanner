import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HomeScreen } from '../screens/HomeScreen';
import { WorkoutSessionScreen } from '../screens/WorkoutSessionScreen';

const Stack = createNativeStackNavigator();

export function WorkoutNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="WorkoutCalendar" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="WorkoutSession"
        component={WorkoutSessionScreen}
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}
