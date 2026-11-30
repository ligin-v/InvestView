export type RankedStock = {
  symbol: string;
  name: string;
  sector: string | null;
  logoUrl: string | null;
  price: number;
  changePercent: number;
  volume: number | null;
};

export type RankingData = {
  updatedAt: string;
  gainers: RankedStock[];
  losers: RankedStock[];
};

const TIMEOUT_MS = 25000;

async function fetchRanking(): Promise<RankingData> {
  const url = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/market-ranking`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      },
      signal: controller.signal,
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      const base = result.error || `Erro HTTP ${response.status}`;
      throw new Error(result.detail ? `${base} (${result.detail})` : base);
    }

    return result as RankingData;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(
        "Tempo esgotado ao consultar o ranking. Tente novamente."
      );
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

let pending: Promise<RankingData> | null = null;

// Evita chamadas simultâneas. Sem nova tentativa automática: cada tentativa
// consome cota da API; o usuário pode tocar em "Atualizar".
export function getRanking(): Promise<RankingData> {
  if (pending) return pending;

  pending = fetchRanking().finally(() => {
    pending = null;
  });

  return pending;
}