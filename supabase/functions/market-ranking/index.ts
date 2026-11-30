// Edge Function: ranking das maiores altas e baixas da B3 no último pregão.
// Usa o endpoint /api/quote/list da brapi (ordenável por variação do dia).
// O token (secret BRAPI_TOKEN) é opcional e fica só no servidor, fora do app.

const BRAPI_LIST_URL = "https://brapi.dev/api/quote/list";

// Ignora papéis com pouquíssima negociação, que distorcem o ranking
// (variações enormes com poucos negócios). Ajuste se quiser.
const MIN_VOLUME = 100_000;
const TOP = 10;
const BRAPI_TIMEOUT_MS = 10_000;

// Guarda o último resultado na memória da função para não gastar a cota da
// brapi a cada abertura do app.
const CACHE_TTL_MS = 10 * 60 * 1000;
let cache: { at: number; body: unknown } | null = null;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
      "Cache-Control": status === 200 ? "public, max-age=600" : "no-store",
    },
  });
}

class BrapiError extends Error {
  constructor(public status: number) {
    super(`brapi respondeu HTTP ${status}`);
  }
}

type BrapiItem = {
  stock: string;
  name?: string | null;
  close?: number | null;
  change?: number | null; // variação percentual no dia
  volume?: number | null;
  sector?: string | null;
  logo?: string | null;
};

async function fetchSorted(token: string | undefined, order: "asc" | "desc") {
  const url = new URL(BRAPI_LIST_URL);
  url.searchParams.set("type", "stock");
  url.searchParams.set("sortBy", "change");
  url.searchParams.set("sortOrder", order);
  url.searchParams.set("limit", "100");
  url.searchParams.set("page", "1");

  const response = await fetch(url.toString(), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal: AbortSignal.timeout(BRAPI_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new BrapiError(response.status);
  }

  const data = await response.json();

  return {
    items: (data.stocks ?? []) as BrapiItem[],
    requestedAt: data.requestedAt as string | undefined,
  };
}

function pick(items: BrapiItem[], direction: "up" | "down") {
  return items
    .filter(
      (item) =>
        typeof item.change === "number" &&
        typeof item.close === "number" &&
        item.close > 0 &&
        (item.volume ?? 0) >= MIN_VOLUME &&
        (direction === "up" ? item.change > 0 : item.change < 0),
    )
    .slice(0, TOP)
    .map((item) => ({
      symbol: item.stock,
      name: item.name ?? item.stock,
      sector: item.sector ?? null,
      logoUrl: item.logo ?? null,
      price: item.close as number,
      changePercent: item.change as number,
      volume: item.volume ?? null,
    }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Opcional: o endpoint de lista não exige token.
  const token = Deno.env.get("BRAPI_TOKEN") || undefined;

  if (cache && Date.now() - cache.at < CACHE_TTL_MS) {
    return json(cache.body);
  }

  try {
    // Em sequência (não em paralelo) para não estourar o limite por minuto.
    const desc = await fetchSorted(token, "desc");
    const asc = await fetchSorted(token, "asc");

    const body = {
      updatedAt: desc.requestedAt ?? new Date().toISOString(),
      gainers: pick(desc.items, "up"),
      losers: pick(asc.items, "down"),
    };

    cache = { at: Date.now(), body };
    return json(body);
  } catch (error) {
    console.error("market-ranking:", error);

    // Se a brapi falhou mas há um resultado antigo, devolve o antigo.
    if (cache) return json(cache.body);

    if (error instanceof BrapiError && error.status === 429) {
      return json(
        {
          error:
            "Limite de consultas da brapi atingido. Tente novamente em alguns minutos.",
          detail: error.message,
        },
        429,
      );
    }

    if (error instanceof DOMException && error.name === "TimeoutError") {
      return json(
        {
          error: "A brapi demorou demais para responder. Tente novamente.",
          detail: "tempo esgotado (10 s)",
        },
        504,
      );
    }

    return json(
      {
        error: "Não foi possível consultar o ranking de ações.",
        detail: error instanceof Error ? error.message : String(error),
      },
      502,
    );
  }
});