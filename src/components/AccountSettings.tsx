import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

const COLORS = {
  card: '#111C2D',
  cardLight: '#17253A',
  white: '#FFFFFF',
  muted: '#8493A8',
  border: '#23334B',
  red: '#FF647C',
  primary: '#3478F6',
};

export default function AccountSettings() {
  const { user, signOut } = useAuth();

  const metadataName =
    typeof user?.user_metadata?.full_name === 'string'
      ? (user.user_metadata.full_name as string)
      : '';

  const [name, setName] = useState(metadataName);

  // Lê o nome na tabela de perfis do Supabase.
  useEffect(() => {
    if (!user) return;

    let active = true;

    supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active && data?.full_name) setName(data.full_name);
      });

    return () => {
      active = false;
    };
  }, [user]);

  function confirmSignOut() {
    Alert.alert('Sair da conta', 'Deseja realmente sair?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <View>
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {name || 'Minha conta'}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {user?.email ?? ''}
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        onPress={confirmSignOut}
        style={styles.signOut}
        accessibilityRole="button"
      >
        <Ionicons name="log-out-outline" size={20} color={COLORS.red} />
        <Text style={styles.signOutText}>Sair da conta</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  email: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
  },
  signOutText: {
    color: COLORS.red,
    fontSize: 14,
    fontWeight: '700',
  },
});
