import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { supabase } from '../../src/lib/supabase';
import { Redirect } from 'expo-router';
import { View, ActivityIndicator, Platform } from 'react-native';
import { colors, gradients } from '../../src/theme';

export default function AppLayout() {
    const [session, setSession] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
            setLoading(false);
        });

        supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });
    }, []);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!session) {
        return <Redirect href="/(auth)/login" />;
    }

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarStyle: {
                    backgroundColor: '#080C14',
                    borderTopColor: 'rgba(0, 212, 255, 0.15)',
                    borderTopWidth: 1,
                    height: Platform.OS === 'ios' ? 82 : 62,
                    paddingBottom: Platform.OS === 'ios' ? 24 : 8,
                    paddingTop: 8,
                    elevation: 0,
                    shadowColor: '#00D4FF',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.12,
                    shadowRadius: 12,
                },
                tabBarActiveTintColor: '#00D4FF',
                tabBarInactiveTintColor: '#2E3850',
                tabBarShowLabel: false,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Dashboard',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="camera"
                options={{
                    title: 'New Scan',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="camera" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="vehicles"
                options={{
                    title: 'Vehicles',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="car" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="repair-centers"
                options={{
                    title: 'Repair Centers',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="map-marker-radius" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="ecu-tuning"
                options={{
                    title: 'ECU Tune',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="engine" size={size} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ color, size }) => (
                        <MaterialCommunityIcons name="account" size={size} color={color} />
                    ),
                }}
            />
            {/* Hidden Screens */}
            <Tabs.Screen
                name="assessment/[id]"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="map"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="repair-center"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="admin"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="settings"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}
