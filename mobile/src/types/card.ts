export type CardAttack = {
  name: string;
  cost: string[];
  damage?: string;
  text?: string;
};

export type CardAbility = {
  name: string;
  text: string;
  type: "Ability" | "VSTAR Power" | "Pok-Body" | "Pok-Power";
};

export type CardPrice = {
  source: string;
  market?: number;
  low?: number;
  mid?: number;
  high?: number;
  currency: string;
  updatedAt: string;
};

export type PokemonCard = {
  id: string;
  name: string;
  setId: string;
  number: string;
  supertype: "Pokemon" | "Trainer" | "Energy";
  subtypes: string[];
  types: string[];
  hp?: string;
  stage?: string;
  evolvesFrom?: string;
  attacks: CardAttack[];
  abilities: CardAbility[];
  weaknesses: string[];
  resistances: string[];
  retreatCost: string[];
  rules: string[];
  rarity?: string;
  imageUrl?: string;
  prices: CardPrice[];
  lastSyncedAt?: string;
};
