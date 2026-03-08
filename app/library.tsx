import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Linking, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useFocusEffect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const API_URL = process.env.EXPO_PUBLIC_API_URL ? process.env.EXPO_PUBLIC_API_URL.replace('/auth', '') : 'http://10.0.2.2:3000';

export default function LibraryScreen() {
  const [unlocks, setUnlocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      fetchLibrary();
    }, [])
  );

  const fetchLibrary = async () => {
    try {
      const token = await AsyncStorage.getItem('bitwall_token');
      const res = await axios.get(`${API_URL}/users/me/transactions`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnlocks(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const openArticle = (url: string) => {
      Linking.openURL(url);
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
          <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="arrow-back" size={28} color="#1f2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Library</Text>
          <View style={{ width: 28 }} />
      </View>

      <FlatList
        data={unlocks}
        keyExtractor={(item: any) => item.id}
        renderItem={({ item }) => (
        <TouchableOpacity style={styles.card} onPress={() => openArticle(item.article.url)}>
            {item.article.featuredImageUrl ? (
                <Image source={{ uri: item.article.featuredImageUrl }} style={styles.thumbnail} />
            ) : null}
            <Text style={styles.title} numberOfLines={2}>{item.article.title}</Text>
            <View style={styles.metaRow}>
                <Text style={styles.publisher}>{item.article.publisher.email}</Text>
                <Text style={styles.date}>{new Date(item.unlockedAt).toLocaleDateString()}</Text>
            </View>
            <View style={styles.pillContainer}>
                <Text style={styles.pillText}>Unlocked for {item.article.priceCredits} CR</Text>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>You haven't unlocked any articles yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
    padding: 20,
    paddingTop: 50,
  },
  center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center'
  },
  header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 30,
  },
  headerTitle: {
      fontSize: 24,
      fontWeight: 'bold',
      color: '#1f2937'
  },
  card: {
      backgroundColor: '#fff',
      padding: 20,
      borderRadius: 12,
      marginBottom: 15,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 3,
      elevation: 2,
  },
  thumbnail: {
      width: '100%',
      height: 140,
      borderRadius: 8,
      marginBottom: 12,
      backgroundColor: '#f3f4f6'
  },
  title: {
      fontSize: 18,
      fontWeight: '600',
      color: '#111827',
      marginBottom: 8
  },
  metaRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 15
  },
  publisher: {
      color: '#6b7280',
      fontSize: 14
  },
  date: {
      color: '#9ca3af',
      fontSize: 12
  },
  pillContainer: {
      backgroundColor: '#e0e7ff',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 20,
      alignSelf: 'flex-start'
  },
  pillText: {
      color: '#4f46e5',
      fontSize: 12,
      fontWeight: '600'
  },
  emptyState: {
      alignItems: 'center',
      marginTop: 50
  },
  emptyText: {
      color: '#6b7280',
      fontSize: 16
  }
});
