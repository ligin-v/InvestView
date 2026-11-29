import React from 'react';
import HistoryCard, { type HistoryPoint } from './HistoryCard';
import { getIbovespaHistory } from '../services/ibovespa';

const PERIODS = [
  { label: '1S', key: '5d' },
  { label: '1M', key: '1mo' },
  { label: '3M', key: '3mo' },
];

async function loadIbovespa(range: string): Promise<HistoryPoint[]> {
  const result = await getIbovespaHistory(range);

  if (!result.history || result.history.length === 0) {
    throw new Error('Nenhum dado histórico encontrado.');
  }

  return result.history.map(point => ({
    date: point.date,
    value: point.close,
  }));
}

export default function HistoricalChart() {
  return (
    <HistoryCard
      title="Histórico do Ibovespa"
      subtitle="Evolução por pregão"
      periods={PERIODS}
      defaultPeriod="3mo"
      load={loadIbovespa}
      formatValue={value =>
        value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
      }
      firstLabel="Primeiro fechamento"
      lastLabel="Último fechamento"
    />
  );
}