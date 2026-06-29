import type { PokemonCard, CardPrice } from "@/types/card";

export type TcgCardResponse = {
  data: Array<Record<string, unknown>>;
};

export async function fetchCardByName(
  name: string,
  apiKey: string,
): Promise<PokemonCard[]> {
  const url = new URL("https://api.pokemontcg.io/v2/cards");
  url.searchParams.set("q", `name:"${name}"`);

  const response = await fetch(url.toString(), {
    headers: {
      "X-Api-Key": apiKey
    }
  });

  if (!response.ok) {
    throw new Error(`TCG API error: ${response.status}`);
  }

  const payload = (await response.json()) as TcgCardResponse;
  return payload.data.map((card) => normalizeCard(card));
}

function normalizeCard(card: Record<string, unknown>): PokemonCard {
  const rawSupertype = String(card.supertype ?? "Pokemon");
  return {
    id: String(card.id ?? ""),
    name: String(card.name ?? ""),
    setId: String((card.set as { id?: string } | undefined)?.id ?? ""),
    number: String(card.number ?? ""),
    supertype: normalizeSupertype(rawSupertype),
    subtypes: toStringArray(card.subtypes),
    types: toStringArray(card.types),
    hp: card.hp ? String(card.hp) : undefined,
    stage: card.stage ? String(card.stage) : undefined,
    evolvesFrom: card.evolvesFrom ? String(card.evolvesFrom) : undefined,
    attacks: toAttacks(card.attacks),
    abilities: toAbilities(card.abilities),
    weaknesses: toStringArray(card.weaknesses),
    resistances: toStringArray(card.resistances),
    retreatCost: toStringArray(card.retreatCost),
    rules: toStringArray(card.rules),
    rarity: card.rarity ? String(card.rarity) : undefined,
    imageUrl: (card.images as { large?: string } | undefined)?.large,
    prices: toPrices(card),
    lastSyncedAt: new Date().toISOString()
  };
}

function normalizeSupertype(value: string): PokemonCard["supertype"] {
  const lower = value.toLowerCase();
  if (lower.includes("pok")) {
    return "Pokemon";
  }
  if (lower.includes("trainer")) {
    return "Trainer";
  }
  return "Energy";
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function toAttacks(value: unknown): PokemonCard["attacks"] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((attack) => ({
    name: String((attack as { name?: string }).name ?? ""),
    cost: toStringArray((attack as { cost?: unknown }).cost),
    damage: (attack as { damage?: unknown }).damage ? String((attack as { damage?: unknown }).damage) : undefined,
    text: (attack as { text?: unknown }).text ? String((attack as { text?: unknown }).text) : undefined
  }));
}

function toAbilities(value: unknown): PokemonCard["abilities"] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((ability) => ({
    name: String((ability as { name?: string }).name ?? ""),
    text: String((ability as { text?: string }).text ?? ""),
    type: String((ability as { type?: string }).type ?? "Ability") as PokemonCard["abilities"][number]["type"]
  }));
}

function toPrices(card: Record<string, unknown>): CardPrice[] {
  const prices: CardPrice[] = [];
  const currency = "USD";
  const updatedAt = new Date().toISOString();

  const tcgplayer = card.tcgplayer as { prices?: Record<string, { market?: number; low?: number; mid?: number; high?: number }> } | undefined;
  const cardmarket = card.cardmarket as { prices?: { averageSellPrice?: number; lowPrice?: number; trendPrice?: number; highPrice?: number } } | undefined;

  if (tcgplayer?.prices) {
    for (const [source, price] of Object.entries(tcgplayer.prices)) {
      prices.push({
        source: `tcgplayer:${source}`,
        market: price.market,
        low: price.low,
        mid: price.mid,
        high: price.high,
        currency,
        updatedAt
      });
    }
  }

  if (cardmarket?.prices) {
    prices.push({
      source: "cardmarket",
      market: cardmarket.prices.trendPrice,
      low: cardmarket.prices.lowPrice,
      mid: cardmarket.prices.averageSellPrice,
      high: cardmarket.prices.highPrice,
      currency: "EUR",
      updatedAt
    });
  }

  return prices;
}
