import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/clerk-expo';

import { Colors, Typography } from '../lib/theme';

// Main screens
import HomeScreen          from '../screens/HomeScreen';
import TransactionsScreen  from '../screens/TransactionsScreen';
import AddTransactionScreen from '../screens/AddTransactionScreen';
import BudgetScreen        from '../screens/BudgetScreen';
import WealthScreen        from '../screens/WealthScreen';
import MoreScreen          from '../screens/MoreScreen';

// Auth
import SignInScreen  from '../screens/auth/SignInScreen';
import SignUpScreen  from '../screens/auth/SignUpScreen';

// More screens
import AccountsScreen      from '../screens/more/AccountsScreen';
import BillsScreen         from '../screens/more/BillsScreen';
import GoalsScreen         from '../screens/more/GoalsScreen';
import DebtScreen          from '../screens/more/DebtScreen';
import SubscriptionsScreen from '../screens/more/SubscriptionsScreen';
import MarketsScreen       from '../screens/more/MarketsScreen';
import ToolsScreen         from '../screens/more/ToolsScreen';
import SettingsScreen      from '../screens/more/SettingsScreen';
import InsuranceScreen     from '../screens/more/InsuranceScreen';
import DividendsScreen     from '../screens/more/DividendsScreen';
import WeddingScreen       from '../screens/more/WeddingScreen';
import TaxDocsScreen       from '../screens/more/TaxDocsScreen';
import CalendarScreen      from '../screens/more/CalendarScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TabIcon({ name, focused, label }) {
  return (
    <View style={styles.tabItem}>
      <Ionicons name={focused ? name : `${name}-outline`} size={22} color={focused ? Colors.accent : Colors.textMuted} />
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>{label}</Text>
    </View>
  );
}

function HomeStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function TransactionsStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="TransactionsMain" component={TransactionsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AddTransaction" component={AddTransactionScreen} options={{ title: 'New Transaction', presentation: 'modal' }} />
    </Stack.Navigator>
  );
}

function BudgetStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="BudgetMain" component={BudgetScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function WealthStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="WealthMain" component={WealthScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function MoreStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="MoreMain"       component={MoreScreen}          options={{ headerShown: false }} />
      <Stack.Screen name="Accounts"       component={AccountsScreen}      options={{ headerShown: false }} />
      <Stack.Screen name="Bills"          component={BillsScreen}         options={{ title: 'Bill Tracker' }} />
      <Stack.Screen name="Goals"          component={GoalsScreen}         options={{ title: 'Savings Goals' }} />
      <Stack.Screen name="Debt"           component={DebtScreen}          options={{ title: 'Debt Planner' }} />
      <Stack.Screen name="Subscriptions"  component={SubscriptionsScreen} options={{ title: 'Subscriptions' }} />
      <Stack.Screen name="Markets"        component={MarketsScreen}       options={{ title: 'Markets' }} />
      <Stack.Screen name="Tools"          component={ToolsScreen}         options={{ title: 'Financial Tools' }} />
      <Stack.Screen name="Settings"       component={SettingsScreen}      options={{ title: 'Settings' }} />
      <Stack.Screen name="Insurance"      component={InsuranceScreen}     options={{ title: 'Insurance Tracker' }} />
      <Stack.Screen name="Dividends"      component={DividendsScreen}     options={{ title: 'Dividend Tracker' }} />
      <Stack.Screen name="Wedding"        component={WeddingScreen}       options={{ title: 'Wedding Planner' }} />
      <Stack.Screen name="TaxDocs"        component={TaxDocsScreen}       options={{ title: 'Tax Documents' }} />
      <Stack.Screen name="Calendar"       component={CalendarScreen}      options={{ title: 'Financial Calendar' }} />
    </Stack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarStyle: styles.tabBar, tabBarShowLabel: false }}>
      <Tab.Screen name="Home"         component={HomeStack}         options={{ tabBarIcon: ({ focused }) => <TabIcon name="home"       focused={focused} label="Home"     /> }} />
      <Tab.Screen name="Transactions" component={TransactionsStack} options={{ tabBarIcon: ({ focused }) => <TabIcon name="list"       focused={focused} label="Activity"  /> }} />
      <Tab.Screen name="Budget"       component={BudgetStack}       options={{ tabBarIcon: ({ focused }) => <TabIcon name="pie-chart"  focused={focused} label="Budget"    /> }} />
      <Tab.Screen name="Wealth"       component={WealthStack}       options={{ tabBarIcon: ({ focused }) => <TabIcon name="trending-up"focused={focused} label="Wealth"    /> }} />
      <Tab.Screen name="More"         component={MoreStack}         options={{ tabBarIcon: ({ focused }) => <TabIcon name="apps"       focused={focused} label="More"      /> }} />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={stackOptions}>
      <Stack.Screen name="SignIn" component={SignInScreen} options={{ headerShown: false }} />
      <Stack.Screen name="SignUp" component={SignUpScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

export default function MainNavigator() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;
  return (
    <NavigationContainer>
      {isSignedIn ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}

const stackOptions = {
  headerStyle:       { backgroundColor: Colors.bg },
  headerTintColor:   Colors.textPrimary,
  headerTitleStyle:  { fontWeight: Typography.semibold, fontSize: Typography.base },
  headerShadowVisible: false,
  contentStyle:      { backgroundColor: Colors.bg },
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.bgCard,
    borderTopColor:  Colors.border,
    borderTopWidth:  1,
    height:          Platform.OS === 'ios' ? 82 : 64,
    paddingBottom:   Platform.OS === 'ios' ? 20 : 8,
    paddingTop:      8,
  },
  tabItem:       { alignItems: 'center', justifyContent: 'center', gap: 3, width: 60 },
  tabLabel:      { fontSize: 9, color: Colors.textMuted, fontWeight: '500', letterSpacing: 0.3 },
  tabLabelActive:{ color: Colors.accent },
});
