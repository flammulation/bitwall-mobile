import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import axios from 'axios';

const API_URL = process.env.EXPO_PUBLIC_API_URL ? process.env.EXPO_PUBLIC_API_URL.replace('/auth', '') : 'http://10.0.2.2:3000';

export default function UnlockScreen() {
  const { url, pub, sid } = useLocalSearchParams();
  const [status, setStatus] = useState<'AUTH' | 'PROCESSING' | 'SUCCESS' | 'ERROR'>('AUTH');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!url || !pub || !sid) {
       setStatus('ERROR');
       setErrorMsg('Invalid QR Code or Link properties.');
       return;
    }
    
    // Auto-start auth flow
    // When the app is opened via a QR Code payload or system Deep-Link (bitwall://), 
    // it immediately triggers the biometric confirmation loop.
    authenticateAndUnlock();
  }, [url, pub, sid]);

  const authenticateAndUnlock = async () => {
    try {
        const token = await AsyncStorage.getItem('bitwall_token');
        if (!token) {
            Alert.alert('Login Required', 'Please log into the BitWall app first to approve this unlock.');
            router.replace('/login');
            return;
        }

        // LOCAL DEVICE SECURITY: Require Biometric re-auth just to confirm the purchase.
        // Even if the user is already logged in with a valid JWT, forcing a FaceID/TouchID
        // check here prevents accidental clicks or malicious links from passively draining credits.
        const compatible = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        
        if (compatible && enrolled) {
            const authResult = await LocalAuthentication.authenticateAsync({
                 promptMessage: 'Confirm BitWall Credit Spend',
                 cancelLabel: 'Cancel',
            });
            
            if (!authResult.success) {
                setStatus('ERROR');
                setErrorMsg('Biometric verification cancelled.');
                return;
            }
        }

        setStatus('PROCESSING');

        setStatus('PROCESSING');

        // Submit to API
        // This hits the backend which handles the ACID transaction, creates the unlock record, 
        // queues the webhook to the publisher, and resolves the Desktop Polling Session.
        await axios.post(`${API_URL}/api/extension/mobile-unlock`, 
            { articleUrl: url, sid },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        setStatus('SUCCESS');
        
        // Wait a few seconds then return home
        setTimeout(() => {
            router.replace('/');
        }, 3000);

    } catch (e: any) {
        setStatus('ERROR');
        setErrorMsg(e.response?.data?.error || 'Failed to process mobile unlock.');
    }
  };

  return (
    <View style={styles.container}>
      {status === 'AUTH' && (
          <View style={styles.center}>
             <Text style={styles.title}>Confirming identity...</Text>
             <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 20 }}/>
          </View>
      )}

      {status === 'PROCESSING' && (
          <View style={styles.center}>
             <Text style={styles.title}>Unlocking Article...</Text>
             <Text style={styles.urlText} numberOfLines={2}>{url}</Text>
             <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 20 }}/>
          </View>
      )}

      {status === 'SUCCESS' && (
          <View style={styles.center}>
              <View style={styles.successCircle}>
                 <Text style={{ fontSize: 40 }}>✅</Text>
              </View>
              <Text style={styles.successTitle}>Unlock Successful!</Text>
              <Text style={styles.successSub}>Your desktop browser is un-paywalled.</Text>
          </View>
      )}

      {status === 'ERROR' && (
          <View style={styles.center}>
              <Text style={styles.errorTitle}>Unlock Failed</Text>
              <Text style={styles.errorMsg}>{errorMsg}</Text>
              <TouchableOpacity style={styles.btn} onPress={() => router.replace('/')}>
                  <Text style={styles.btnText}>Return to Wallet</Text>
              </TouchableOpacity>
          </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    padding: 20,
  },
  center: {
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937'
  },
  urlText: {
     color: '#6b7280',
     marginTop: 10,
     textAlign: 'center'
  },
  successCircle: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor: '#dcfce7',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20
  },
  successTitle: {
      fontSize: 28,
      fontWeight: '900',
      color: '#166534',
  },
  successSub: {
      color: '#4ade80',
      marginTop: 10,
      fontSize: 16
  },
  errorTitle: {
      fontSize: 28,
      fontWeight: 'bold',
      color: '#ef4444'
  },
  errorMsg: {
      marginTop: 15,
      color: '#7f1d1d',
      textAlign: 'center',
      marginBottom: 30
  },
  btn: {
      backgroundColor: '#1f2937',
      padding: 15,
      borderRadius: 8,
      width: '100%',
      alignItems: 'center'
  },
  btnText: {
      color: '#fff',
      fontWeight: 'bold',
      fontSize: 16
  }
});
