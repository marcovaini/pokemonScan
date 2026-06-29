export const schema = {
  cards: `
    CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      set_id TEXT NOT NULL,
      number TEXT NOT NULL,
      supertype TEXT NOT NULL,
      subtype_json TEXT NOT NULL,
      type_json TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      image_url TEXT,
      last_synced_at TEXT NOT NULL
    );
  `,
  card_images: `
    CREATE TABLE IF NOT EXISTS card_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id TEXT NOT NULL,
      local_path TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `,
  market_prices: `
    CREATE TABLE IF NOT EXISTS market_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id TEXT NOT NULL,
      source TEXT NOT NULL,
      price_low REAL,
      price_mid REAL,
      price_high REAL,
      price_market REAL,
      currency TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `,
  collection_entries: `
    CREATE TABLE IF NOT EXISTS collection_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      card_id TEXT NOT NULL UNIQUE,
      quantity_owned INTEGER NOT NULL DEFAULT 1,
      condition TEXT,
      foil INTEGER NOT NULL DEFAULT 0,
      notes TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `,
  decks: `
    CREATE TABLE IF NOT EXISTS decks (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      format TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `,
  deck_cards: `
    CREATE TABLE IF NOT EXISTS deck_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deck_id TEXT NOT NULL,
      card_id TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      role TEXT,
      FOREIGN KEY (deck_id) REFERENCES decks(id),
      FOREIGN KEY (card_id) REFERENCES cards(id)
    );
  `
} as const;
