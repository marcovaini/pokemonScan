import * as SQLite from "expo-sqlite";
import { schema } from "./schema";
import type { PokemonCard } from "@/types/card";

const db = SQLite.openDatabaseSync("pokemonscan.db");

export type StoredCardRow = {
  id: string;
  name: string;
  set_id: string;
  number: string;
  supertype: string;
  subtype_json: string;
  type_json: string;
  payload_json: string;
  image_url?: string | null;
  last_synced_at: string;
};

export type CollectionEntryRow = {
  card_id: string;
  quantity_owned: number;
  payload_json: string;
};

export type DeckRow = {
  id: string;
  name: string;
  format: string;
  created_at: string;
  updated_at: string;
  total_cards: number;
};

export type DeckCardRow = {
  card_id: string;
  quantity: number;
  role?: string | null;
  payload_json: string;
};

export function initializeDatabase(): void {
  db.execSync(schema.cards);
  db.execSync(schema.card_images);
  db.execSync(schema.market_prices);
  db.execSync(schema.collection_entries);
  db.execSync(schema.decks);
  db.execSync(schema.deck_cards);
}

export function upsertCard(card: PokemonCard): void {
  db.runSync(
    `INSERT INTO cards (id, name, set_id, number, supertype, subtype_json, type_json, payload_json, image_url, last_synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       set_id = excluded.set_id,
       number = excluded.number,
       supertype = excluded.supertype,
       subtype_json = excluded.subtype_json,
       type_json = excluded.type_json,
       payload_json = excluded.payload_json,
       image_url = excluded.image_url,
       last_synced_at = excluded.last_synced_at;`,
    [
      card.id,
      card.name,
      card.setId,
      card.number,
      card.supertype,
      JSON.stringify(card.subtypes),
      JSON.stringify(card.types),
      JSON.stringify(card),
      card.imageUrl ?? null,
      card.lastSyncedAt ?? new Date().toISOString()
    ]
  );
}

export function saveCardImage(cardId: string, localPath: string): void {
  db.runSync(
    `INSERT INTO card_images (card_id, local_path, created_at) VALUES (?, ?, ?);`,
    [cardId, localPath, new Date().toISOString()]
  );
}

export function saveCardPrices(card: PokemonCard): void {
  for (const price of card.prices) {
    db.runSync(
      `INSERT INTO market_prices (card_id, source, price_low, price_mid, price_high, price_market, currency, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        card.id,
        price.source,
        price.low ?? null,
        price.mid ?? null,
        price.high ?? null,
        price.market ?? null,
        price.currency,
        price.updatedAt
      ]
    );
  }
}

export function saveOrIncrementCollection(cardId: string): void {
  db.runSync(
    `INSERT INTO collection_entries (card_id, quantity_owned, condition, foil, notes, updated_at)
     VALUES (?, 1, NULL, 0, NULL, ?)
     ON CONFLICT(card_id) DO UPDATE SET
       quantity_owned = quantity_owned + 1,
       updated_at = excluded.updated_at;`,
    [cardId, new Date().toISOString()]
  );
}

export function saveDeck(deck: {
  id: string;
  name: string;
  format: string;
  cards: Array<{ card: PokemonCard; quantity: number; role?: string }>;
}): void {
  const now = new Date().toISOString();
  db.runSync(
    `INSERT INTO decks (id, name, format, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       name = excluded.name,
       format = excluded.format,
       updated_at = excluded.updated_at;`,
    [deck.id, deck.name, deck.format, now, now]
  );

  db.runSync(`DELETE FROM deck_cards WHERE deck_id = ?;`, [deck.id]);

  for (const entry of deck.cards) {
    db.runSync(
      `INSERT INTO deck_cards (deck_id, card_id, quantity, role) VALUES (?, ?, ?, ?);`,
      [deck.id, entry.card.id, entry.quantity, entry.role ?? null]
    );
  }
}

export function listStoredCards(): StoredCardRow[] {
  return db.getAllSync<StoredCardRow>(
    `SELECT id, name, set_id, number, supertype, subtype_json, type_json, payload_json, image_url, last_synced_at
     FROM cards
     ORDER BY last_synced_at DESC;`
  );
}

export function listCollectionEntries(): CollectionEntryRow[] {
  return db.getAllSync<CollectionEntryRow>(
    `SELECT ce.card_id, ce.quantity_owned, c.payload_json
     FROM collection_entries ce
     JOIN cards c ON c.id = ce.card_id
     ORDER BY ce.updated_at DESC;`
  );
}

export function getStoredCardCount(): number {
  const result = db.getFirstSync<{ total: number }>(`SELECT COUNT(*) as total FROM cards;`);
  return result?.total ?? 0;
}

export function getCardById(cardId: string): PokemonCard | null {
  const row = db.getFirstSync<{ payload_json: string }>(`SELECT payload_json FROM cards WHERE id = ?;`, [cardId]);
  return row ? (JSON.parse(row.payload_json) as PokemonCard) : null;
}

export function getLatestCardImagePath(cardId: string): string | null {
  const row = db.getFirstSync<{ local_path: string }>(
    `SELECT local_path FROM card_images WHERE card_id = ? ORDER BY created_at DESC LIMIT 1;`,
    [cardId]
  );
  return row?.local_path ?? null;
}

export function listDecks(): DeckRow[] {
  return db.getAllSync<DeckRow>(
    `SELECT d.id, d.name, d.format, d.created_at, d.updated_at, COALESCE(SUM(dc.quantity), 0) as total_cards
     FROM decks d
     LEFT JOIN deck_cards dc ON dc.deck_id = d.id
     GROUP BY d.id, d.name, d.format, d.created_at, d.updated_at
     ORDER BY d.updated_at DESC;`
  );
}

export function getDeckById(deckId: string): { id: string; name: string; format: string; cards: DeckCardRow[] } | null {
  const deck = db.getFirstSync<{ id: string; name: string; format: string }>(
    `SELECT id, name, format FROM decks WHERE id = ?;`,
    [deckId]
  );

  if (!deck) {
    return null;
  }

  const cards = db.getAllSync<DeckCardRow>(
    `SELECT dc.card_id, dc.quantity, dc.role, c.payload_json
     FROM deck_cards dc
     JOIN cards c ON c.id = dc.card_id
     WHERE dc.deck_id = ?;`,
    [deckId]
  );

  return { ...deck, cards };
}

export function getDatabase() {
  return db;
}
