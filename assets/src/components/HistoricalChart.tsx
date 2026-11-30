
import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { getIbovespaHistory, type IbovespaPoint } from '../services/ibovespa';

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

const PERIODS = [
  { label: '1S', range: '5d' },
  { label: '1M', range: '1mo' },
  { label: '3M', range: '3mo' },
] as const;

type Period = typeof PERIODS[number]['range'];

export default function HistoricalChart() {
  const [period, setPeriod] = useState<Period>('3mo');
  const [points, setPoints] = useState<IbovespaPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.max(260, screenWidth - 76);
  const chartHeight = 150;

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError('');

      try {
        const result = await getIbovespaHistory(period);

        if (!result.history || result.history.length === 0) {
          throw new Error('Nenhum dado histórico encontrado.');
        }

        if (active) {
          setPoints(result.history);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Erro ao carregar o gráfico.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [period, retryKey]);

<Pressable onPress={() => setRetryKey(value => value + 1)}>
    <Text style={styles.retry}>Tentar novamente</Text>
</Pressable>

  const chart = useMemo(() => {
    if (points.length === 0) {
      return { path: '', x: 0, y: 0 };
    }

    const values = points.map(point => point.close);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const difference = max - min || 1;

    const padding = 8;
    const usableHeight = chartHeight - padding * 2;
    const usableWidth = chartWidth - padding * 2;

    const coordinates = values.map((value, index) => ({
      x: padding + (index / Math.max(values.length - 1, 1)) * usableWidth,
      y: chartHeight - padding -
        ((value - min) / difference) * usableHeight,
    }));

    const path = coordinates
      .map((point, index) =>
        `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
      )
      .join(' ');

    const last = coordinates[coordinates.length - 1];

    return { path, x: last.x, y: last.y };
  }, [points, chartWidth]);

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  const variation = firstPoint && lastPoint && firstPoint.close !== 0
    ? ((lastPoint.close - firstPoint.close) / firstPoint.close) * 100
    : null;

  const chartColor =
    variation === null
      ? COLORS.primary
      : variation >= 0
        ? COLORS.green
        : COLORS.red;

  const formatValue = (value: number) =>
    value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('pt-BR');

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Histórico do Ibovespa</Text>
          <Text style={styles.subtitle}>Evolução por pregão</Text>
        </View>
        {variation !== null && (
          <Text style={[styles.variation, { color: chartColor }]}>
            {variation >= 0 ? '+' : ''}
            {variation.toFixed(2).replace('.', ',')}%
          </Text>
        )}
      </View>

      <View style={styles.periods}>
        {PERIODS.map(item => (
          <Pressable
            key={item.range}
            onPress={() => setPeriod(item.range)}
            style={[
              styles.periodButton,
              period === item.range && styles.periodButtonActive,
            ]}
          >
            <Text
              style={[
                styles.periodText,
                period === item.range && styles.periodTextActive,
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.message}>
          <ActivityIndicator color={COLORS.primary} />
          <Text style={styles.messageText}>Carregando histórico...</Text>
        </View>
      ) : error ? (
        <View style={styles.message}>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={() => setPeriod(current => current)}>
            <Text style={styles.retry}>Tente selecionar outro período</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Svg
            width="100%"
            height={chartHeight}
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          >
            {[0.25, 0.5, 0.75].map(level => (
              <Line
                key={level}
                x1="0"
                x2={chartWidth}
                y1={chartHeight * level}
                y2={chartHeight * level}
                stroke={COLORS.border}
                strokeDasharray="4 5"
              />
            ))}

            <Path
              d={chart.path}
              stroke={chartColor}
              strokeWidth="2.5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <Circle
              cx={chart.x}
              cy={chart.y}
              r="4"
              fill={chartColor}
            />
          </Svg>

          <View style={styles.dateRow}>
            <Text style={styles.dateText}>
              {firstPoint ? formatDate(firstPoint.date) : ''}
            </Text>
            <Text style={styles.dateText}>
              {lastPoint ? formatDate(lastPoint.date) : ''}
            </Text>
          </View>

          <View style={styles.footer}>
            <View>
              <Text style={styles.footerLabel}>Primeiro fechamento</Text>
              <Text style={styles.footerValue}>
                {firstPoint ? formatValue(firstPoint.close) : '--'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.footerLabel}>Último fechamento</Text>
              <Text style={styles.footerValue}>
                {lastPoint ? formatValue(lastPoint.close) : '--'}
              </Text>
            </View>
          </View>
        </>
      )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 4,
  },
  variation: {
    fontSize: 14,
    fontWeight: '800',
  },
  periods: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
    marginBottom: 18,
  },
  periodButton: {
    backgroundColor: COLORS.cardLight,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  periodButtonActive: {
    backgroundColor: COLORS.primary,
  },
  periodText: {
    color: COLORS.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  periodTextActive: {
    color: COLORS.white,
  },
  message: {
    height: 150,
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
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  dateText: {
    color: COLORS.muted,
    fontSize: 10,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 17,
    paddingTop: 14,
  },
  footerLabel: {
    color: COLORS.muted,
    fontSize: 10,
  },
  footerValue: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 5,
  },
});
