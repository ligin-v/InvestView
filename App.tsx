import React from 'react';
import { useEffect, useState } from 'react';

import {
  getDollar,
  getSelic,
  getDollarHistory,
  getSelicHistory,
  type DollarData,
  type SelicData,
} from './src/services/market';

import { getIbovespaHistory, type IbovespaHistory } from './src/services/ibovespa';

import HistoricalChart from './src/components/HistoricalChart';

import HistoryCard from './src/components/HistoryCard';

import MarketRanking from './src/components/MarketRanking';

import AccountSettings from './src/components/AccountSettings';

import LoginScreen from './src/screens/LoginScreen';

import { AuthProvider, useAuth } from './src/contexts/AuthContext';

import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  StatusBar,
} from 'react-native';
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

const COLORS = {
  background: '#080F1C',
  card: '#111C2D',
  cardLight: '#17253A',
  primary: '#3478F6',
  green: '#20C997',
  red: '#FF647C',
  white: '#FFFFFF',
  muted: '#8493A8',
  border: '#23334B',
};

type Tab = 'home' | 'market' | 'history' | 'settings';

const DOLLAR_PERIODS = [
  { label: '1S', key: '7' },
  { label: '1M', key: '30' },
  { label: '3M', key: '90' },
];

const SELIC_PERIODS = [
  { label: '3M', key: '90' },
  { label: '1A', key: '365' },
  { label: '2A', key: '730' },
];

const formatBRL = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Número simples com 2 casas (usado nos rótulos do gráfico).
const formatNumber2 = (value: number) =>
  value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatPercent = (value: number) =>
  `${value.toFixed(2).replace('.', ',')}%`;

type ChartProps = {
  color: string;
  path: string;
};

function MiniChart({ color, path }: ChartProps) {
  return (
    <Svg width="100%" height="75" viewBox="0 0 320 75">
      <Defs>
        <LinearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.25" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </LinearGradient>
      </Defs>

      <Path
        d={`${path} L 320 75 L 0 75 Z`}
        fill="url(#chartGradient)"
      />
      <Path
        d={path}
        stroke={color}
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function IndicatorCard({
  title,
  subtitle,
  value,
  variation,
  color,
  icon,
  path,
}: {
  title: string;
  subtitle: string;
  value: string;
  variation: string;
  color: string;
  icon: keyof typeof Ionicons.glyphMap;
  path: string;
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

      <View style={styles.valueRow}>
        <Text style={styles.value}>{value}</Text>
        <View style={[styles.variation, { backgroundColor: `${color}20` }]}>
          <Text style={[styles.variationText, { color }]}>
            {variation}
          </Text>
        </View>
      </View>

      <MiniChart color={color} path={path} />
    </View>
  );
}

function NavItem({
  label,
  icon,
  iconActive,
  active,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconActive?: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  onPress?: () => void;
}) {
  const color = active ? COLORS.primary : COLORS.muted;

  return (
    <Pressable
      style={styles.navItem}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: !!active }}
    >
      <Ionicons
        name={active && iconActive ? iconActive : icon}
        size={22}
        color={color}
      />
      <Text style={[styles.navText, { color }]}>{label}</Text>
    </Pressable>
  );
}

