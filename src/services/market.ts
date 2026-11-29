const DOLLAR_URL =
  'https://economia.awesomeapi.com.br/json/last/USD-BRL';

const SELIC_URL =
  'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json';

export type DollarData = {
  bid: number;
  ask: number;
  pctChange: number;
  updatedAt: string;
};

export type SelicData = {
  value: number;
  date: string;
};

export async function getDollar(): Promise<DollarData> {
  const response = await fetch(DOLLAR_URL);

  if (!response.ok) {
    throw new Error('Não foi possível consultar o dólar.');
  }

  const data = await response.json();
  const quote = data.USDBRL;

  if (!quote) {
    throw new Error('Cotação do dólar indisponível.');
  }

  return {
    bid: Number(quote.bid),
    ask: Number(quote.ask),
    pctChange: Number(quote.pctChange),
    updatedAt: quote.create_date,
  };
}

export async function getSelic(): Promise<SelicData> {
  const response = await fetch(SELIC_URL);

  if (!response.ok) {
    throw new Error('Não foi possível consultar a Selic.');
  }

  const data = await response.json();

  if (!data.length) {
    throw new Error('Dados da Selic indisponíveis.');
  }

  return {
    value: Number(data[data.length - 1].valor),
    date: data[data.length - 1].data,
  };
}

export type HistoryPoint = {
  date: string;
  value: number;
};

const DOLLAR_HISTORY_URL =
  'https://economia.awesomeapi.com.br/json/daily/USD-BRL';

const SELIC_HISTORY_URL =
  'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados';

function pad(value: number) {
  return String(value).padStart(2, '0');
}

// days = quantidade de pregões mais recentes.
export async function getDollarHistory(days: number): Promise<HistoryPoint[]> {
  const response = await fetch(`${DOLLAR_HISTORY_URL}/${days}`);

  if (!response.ok) {
    throw new Error('Não foi possível consultar o histórico do dólar.');
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Histórico do dólar indisponível.');
  }

  return data
    .map((item: any) => {
      let date: string = String(item.create_date ?? '').slice(0, 10);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        const d = new Date(Number(item.timestamp) * 1000);
        date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
      }

      return { date, value: Number(item.bid) };
    })
    .filter(point => Number.isFinite(point.value))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// days = quantidade de dias corridos até hoje.
export async function getSelicHistory(days: number): Promise<HistoryPoint[]> {
  const end = new Date();
  const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);

  const format = (d: Date) =>
    `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;

  const url =
    `${SELIC_HISTORY_URL}?formato=json` +
    `&dataInicial=${format(start)}&dataFinal=${format(end)}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Não foi possível consultar o histórico da Selic.');
  }

  const data = await response.json();

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Histórico da Selic indisponível.');
  }

  return data
    .map((item: any) => {
      const [day, month, year] = String(item.data).split('/');
      return { date: `${year}-${month}-${day}`, value: Number(item.valor) };
    })
    .filter(point => Number.isFinite(point.value))
    .sort((a, b) => a.date.localeCompare(b.date));
}