import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { router } from 'expo-router';
import axios from 'axios';

// For local testing, use your machine's local IP (e.g., 10.0.2.2 for Android Emulator, 192.168.x.x for Expo Go on LAN)
// IMPORTANT: Before building for Production/App Stores, replace this with your deployed API URL (e.g., https://api.bitwall.example.com/auth)
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3000/auth'; 

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    setIsBiometricSupported(compatible && enrolled);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter email and password');
      return;
    }

    try {
      const res = await axios.post(`${API_URL}/login`, { email, password });
      
      // Attempt Biometric binding if supported
      if (isBiometricSupported) {
        const authResult = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Secure your BitWall Wallet',
          fallbackLabel: 'Use Passcode',
        });
        
        if (!authResult.success) {
           Alert.alert('Notice', 'Biometric authentication bypassed. You will need to login with password next time.');
        }
      }

      await AsyncStorage.setItem('bitwall_token', res.data.token);
      await AsyncStorage.setItem('bitwall_user', JSON.stringify(res.data.user));
      
      router.replace('/');
    } catch (e: any) {
      Alert.alert('Login Failed', e.response?.data?.error || 'Network error');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>BitWall</Text>
      <Text style={styles.subtitle}>Sign in to your wallet</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Sign In</Text>
      </TouchableOpacity>
      
      {isBiometricSupported && (
          <Text style={styles.biometricNote}>
              Face ID / Touch ID will be requested upon successful login to secure this device.
          </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#4f46e5', // Indigo-600
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#4f46e5',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  biometricNote: {
      marginTop: 20,
      textAlign: 'center',
      color: '#9ca3af',
      fontSize: 12,
  }
});