function MainApp() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('home');

  const [dollar, setDollar] = useState<DollarData | null>(null);
  const [selic, setSelic] = useState<SelicData | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [ibovespa, setIbovespa] = useState<IbovespaHistory | null>(null);
  const [loadingIbovespa, setLoadingIbovespa] = useState(true);
  const [ibovespaError, setIbovespaError] = useState('');

  useEffect(() => {
    let active = true;

    async function updateMarket() {
      const [dollarResult, selicResult] = await Promise.allSettled([
        getDollar(),
        getSelic(),
      ]);

      if (!active) return;

      if (dollarResult.status === 'fulfilled') {
        setDollar(dollarResult.value);
      }

      if (selicResult.status === 'fulfilled') {
        setSelic(selicResult.value);
      }

      if (
        dollarResult.status === 'rejected' ||
        selicResult.status === 'rejected'
      ) {
        setError('Alguns indicadores não puderam ser atualizados.');
      } else {
        setError('');
      }

      setLoading(false);
    }

    updateMarket();

    const interval = setInterval(updateMarket, 60000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function updateIbovespa() {
      try {
        const resultado = await getIbovespaHistory('3mo');

        if (!active) return;

        if (!resultado.history || resultado.history.length === 0) {
          throw new Error('Histórico do Ibovespa vazio.');
        }

        setIbovespa(resultado);
        setIbovespaError('');
      } catch (error) {
        console.error('Erro ao atualizar Ibovespa:', error);

        if (active) {
          setIbovespaError('Não foi possível atualizar o Ibovespa.');
        }
      } finally {
        if (active) {
          setLoadingIbovespa(false);
        }
      }
    }

    updateIbovespa();

    return () => {
      active = false;
    };
  }, []);

  const historicoIbovespa = ibovespa?.history ?? [];

  const ultimoIbovespa =
    historicoIbovespa.length > 0
      ? historicoIbovespa[historicoIbovespa.length - 1]
      : null;

  const fechamentoAnterior =
    historicoIbovespa.length > 1
      ? historicoIbovespa[historicoIbovespa.length - 2]
      : null;

  const variacaoIbovespa =
    ultimoIbovespa && fechamentoAnterior
      ? ((ultimoIbovespa.close - fechamentoAnterior.close) /
          fechamentoAnterior.close) * 100
      : null;

  const corIbovespa =
    variacaoIbovespa === null
      ? COLORS.primary
      : variacaoIbovespa >= 0
        ? COLORS.green
        : COLORS.red;

  const dataIbovespa = ultimoIbovespa
    ? new Date(ultimoIbovespa.date).toLocaleDateString('pt-BR')
    : '--';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>
              INVEST<Text style={{ color: COLORS.primary }}>VIEW</Text>
            </Text>
            <Text style={styles.headerSubtitle}>
              Seu mercado em perspectiva
            </Text>
          </View>

          <Pressable
            style={styles.profile}
            onPress={() => setTab('settings')}
            accessibilityRole="button"
            accessibilityLabel="Abrir minha conta"
          >
            <Ionicons name="person-outline" size={22} color={COLORS.white} />
          </Pressable>
        </View>

        {tab === 'home' ? (
          <>
        {/* Saudação */}
        <View style={styles.welcome}>
          <Text style={styles.greeting}>Visão geral</Text>
          <Text style={styles.description}>
            Acompanhe os principais indicadores econômicos.
          </Text>
        </View>

        {/* Mercado */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mercado financeiro</Text>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>DADOS CONECTADOS</Text>
          </View>
        </View>

        {/* Dólar */}
        <IndicatorCard
          title="Dólar comercial"
          subtitle="USD / BRL"
          value={
            dollar ? dollar.bid.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })
              : loading ? 'Carregando...' : 'Indisponível'
          }
          variation={
            dollar
              ? `${dollar.pctChange >= 0 ? '+' : ''}${dollar.pctChange.toFixed(2)}%`
              : '--'
          }
          color={COLORS.green}
          icon="logo-usd"
          path="M 0 53 L 35 43 L 65 48 L 100 28 L 135 37 L 170 19 L 205 31 L 240 12 L 280 23 L 320 8"
        />

        {/* Ibovespa */}
        <IndicatorCard
          title="Ibovespa"
          subtitle={
            ultimoIbovespa
              ? `Último fechamento: ${dataIbovespa}`
              : 'Índice B3'
          }
          value={
            ultimoIbovespa
              ? ultimoIbovespa.close.toLocaleString('pt-BR', {
                  maximumFractionDigits: 2,
                })
              : loadingIbovespa
                ? 'Carregando...'
                : 'Indisponível'
          }
          variation={
            variacaoIbovespa !== null
              ? `${variacaoIbovespa >= 0 ? '+' : ''}${variacaoIbovespa.toFixed(2).replace('.', ',')}%`
              : '--'
          }
          color={corIbovespa}
          icon="trending-up-outline"
          path="M 0 55 L 35 47 L 65 52 L 100 35 L 135 42 L 170 25 L 205 31 L 240 15 L 280 20 L 320 5"
        />
        
        {/* Selic */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconContainer}>
              <Ionicons
                name="percent-outline"
                size={21}
                color={COLORS.primary}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Taxa Selic</Text>
              <Text style={styles.cardSubtitle}>Taxa básica de juros</Text>
            </View>
            <View style={styles.officialBadge}>
              <Text style={styles.officialText}>ANUAL</Text>
            </View>
          </View>

        <Text style={styles.value}>
          {selic
            ? `${selic.value.toFixed(2).replace('.', ',')}%`
            : loading ? 'Carregando...' : 'Indisponível'}
        </Text>
        <Text style={styles.selicDescription}>
          {selic
            ? `Última referência: ${selic.date}`
            : 'Consultando Banco Central...'}
        </Text>
        </View>
          </>
        ) : tab === 'market' ? (
          <>
            <View style={styles.welcome}>
              <Text style={styles.greeting}>Mercado</Text>
              <Text style={styles.description}>
                Ações da B3 que mais subiram e mais caíram no último pregão.
              </Text>
            </View>

            <MarketRanking />
          </>
        ) : tab === 'settings' ? (
          <>
            <View style={styles.welcome}>
              <Text style={styles.greeting}>Ajustes</Text>
              <Text style={styles.description}>
                Gerencie a sua conta no InvestView.
              </Text>
            </View>

            <AccountSettings />
          </>
        ) : (
          <>
            <View style={styles.welcome}>
              <Text style={styles.greeting}>Histórico</Text>
              <Text style={styles.description}>
                Acompanhe a evolução do Ibovespa, do dólar e da Selic.
              </Text>
            </View>

            <HistoricalChart />

            <HistoryCard
              title="Histórico do Dólar"
              subtitle="USD / BRL • dólar de venda (Banco Central)"
              periods={DOLLAR_PERIODS}
              defaultPeriod="30"
              load={key => getDollarHistory(Number(key))}
              formatValue={formatBRL}
              formatLabel={formatNumber2}
              firstLabel="Primeira cotação"
              lastLabel="Última cotação"
            />

            <HistoryCard
              title="Histórico da Taxa Selic"
              subtitle="Meta anual • variação em pontos percentuais"
              periods={SELIC_PERIODS}
              defaultPeriod="365"
              load={key => getSelicHistory(Number(key))}
              formatValue={formatPercent}
              firstLabel="Início do período"
              lastLabel="Atual"
              variation="points"
              neutralColor
            />
          </>
        )}

        {/* Aviso */}
        <View style={styles.notice}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={COLORS.muted}
          />
          <Text style={styles.noticeText}>
            Dólar, Ibovespa e Selic são consultados em suas respectivas fontes.
            O Ibovespa apresenta o último fechamento disponível.
          </Text>
        </View>

        <Text style={styles.footer}>INVESTVIEW • MERCADO FINANCEIRO</Text>
      </ScrollView>

      {/* Navegação inferior */}
      <View
        style={[
          styles.bottomNav,
          { height: 68 + insets.bottom, paddingBottom: insets.bottom + 5 },
        ]}
      >
        <NavItem
          label="Início"
          icon="grid-outline"
          iconActive="grid"
          active={tab === 'home'}
          onPress={() => setTab('home')}
        />
        <NavItem
          label="Mercado"
          icon="stats-chart-outline"
          iconActive="stats-chart"
          active={tab === 'market'}
          onPress={() => setTab('market')}
        />
        <NavItem
          label="Histórico"
          icon="time-outline"
          iconActive="time"
          active={tab === 'history'}
          onPress={() => setTab('history')}
        />
      </View>
    </SafeAreaView>
  );
}

