import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import * as Linking from 'expo-linking';
import axios from 'axios';
import { Ionicons } from '@expo/vector-icons';

// Change this to your local IP address for physical device testing
const API_URL = process.env.EXPO_PUBLIC_API_URL ? process.env.EXPO_PUBLIC_API_URL.replace('/auth', '') : 'http://10.0.2.2:3000';

export default function WalletDashboard() {
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchBalance();
    }, [])
  );

  const fetchBalance = async () => {
    try {
      const token = await AsyncStorage.getItem('bitwall_token');
      if (!token) {
        router.replace('/login');
        return;
      }
      const res = await axios.get(`${API_URL}/users/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBalance(res.data.creditBalance);
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Failed to fetch balance');
    } finally {
      setLoading(false);
    }
  };

  const handleBuyCredits = async (amount: number) => {
    try {
      const token = await AsyncStorage.getItem('bitwall_token');
      const res = await axios.post(`${API_URL}/credits/create-checkout-session`, 
        { amount },
        { headers: { Authorization: `Bearer ${token}` }}
      );
      
      if (res.data.url) {
        // Since WebView installation failed due to caching issues, 
        // we'll securely kick the user out to the system browser to complete the Stripe checkout
        // Stripe will redirect them back to the web dashboard, and they can re-open the app.
        Linking.openURL(res.data.url);
      }
    } catch (e: any) {
        Alert.alert('Checkout Error', e.response?.data?.error || 'Failed to start checkout');
    }
  };

  const handleLogout = async () => {
      await AsyncStorage.removeItem('bitwall_token');
      await AsyncStorage.removeItem('bitwall_user');
      router.replace('/login');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
          <Text style={styles.headerTitle}>My Wallet</Text>
          <TouchableOpacity onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={28} color="#ef4444" />
          </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Available Balance</Text>
        <Text style={styles.balanceText}>{balance} CR</Text>
      </View>

      <Text style={styles.sectionTitle}>Buy Credits</Text>
      <View style={styles.grid}>
        <TouchableOpacity style={styles.purchaseBtn} onPress={() => handleBuyCredits(500)}>
          <Text style={styles.purchaseBtnText}>$5.00</Text>
          <Text style={styles.purchaseSubText}>500 CR</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.purchaseBtn} onPress={() => handleBuyCredits(1000)}>
          <Text style={styles.purchaseBtnText}>$10.00</Text>
          <Text style={styles.purchaseSubText}>1000 CR</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.purchaseBtn} onPress={() => handleBuyCredits(2000)}>
          <Text style={styles.purchaseBtnText}>$20.00</Text>
          <Text style={styles.purchaseSubText}>2000 CR</Text>
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity style={styles.libraryBtn} onPress={() => router.push('/library')}>
          <Ionicons name="book-outline" size={24} color="#4f46e5" />
          <Text style={styles.libraryBtnText}>View My Library</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.libraryBtn, { marginTop: 10, backgroundColor: '#f3e8ff' }]} onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={24} color="#9333ea" />
          <Text style={[styles.libraryBtnText, { color: '#9333ea' }]}>Profile Settings</Text>
      </TouchableOpacity>

      <Text style={styles.note}>
          Purchasing credits will open a secure Stripe checkout window in your browser.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 20,
    paddingTop: 50,
  },
  header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 30,
  },
  headerTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#1f2937'
  },
  card: {
    backgroundColor: '#4f46e5',
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 30,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  cardLabel: {
    color: '#e0e7ff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  balanceText: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#374151'
  },
  grid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  purchaseBtn: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  purchaseBtnText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
  },
  purchaseSubText: {
    fontSize: 14,
    color: '#4f46e5',
    marginTop: 5,
    fontWeight: '600'
  },
  libraryBtn: {
      flexDirection: 'row',
      backgroundColor: '#e0e7ff',
      padding: 16,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 20,
      gap: 10
  },
  libraryBtnText: {
      color: '#4f46e5',
      fontWeight: 'bold',
      fontSize: 16
  },
  note: {
      textAlign: 'center',
      color: '#9ca3af',
      fontSize: 12,
      marginTop: 30,
  }
});
