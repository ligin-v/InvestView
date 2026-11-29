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

export async function getIbovespaHistory(
  range: string = "3mo"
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

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.error || `Erro HTTP ${response.status}`
    );
  }

  return result as IbovespaHistory;
}
