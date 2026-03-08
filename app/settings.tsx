import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, TextInput, Clipboard } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

const API_URL = process.env.EXPO_PUBLIC_API_URL ? process.env.EXPO_PUBLIC_API_URL.replace('/auth', '') : 'http://10.0.2.2:3000';

export default function SettingsScreen() {
    const [sessions, setSessions] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const [mfaSecret, setMfaSecret] = useState('');
    const [mfaToken, setMfaToken] = useState('');
    const [mfaSetupMode, setMfaSetupMode] = useState(false);

    useFocusEffect(
        useCallback(() => {
            fetchSessions();
        }, [])
    );

    const fetchSessions = async () => {
        try {
            setLoading(true);
            const token = await AsyncStorage.getItem('bitwall_token');
            if (!token) return router.replace('/login');
            
            const res = await axios.get(`${API_URL}/sessions`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSessions(res.data);
        } catch (e) {
            console.error(e);
            Alert.alert('Error', 'Failed to fetch active sessions');
        } finally {
            setLoading(false);
        }
    };

    const handleRevokeSession = async (id: string) => {
        Alert.alert('Sign Out Device', 'Are you sure you want to sign out this device?', [
            { text: 'Cancel', style: 'cancel' },
            { 
                text: 'Sign Out', 
                style: 'destructive',
                onPress: async () => {
                    try {
                        const token = await AsyncStorage.getItem('bitwall_token');
                        await axios.delete(`${API_URL}/sessions/${id}`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        Alert.alert('Success', 'Device signed out successfully');
                        fetchSessions();
                    } catch (e) {
                        Alert.alert('Error', 'Failed to sign out device');
                    }
                }
            }
        ]);
    };

    const handleMFASetup = async () => {
        try {
            const token = await AsyncStorage.getItem('bitwall_token');
            const res = await axios.post(`${API_URL}/mfa/setup`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setMfaSecret(res.data.secret);
            setMfaSetupMode(true);
        } catch (e) {
            Alert.alert('Error', 'Failed to initialize MFA setup');
        }
    };

    const handleMFAVerify = async () => {
        if (!mfaToken) return Alert.alert('Error', 'Please enter the 6-digit code');
        try {
            const token = await AsyncStorage.getItem('bitwall_token');
            await axios.post(`${API_URL}/mfa/verify`, 
                { token: mfaToken },
                { headers: { Authorization: `Bearer ${token}` }}
            );
            Alert.alert('Success', 'MFA Successfully Enabled!');
            setMfaSetupMode(false);
            setMfaSecret('');
            setMfaToken('');
        } catch (e: any) {
            Alert.alert('Verification Failed', e.response?.data?.error || 'Invalid token');
        }
    };

    const copyToClipboard = () => {
        Clipboard.setString(mfaSecret);
        Alert.alert('Copied', 'Secret copied to clipboard');
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#4f46e5" />
            </View>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#4f46e5" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Profile Settings</Text>
            </View>

            {/* MFA Section */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="shield-checkmark" size={24} color="#10b981" />
                    <Text style={styles.sectionTitle}>Two-Factor Authentication</Text>
                </View>
                <Text style={styles.description}>
                    Protect your wallet with TOTP based two-factor authentication.
                </Text>

                {!mfaSetupMode ? (
                    <TouchableOpacity style={styles.setupMfaBtn} onPress={handleMFASetup}>
                        <Text style={styles.setupMfaText}>Setup MFA</Text>
                    </TouchableOpacity>
                ) : (
                    <View style={styles.mfaContainer}>
                        <Text style={styles.mfaLabel}>1. Copy this secret to your Authenticator App:</Text>
                        <TouchableOpacity style={styles.secretBox} onPress={copyToClipboard}>
                            <Text style={styles.secretText}>{mfaSecret}</Text>
                            <Ionicons name="copy-outline" size={20} color="#4f46e5" />
                        </TouchableOpacity>

                        <Text style={[styles.mfaLabel, { marginTop: 15 }]}>2. Enter the generated 6-digit code:</Text>
                        <View style={styles.mfaInputRow}>
                            <TextInput 
                                style={styles.mfaInput}
                                placeholder="000000"
                                keyboardType="number-pad"
                                maxLength={6}
                                value={mfaToken}
                                onChangeText={setMfaToken}
                            />
                            <TouchableOpacity style={styles.verifyBtn} onPress={handleMFAVerify}>
                                <Text style={styles.verifyBtnText}>Verify</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                )}
            </View>

            {/* Active Sessions Section */}
            <View style={styles.section}>
                <View style={styles.sectionHeader}>
                    <Ionicons name="phone-portrait" size={24} color="#6366f1" />
                    <Text style={styles.sectionTitle}>Active Sessions</Text>
                </View>
                <Text style={styles.description}>
                    Manage the devices currently logged into your account.
                </Text>

                {sessions.length === 0 ? (
                    <Text style={styles.emptyText}>No active sessions found.</Text>
                ) : (
                    sessions.map((session, index) => (
                        <View key={session.id} style={styles.sessionCard}>
                            <View style={styles.sessionInfo}>
                                <Text style={styles.sessionIp}>
                                    {session.ipAddress || 'Unknown IP'} 
                                    {index === 0 && <Text style={styles.currentBadge}> (Current)</Text>}
                                </Text>
                                <Text style={styles.sessionAgent} numberOfLines={1}>
                                    {session.userAgent || 'Unknown Device'}
                                </Text>
                                <Text style={styles.sessionDate}>
                                    Started: {new Date(session.createdAt).toLocaleDateString()}
                                </Text>
                            </View>
                            <TouchableOpacity style={styles.revokeBtn} onPress={() => handleRevokeSession(session.id)}>
                                <Ionicons name="close-circle" size={24} color="#ef4444" />
                            </TouchableOpacity>
                        </View>
                    ))
                )}
            </View>

        </ScrollView>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 20,
        paddingTop: 50,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb'
    },
    backBtn: {
        marginRight: 15,
        padding: 5,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#1f2937'
    },
    section: {
        backgroundColor: '#fff',
        margin: 15,
        marginBottom: 5,
        borderRadius: 12,
        padding: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1f2937',
        marginLeft: 8,
    },
    description: {
        fontSize: 14,
        color: '#6b7280',
        marginBottom: 15,
        lineHeight: 20
    },
    setupMfaBtn: {
        backgroundColor: '#10b981',
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
    },
    setupMfaText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16
    },
    mfaContainer: {
        backgroundColor: '#f9fafb',
        padding: 15,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e5e7eb'
    },
    mfaLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 8,
    },
    secretBox: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#e0e7ff',
        padding: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#c7d2fe'
    },
    secretText: {
        color: '#4f46e5',
        fontFamily: 'monospace',
        fontWeight: 'bold',
        fontSize: 16
    },
    mfaInputRow: {
        flexDirection: 'row',
        gap: 10,
    },
    mfaInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: '#d1d5db',
        borderRadius: 8,
        padding: 10,
        fontSize: 16,
        backgroundColor: '#fff',
        textAlign: 'center',
        letterSpacing: 2
    },
    verifyBtn: {
        backgroundColor: '#10b981',
        paddingHorizontal: 20,
        justifyContent: 'center',
        borderRadius: 8,
    },
    verifyBtnText: {
        color: '#fff',
        fontWeight: 'bold'
    },
    emptyText: {
        color: '#9ca3af',
        fontStyle: 'italic',
        textAlign: 'center',
        paddingVertical: 20
    },
    sessionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        backgroundColor: '#f9fafb',
        borderRadius: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#f3f4f6'
    },
    sessionInfo: {
        flex: 1,
    },
    sessionIp: {
        fontWeight: 'bold',
        color: '#1f2937',
        fontSize: 15,
        marginBottom: 2
    },
    currentBadge: {
        color: '#6366f1',
        fontSize: 12
    },
    sessionAgent: {
        color: '#6b7280',
        fontSize: 13,
        marginBottom: 4
    },
    sessionDate: {
        color: '#9ca3af',
        fontSize: 12
    },
    revokeBtn: {
        padding: 10,
    }
});
