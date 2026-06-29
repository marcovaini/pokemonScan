import type { PokemonCard } from "@/types/card";
import { POKEMON_TCG_RULES } from "./rules";

export type DeckSlot = {
  card: PokemonCard;
  quantity: number;
  role: string;
};

export type DeckRecommendation = {
  cards: PokemonCard[];
  slots: DeckSlot[];
  score: number;
  archetype: string;
  notes: string[];
};

export function buildBestDeck(
  collection: PokemonCard[],
  format: "Standard" | "Expanded" | "Unlimited" = "Standard",
): DeckRecommendation {
  const counts = countCopies(collection);
  const uniqueCards = [...counts.values()].map((entry) => entry.card);
  const pokemon = uniqueCards.filter((card) => card.supertype === "Pokemon");
  const energy = uniqueCards.filter((card) => card.supertype === "Energy");
  const trainers = uniqueCards.filter((card) => card.supertype === "Trainer");

  const archetype = chooseArchetype(pokemon);
  const pokemonTarget = Math.min(18, Math.max(12, Math.ceil(collection.length / 5)));
  const trainerTarget = Math.min(28, Math.max(18, 60 - pokemonTarget - 12));
  const energyTarget = Math.max(0, 60 - pokemonTarget - trainerTarget);

  const pokemonSlots = allocateSlots(pokemon, counts, pokemonTarget, archetype, "attacker");
  const trainerSlots = allocateTrainerSlots(trainers, counts, trainerTarget);
  const energySlots = allocateEnergySlots(energy, counts, energyTarget, archetype);

  const slots = [...pokemonSlots, ...trainerSlots, ...energySlots];
  const deckCards = expandSlots(slots).slice(0, POKEMON_TCG_RULES.deckSize);
  const finalSlots = compressSlots(deckCards, slots);
  const score = calculateScore(deckCards, archetype, collection.length);

  const notes = [
    `Formato: ${format}`,
    `Archetipo stimato: ${archetype}`,
    `Carte analizzate: ${collection.length}`,
    `Carte proposte: ${deckCards.length}`,
    `Pokemon: ${pokemon.length} - Trainer: ${trainers.length} - Energy: ${energy.length}`
  ];

  return {
    cards: deckCards,
    slots: finalSlots,
    score,
    archetype,
    notes
  };
}

function countCopies(cards: PokemonCard[]): Map<string, { card: PokemonCard; quantity: number }> {
  const counts = new Map<string, { card: PokemonCard; quantity: number }>();
  for (const card of cards) {
    const current = counts.get(card.id);
    if (current) {
      current.quantity += 1;
    } else {
      counts.set(card.id, { card, quantity: 1 });
    }
  }
  return counts;
}

function chooseArchetype(pokemon: PokemonCard[]): string {
  if (pokemon.length === 0) {
    return "Collection mix";
  }

  const typeScores = new Map<string, number>();
  for (const card of pokemon) {
    const score = scorePokemon(card);
    const types = card.types.length > 0 ? card.types : ["Colorless"];
    for (const type of types) {
      typeScores.set(type, (typeScores.get(type) ?? 0) + score);
    }
  }

  return [...typeScores.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Colorless";
}

function allocateSlots(
  cards: PokemonCard[],
  counts: Map<string, { card: PokemonCard; quantity: number }>,
  target: number,
  archetype: string,
  role: string,
): DeckSlot[] {
  const sorted = cards
    .map((card) => ({ card, score: scorePokemon(card) + typeAffinity(card, archetype) }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.card);

  return distributeCopies(sorted, counts, target, role);
}

function allocateTrainerSlots(cards: PokemonCard[], counts: Map<string, { card: PokemonCard; quantity: number }>, target: number): DeckSlot[] {
  const sorted = cards
    .map((card) => ({ card, score: scoreTrainer(card) }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.card);

  return distributeCopies(sorted, counts, target, "support");
}

function allocateEnergySlots(cards: PokemonCard[], counts: Map<string, { card: PokemonCard; quantity: number }>, target: number, archetype: string): DeckSlot[] {
  const sorted = cards
    .map((card) => ({ card, score: typeAffinity(card, archetype) + (card.types.length === 0 ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .map((item) => item.card);

  return distributeCopies(sorted, counts, target, "energy");
}

function distributeCopies(
  cards: PokemonCard[],
  counts: Map<string, { card: PokemonCard; quantity: number }>,
  target: number,
  role: string,
): DeckSlot[] {
  const slots: DeckSlot[] = [];
  let total = 0;

  for (const card of cards) {
    if (total >= target) {
      break;
    }

    const available = counts.get(card.id)?.quantity ?? 0;
    const quantity = Math.min(available, 4, target - total);
    if (quantity <= 0) {
      continue;
    }

    total += quantity;
    slots.push({ card, quantity, role });
  }

  return slots;
}

function scorePokemon(card: PokemonCard): number {
  const hp = Number.parseInt(card.hp ?? "0", 10) || 0;
  const retreatPenalty = card.retreatCost.length;
  const attackScore = card.attacks.length * 3;
  const stageBonus = card.stage === "Basic" ? 6 : card.stage === "Stage 1" ? 4 : card.stage === "Stage 2" ? 2 : 1;
  const evolutionBonus = card.evolvesFrom ? 2 : 0;
  const typeBonus = card.types.length > 0 ? 2 : 0;
  return Math.round(hp / 10) + attackScore + stageBonus + evolutionBonus + typeBonus - retreatPenalty;
}

function scoreTrainer(card: PokemonCard): number {
  const subtype = card.subtypes.join(" ").toLowerCase();
  if (subtype.includes("supporter")) {
    return 10;
  }
  if (subtype.includes("item")) {
    return 8;
  }
  if (subtype.includes("tool")) {
    return 6;
  }
  if (subtype.includes("stadium")) {
    return 5;
  }
  return 4;
}

function typeAffinity(card: PokemonCard, archetype: string): number {
  return card.types.includes(archetype) ? 5 : 0;
}

function expandSlots(slots: DeckSlot[]): PokemonCard[] {
  const cards: PokemonCard[] = [];
  for (const slot of slots) {
    for (let index = 0; index < slot.quantity; index += 1) {
      cards.push(slot.card);
    }
  }
  return cards;
}

function compressSlots(cards: PokemonCard[], originalSlots: DeckSlot[]): DeckSlot[] {
  const quantities = new Map<string, { card: PokemonCard; quantity: number; role: string }>();

  for (const slot of originalSlots) {
    quantities.set(slot.card.id, { card: slot.card, quantity: 0, role: slot.role });
  }

  for (const card of cards) {
    const existing = quantities.get(card.id);
    if (existing) {
      existing.quantity += 1;
    }
  }

  return [...quantities.values()].filter((entry) => entry.quantity > 0);
}

function calculateScore(cards: PokemonCard[], archetype: string, poolSize: number): number {
  const base = cards.length;
  const archetypeBonus = archetype === "Collection mix" ? 0 : 15;
  const poolBonus = Math.min(poolSize, 40);
  return base + archetypeBonus + poolBonus;
}
