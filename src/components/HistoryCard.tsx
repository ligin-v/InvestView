import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Path,
  Line,
  Circle,
  Text as SvgText,
} from 'react-native-svg';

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

export type HistoryPoint = {
  /** Data no formato AAAA-MM-DD (ou ISO completo). */
  date: string;
  value: number;
};

export type HistoryPeriod = {
  label: string;
  key: string;
};

type Props = {
  title: string;
  subtitle: string;
  periods: HistoryPeriod[];
  defaultPeriod: string;
  load: (periodKey: string) => Promise<HistoryPoint[]>;
  formatValue: (value: number) => string;
  /** Formato dos números sobre a curva (padrão: o mesmo de formatValue). */
  formatLabel?: (value: number) => string;
  firstLabel: string;
  lastLabel: string;
  /** 'percent' mostra a variação em %, 'points' em pontos percentuais (p.p.). */
  variation?: 'percent' | 'points';
  /** Usa a cor de destaque em vez de verde/vermelho conforme a variação. */
  neutralColor?: boolean;
};

type ChartLabel = {
  index: number;
  x: number;
  y: number;
  textY: number;
  anchor: 'start' | 'middle' | 'end';
};

const MAX_POINTS = 120;

function downsample(points: HistoryPoint[]): HistoryPoint[] {
  if (points.length <= MAX_POINTS) return points;

  const step = Math.ceil(points.length / MAX_POINTS);
  const result = points.filter((_, index) => index % step === 0);

  if (result[result.length - 1] !== points[points.length - 1]) {
    result.push(points[points.length - 1]);
  }

  return result;
}

// Formata AAAA-MM-DD sem passar por Date, evitando o erro de fuso horário
// (new Date('2026-11-28') vira 27/11 no Brasil).
function formatDate(date: string) {
  const [year, month, day] = date.slice(0, 10).split('-');
  return year && month && day ? `${day}/${month}/${year}` : date;
}

export default function HistoryCard({
  title,
  subtitle,
  periods,
  defaultPeriod,
  load,
  formatValue,
  formatLabel,
  firstLabel,
  lastLabel,
  variation: variationMode = 'percent',
  neutralColor = false,
}: Props) {
  const [period, setPeriod] = useState(defaultPeriod);
  const [rawPoints, setRawPoints] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  // Guarda o loader mais recente sem refazer a busca a cada renderização.
  const loadRef = useRef(load);
  loadRef.current = load;

  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.max(260, screenWidth - 76);
  const chartHeight = 150;

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError('');

      try {
        const result = await loadRef.current(period);

        if (!result || result.length === 0) {
          throw new Error('Nenhum dado histórico encontrado.');
        }

        if (active) setRawPoints(result);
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

  const points = useMemo(() => downsample(rawPoints), [rawPoints]);

  const chart = useMemo(() => {
    if (points.length === 0) {
      return { path: '', x: 0, y: 0, labels: [] as ChartLabel[] };
    }

    const values = points.map(point => point.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const difference = max - min;

    // Mais espaço em cima e embaixo para caberem os números sobre a curva.
    const paddingX = 10;
    const paddingY = 26;
    const usableHeight = chartHeight - paddingY * 2;
    const usableWidth = chartWidth - paddingX * 2;

    const coordinates = values.map((value, index) => ({
      x: paddingX + (index / Math.max(values.length - 1, 1)) * usableWidth,
      // Série constante (ex.: Selic parada): desenha a linha no meio.
      y:
        difference === 0
          ? chartHeight / 2
          : chartHeight - paddingY - ((value - min) / difference) * usableHeight,
    }));

    const path = coordinates
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
      .join(' ');

    const lastIndex = coordinates.length - 1;
    const maxIndex = values.indexOf(max);
    const minIndex = values.indexOf(min);

    // Números mostrados: último, máxima, mínima e primeiro (nessa prioridade),
    // sem deixar dois rótulos perto demais um do outro.
    const chosen: number[] = [];

    for (const index of [lastIndex, maxIndex, minIndex, 0]) {
      if (chosen.includes(index)) continue;

      const tooClose = chosen.some(
        other => Math.abs(coordinates[other].x - coordinates[index].x) < 58
      );

      if (!tooClose) chosen.push(index);
    }

    const labels: ChartLabel[] = chosen.map(index => {
      const { x, y } = coordinates[index];

      const above =
        index === maxIndex && index !== minIndex
          ? true
          : index === minIndex && index !== maxIndex
            ? false
            : y > 20;

      return {
        index,
        x,
        y,
        textY: above ? y - 9 : y + 17,
        anchor: x < 46 ? 'start' : x > chartWidth - 46 ? 'end' : 'middle',
      };
    });

    const last = coordinates[lastIndex];

    return { path, x: last.x, y: last.y, labels };
  }, [points, chartWidth]);

  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];

  const variationValue =
    firstPoint && lastPoint
      ? variationMode === 'points'
        ? lastPoint.value - firstPoint.value
        : firstPoint.value !== 0
          ? ((lastPoint.value - firstPoint.value) / firstPoint.value) * 100
          : null
      : null;

  const chartColor =
    neutralColor || variationValue === null
      ? COLORS.primary
      : variationValue >= 0
        ? COLORS.green
        : COLORS.red;

  const variationText =
    variationValue === null
      ? ''
      : `${variationValue >= 0 ? '+' : ''}${variationValue
          .toFixed(2)
          .replace('.', ',')}${variationMode === 'points' ? ' p.p.' : '%'}`;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        {!loading && !error && variationText !== '' && (
          <Text style={[styles.variation, { color: chartColor }]}>
            {variationText}
          </Text>
        )}
      </View>

      <View style={styles.periods}>
        {periods.map(item => (
          <Pressable
            key={item.key}
            onPress={() => setPeriod(item.key)}
            style={[
              styles.periodButton,
              period === item.key && styles.periodButtonActive,
            ]}
          >
            <Text
              style={[
                styles.periodText,
                period === item.key && styles.periodTextActive,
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
          <Pressable
            onPress={() => setRetryKey(value => value + 1)}
            accessibilityRole="button"
          >
            <Text style={styles.retry}>Tentar novamente</Text>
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

            {chart.labels.map(label => (
              <React.Fragment key={label.index}>
                <Circle cx={label.x} cy={label.y} r="3" fill={chartColor} />
                <SvgText
                  x={label.x}
                  y={label.textY}
                  fill={COLORS.white}
                  fontSize="10.5"
                  fontWeight="700"
                  textAnchor={label.anchor}
                >
                  {(formatLabel ?? formatValue)(points[label.index].value)}
                </SvgText>
              </React.Fragment>
            ))}

            <Circle cx={chart.x} cy={chart.y} r="4" fill={chartColor} />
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
              <Text style={styles.footerLabel}>{firstLabel}</Text>
              <Text style={styles.footerValue}>
                {firstPoint ? formatValue(firstPoint.value) : '--'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.footerLabel}>{lastLabel}</Text>
              <Text style={styles.footerValue}>
                {lastPoint ? formatValue(lastPoint.value) : '--'}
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
    gap: 10,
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