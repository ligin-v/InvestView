import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  getRanking,
  type RankingData,
  type RankedStock,
} from '../services/ranking';

const COLORS = {
  card: '#111C2D',
  cardLight: '#17253A',
  white: '#FFFFFF',
  muted: '#8493A8',
  border: '#23334B',
  green: '#20C997',
  red: '#FF647C',
  primary: '#3478F6',
};

const formatPrice = (value: number) =>
  value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const formatChange = (value: number) =>
  `${value >= 0 ? '+' : ''}${value.toFixed(2).replace('.', ',')}%`;

function RankingCard({
  title,
  subtitle,
  icon,
  color,
  items,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  items: RankedStock[];
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconContainer}>
          <Ionicons name={icon} size={21} color={color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
      </View>

      {items.length === 0 ? (
        <Text style={styles.empty}>Nenhuma ação encontrada.</Text>
      ) : (
        items.map((item, index) => (
          <View
            key={item.symbol}
            style={[styles.row, index === 0 && styles.rowFirst]}
          >
            <Text style={styles.position}>{index + 1}</Text>

            <View style={{ flex: 1 }}>
              <Text style={styles.symbol}>{item.symbol}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {item.name}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.price}>{formatPrice(item.price)}</Text>
              <View
                style={[styles.badge, { backgroundColor: `${color}20` }]}
              >
                <Text style={[styles.badgeText, { color }]}>
                  {formatChange(item.changePercent)}
                </Text>
              </View>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

export default function MarketRanking() {
  const [data, setData] = useState<RankingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await getRanking();
        if (active) setData(result);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar o ranking.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const updatedAt = data
    ? new Date(data.updatedAt).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';

  return (
    <View>
      <View style={styles.toolbar}>
        <Text style={styles.updated}>
          {loading
            ? 'Atualizando...'
            : data
              ? `Atualizado em ${updatedAt}`
              : ''}
        </Text>

        <Pressable
          onPress={() => setReloadKey(value => value + 1)}
          disabled={loading}
          style={[styles.refresh, loading && { opacity: 0.5 }]}
          accessibilityRole="button"
          accessibilityLabel="Atualizar ranking"
        >
          <Ionicons name="refresh" size={16} color={COLORS.primary} />
          <Text style={styles.refreshText}>Atualizar</Text>
        </Pressable>
      </View>

      {loading && !data ? (
        <View style={styles.message}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.messageText}>Carregando ranking...</Text>
        </View>
      ) : error && !data ? (
        <View style={styles.message}>
          <Text style={styles.error}>{error}</Text>
          <Pressable
            onPress={() => setReloadKey(value => value + 1)}
            accessibilityRole="button"
          >
            <Text style={styles.retry}>Tentar novamente</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {error ? (
            <Text style={styles.staleError}>
              Não foi possível atualizar. Exibindo os últimos dados.
            </Text>
          ) : null}

          <RankingCard
            title="Maiores altas"
            subtitle="Top 10 • variação no último pregão"
            icon="trending-up"
            color={COLORS.green}
            items={data?.gainers ?? []}
          />

          <RankingCard
            title="Maiores baixas"
            subtitle="Top 10 • variação no último pregão"
            icon="trending-down"
            color={COLORS.red}
            items={data?.losers ?? []}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  updated: {
    color: COLORS.muted,
    fontSize: 11,
  },
  refresh: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3478F620',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 8,
  },
  refreshText: {
    color: '#76A7FF',
    fontSize: 11,
    fontWeight: '700',
  },
  message: {
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  messageText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  error: {
    color: COLORS.red,
    fontSize: 12,
    textAlign: 'center',
  },
  retry: {
    color: COLORS.primary,
    fontSize: 12,
  },
  staleError: {
    color: COLORS.red,
    fontSize: 11,
    marginBottom: 12,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    marginBottom: 6,
  },
  iconContainer: {
    width: 41,
    height: 41,
    borderRadius: 12,
    backgroundColor: COLORS.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  cardSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 3,
  },
  empty: {
    color: COLORS.muted,
    fontSize: 12,
    paddingVertical: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rowFirst: {
    marginTop: 8,
  },
  position: {
    width: 20,
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  symbol: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  name: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 2,
  },
  price: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
});