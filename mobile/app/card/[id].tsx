import { useEffect, useState } from "react";
import { Image, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { getCardById, getDeckById, getLatestCardImagePath } from "@/storage/db";
import type { PokemonCard } from "@/types/card";

export default function CardDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const [card, setCard] = useState<PokemonCard | null>(null);
  const [image, setImage] = useState<string | null>(null);
  const [deck, setDeck] = useState<{ id: string; name: string; format: string; cards: Array<{ card_id: string; quantity: number; role?: string | null; payload_json: string }> } | null>(null);

  useEffect(() => {
    const id = params.id;
    if (!id) {
      return;
    }

    const deckData = getDeckById(id);
    if (deckData) {
      setDeck(deckData);
      setCard(null);
      setImage(null);
      return;
    }

    const storedCard = getCardById(id);
    setCard(storedCard);
    setDeck(null);
    setImage(getLatestCardImagePath(id));
  }, [params.id]);

  if (deck) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>{deck.name}</Text>
          <Text style={styles.text}>Formato: {deck.format}</Text>
          {deck.cards.map((entry) => {
            const item = JSON.parse(entry.payload_json) as PokemonCard;
            return (
              <View key={entry.card_id} style={styles.panel}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.text}>Quantita: {entry.quantity}</Text>
                <Text style={styles.text}>Ruolo: {entry.role ?? "n/a"}</Text>
              </View>
            );
          })}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!card) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <Text style={styles.title}>Carta non trovata</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{card.name}</Text>
        <Text style={styles.text}>{card.setId} #{card.number}</Text>
        {image ? <Image source={{ uri: image }} style={styles.image} /> : null}

        <View style={styles.panel}>
          <Text style={styles.name}>Dettagli</Text>
          <Text style={styles.text}>Supertype: {card.supertype}</Text>
          <Text style={styles.text}>Stage: {card.stage ?? "n/a"}</Text>
          <Text style={styles.text}>HP: {card.hp ?? "n/a"}</Text>
          <Text style={styles.text}>Rarita: {card.rarity ?? "n/a"}</Text>
        </View>

        <View style={styles.panel}>
          <Text style={styles.name}>Prezzi</Text>
          {card.prices.length === 0 ? (
            <Text style={styles.text}>Nessun prezzo disponibile.</Text>
          ) : (
            card.prices.map((price) => (
              <Text key={price.source} style={styles.text}>
                {price.source}: {price.market ?? price.mid ?? price.low ?? "n/a"} {price.currency}
              </Text>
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
  text: { color: "#94a3b8", lineHeight: 20 },
  name: { color: "#f8fafc", fontWeight: "700", fontSize: 18 },
  panel: {
    backgroundColor: "#0f172a",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
    gap: 8
  },
  image: { width: "100%", height: 320, borderRadius: 18, marginTop: 8 }
});
