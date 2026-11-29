import { supabase } from "../lib/supabase";

export type IbovespaPoint = {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  adjustedClose: number | null;
};

export type IbovespaHistory = {
  symbol: string;
  range: string;
  interval: string;
  count: number;
  history: IbovespaPoint[];
};

async function fetchIbovespaHistory(
  range: string
): Promise<IbovespaHistory> {
  const { data: sessionData } = await supabase.auth.getSession();

  const url = new URL(
    `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/market-history`
  );

  url.searchParams.set("range", range);

  const response = await fetch(url.toString(), {
    method: "GET",
    headers: {
      apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      ...(sessionData.session?.access_token
        ? { Authorization: `Bearer ${sessionData.session.access_token}` }
        : {}),
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.error || `Erro HTTP ${response.status}`);
  }

  return result as IbovespaHistory;
}

const pending = new Map<string, Promise<IbovespaHistory>>();

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Evita chamadas simultâneas idênticas e tenta de novo se a função falhar.
export function getIbovespaHistory(
  range: string = "3mo"
): Promise<IbovespaHistory> {
  const existing = pending.get(range);
  if (existing) return existing;

  const request = (async () => {
    try {
      return await fetchIbovespaHistory(range);
    } catch {
      await wait(1200);
      return await fetchIbovespaHistory(range);
    }
  })().finally(() => pending.delete(range));

  pending.set(range, request);
  return request;
}