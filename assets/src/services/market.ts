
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
