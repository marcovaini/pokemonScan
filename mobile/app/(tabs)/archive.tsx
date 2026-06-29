import { useEffect, useState } from "react";
import { Alert, FlatList, Image, Pressable, SafeAreaView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { getLatestCardImagePath, listStoredCards, saveOrIncrementCollection } from "@/storage/db";
import type { PokemonCard } from "@/types/card";

export default function ArchiveScreen() {
  const [cards, setCards] = useState<PokemonCard[]>([]);

  useEffect(() => {
    loadCards();
  }, []);

  function loadCards() {
    const rows = listStoredCards();
    setCards(rows.map((row) => JSON.parse(row.payload_json) as PokemonCard));
  }

  function handleAddCopy(cardId: string) {
    saveOrIncrementCollection(cardId);
    Alert.alert("Aggiornato", "Una copia e stata aggiunta alla collezione locale.");
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <FlatList
        contentContainerStyle={styles.container}
        data={cards}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<Text style={styles.title}>Archivio</Text>}
        renderItem={({ item }) => {
          const image = getLatestCardImagePath(item.id);
          return (
            <Pressable style={styles.card} onPress={() => router.push(`/card/${item.id}`)}>
              {image ? <Image source={{ uri: image }} style={styles.thumb} /> : <View style={styles.thumbPlaceholder} />}
              <View style={styles.meta}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.text}>{item.setId} #{item.number}</Text>
                <Text style={styles.text}>{item.supertype}</Text>
                <Pressable style={styles.smallButton} onPress={() => handleAddCopy(item.id)}>
                  <Text style={styles.smallButtonText}>+1 copia</Text>
                </Pressable>
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={<Text style={styles.empty}>Nessuna carta salvata ancora.</Text>}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#081120" },
  container: { padding: 16, gap: 12 },
  title: { color: "#f8fafc", fontSize: 30, fontWeight: "800", marginBottom: 8 },
  card: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#0f172a",
    borderWidth: 1,
    borderColor: "#1f2937",
    borderRadius: 18,
    padding: 12
  },
  thumb: { width: 84, height: 118, borderRadius: 12, backgroundColor: "#111827" },
  thumbPlaceholder: { width: 84, height: 118, borderRadius: 12, backgroundColor: "#111827" },
  meta: { flex: 1, gap: 4 },
  name: { color: "#f8fafc", fontWeight: "700", fontSize: 16 },
  text: { color: "#94a3b8" },
  smallButton: {
    alignSelf: "flex-start",
    marginTop: 6,
    backgroundColor: "#1e293b",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#334155",
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  smallButtonText: { color: "#e2e8f0", fontWeight: "700" },
  empty: { color: "#94a3b8", textAlign: "center", marginTop: 40 }
});