// Só mostra o app depois do login.
function Root() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={COLORS.primary} />
      </View>
    );
  }

  return session ? <MainApp /> : <LoginScreen />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Root />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 25,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    fontSize: 23,
    fontWeight: '900',
    color: COLORS.white,
    letterSpacing: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  profile: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.cardLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  welcome: {
    marginTop: 32,
    marginBottom: 25,
  },
  greeting: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: '800',
  },
  description: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 7,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#3478F620',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
  },
  liveText: {
    color: '#76A7FF',
    fontSize: 9,
    fontWeight: '800',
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
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 21,
  },
  value: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 19,
  },
  variation: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    marginTop: 19,
  },
  variationText: {
    fontSize: 11,
    fontWeight: '800',
  },
  officialBadge: {
    backgroundColor: '#3478F620',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 7,
  },
  officialText: {
    color: '#76A7FF',
    fontSize: 10,
    fontWeight: '800',
  },
  selicDescription: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 8,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    padding: 13,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    marginTop: 3,
  },
  noticeText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    flex: 1,
  },
  footer: {
    textAlign: 'center',
    color: COLORS.muted,
    fontSize: 9,
    letterSpacing: 1.5,
    marginTop: 25,
  },
  bottomNav: {
    height: 68,
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: 5,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flex: 1,
  },
  navText: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },
});