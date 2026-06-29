import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { buildBestDeck } from "@/domain/deckBuilder";
import { listCollectionEntries, listDecks, saveDeck } from "@/storage/db";
import type { PokemonCard } from "@/types/card";

export default function DecksScreen() {
  const [collection, setCollection] = useState<PokemonCard[]>([]);
  const [savedDecks, setSavedDecks] = useState<Array<{ id: string; name: string; format: string; total_cards: number; updated_at: string }>>([]);

  useEffect(() => {
    refresh();
  }, []);

  function refresh() {
    const rows = listCollectionEntries();
    const expanded = rows.flatMap((row) => {
      const card = JSON.parse(row.payload_json) as PokemonCard;
      return Array.from({ length: row.quantity_owned }, () => card);
    });
    setCollection(expanded);
    setSavedDecks(listDecks());
  }

  const recommendation = useMemo(() => buildBestDeck(collection), [collection]);

  function handleSaveRecommendedDeck() {
    if (collection.length === 0) {
      Alert.alert("Archivio vuoto", "Salva almeno una carta prima di generare un mazzo.");
      return;
    }

    saveDeck({
      id: `deck-${Date.now()}`,
      name: `Deck consigliato ${new Date().toLocaleDateString("it-IT")}`,
      format: "Standard",
      cards: recommendation.slots.map((slot) => ({ card: slot.card, quantity: slot.quantity, role: slot.role }))
    });

    refresh();
    Alert.alert("Deck salvato", "Il mazzo consigliato e stato salvato localmente.");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Mazzi</Text>
        <Text style={styles.text}>Archivio disponibile: {collection.length} carte</Text>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Consiglio attuale</Text>
          <Text style={styles.text}>Archetipo: {recommendation.archetype}</Text>
          <Text style={styles.text}>Score: {recommendation.score}</Text>
          {recommendation.notes.map((note) => (
            <Text key={note} style={styles.text}>{note}</Text>
          ))}
          <Pressable style={styles.primaryButton} onPress={handleSaveRecommendedDeck}>
            <Text style={styles.primaryButtonText}>Salva mazzo consigliato</Text>
          </Pressable>
        </View>

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Mazzi salvati</Text>
          {savedDecks.length === 0 ? (
            <Text style={styles.text}>Nessun mazzo salvato ancora.</Text>
          ) : (
            savedDecks.map((deck) => (
              <Pressable key={deck.id} style={styles.deckItem} onPress={() => router.push(`/card/${deck.id}`)}>
                <Text style={styles.deckName}>{deck.name}</Text>
                <Text style={styles.text}>{deck.format}</Text>
                <Text style={styles.text}>{deck.total_cards} carte</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#081120" },
  container: { padding: 16, gap: 12 },
  title: { color: "#f8fafc", fontSize: 30, fontWeight: "800" },
  panel: {
    backgroundColor: "#0f172a",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
    gap: 10
  },
  panelTitle: { color: "#f8fafc", fontSize: 18, fontWeight: "700" },
  text: { color: "#94a3b8", lineHeight: 20 },
  primaryButton: {
    marginTop: 6,
    backgroundColor: "#f59e0b",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center"
  },
  primaryButtonText: { color: "#111827", fontWeight: "800" },
  deckItem: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    gap: 4
  },
  deckName: { color: "#f8fafc", fontWeight: "700" },
  textSmall: { color: "#94a3b8" }
});

