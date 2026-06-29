import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import { initializeDatabase, listCollectionEntries, saveCardImage, saveCardPrices, saveOrIncrementCollection, upsertCard } from "@/storage/db";
import { fetchCardByName } from "@/services/tcgApi";
import { persistImageFromUri } from "@/services/localImage";
import { buildBestDeck } from "@/domain/deckBuilder";
import { recognizeCardImage } from "@/services/ocr";
import type { PokemonCard } from "@/types/card";

const TCG_API_KEY = process.env.EXPO_PUBLIC_TCG_API_KEY ?? "";

export default function ScanScreen() {
  const cameraRef = useRef<CameraView | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [searchName, setSearchName] = useState("");
  const [ocrText, setOcrText] = useState("");
  const [results, setResults] = useState<PokemonCard[]>([]);
  const [collection, setCollection] = useState<PokemonCard[]>([]);
  const [selectedCard, setSelectedCard] = useState<PokemonCard | null>(null);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState("Pronto per la scansione.");

  useEffect(() => {
    initializeDatabase();
    refreshCollection();
  }, []);

  const deckRecommendation = useMemo(() => buildBestDeck(collection), [collection]);

  async function refreshCollection() {
    const rows = listCollectionEntries();
    const expanded = rows.flatMap((row) => {
      const card = JSON.parse(row.payload_json) as PokemonCard;
      return Array.from({ length: row.quantity_owned }, () => card);
    });
    setCollection(expanded);
  }

  async function handleSearch(nameOverride?: string) {
    const name = (nameOverride ?? searchName).trim();

    if (!TCG_API_KEY) {
      Alert.alert("API key mancante", "Imposta EXPO_PUBLIC_TCG_API_KEY per cercare su TCG API.");
      return;
    }

    if (!name) {
      Alert.alert("Nome richiesto", "Inserisci il nome della carta da cercare.");
      return;
    }

    setIsSearching(true);
    setMessage("Ricerca carta su TCG...");

    try {
      const cards = await fetchCardByName(name, TCG_API_KEY);
      setResults(cards);
      setSelectedCard(cards[0] ?? null);
      setMessage(cards.length > 0 ? `Trovate ${cards.length} carte.` : "Nessun risultato trovato.");
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Errore sconosciuto";
      Alert.alert("Errore TCG", detail);
      setMessage("Errore durante la ricerca.");
    } finally {
      setIsSearching(false);
    }
  }

  async function handleCapture() {
    if (!cameraRef.current) {
      return;
    }

    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!photo?.uri) {
        return;
      }
      setPhotoUri(photo.uri);
      setMessage("Foto acquisita. Avvio OCR automatico...");
      await handleOcrAndSearch(photo.uri);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Errore sconosciuto";
      Alert.alert("Errore foto", detail);
    }
  }

  async function handleOcrAndSearch(uri: string) {
    setIsProcessing(true);
    try {
      const result = await recognizeCardImage(uri);
      if (result.rawText) {
        setOcrText(result.rawText);
      }
      if (result.suggestedName) {
        setSearchName(result.suggestedName);
        setMessage(`OCR: ${result.suggestedName} (${Math.round(result.confidence)}%)`);
        await handleSearch(result.suggestedName);
      } else {
        setMessage("OCR completato ma il nome non e stato riconosciuto con sufficiente precisione.");
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Errore sconosciuto";
      setMessage("OCR non disponibile, usa la ricerca manuale.");
      Alert.alert("OCR", detail);
    } finally {
      setIsProcessing(false);
    }
  }

  async function handleSaveSelectedCard() {
    if (!selectedCard) {
      Alert.alert("Carta non selezionata", "Seleziona prima una carta dai risultati TCG.");
      return;
    }

    setIsSaving(true);
    try {
      upsertCard(selectedCard);
      saveCardPrices(selectedCard);
      saveOrIncrementCollection(selectedCard.id);

      if (photoUri) {
        const storedPath = await persistImageFromUri(photoUri, selectedCard.id);
        saveCardImage(selectedCard.id, storedPath);
      }

      await refreshCollection();
      setMessage(`Carta salvata: ${selectedCard.name}`);
      Alert.alert("Salvata", `${selectedCard.name} e stata aggiunta all'archivio locale.`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Errore sconosciuto";
      Alert.alert("Errore salvataggio", detail);
    } finally {
      setIsSaving(false);
    }
  }

  if (!permission) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator color="#f59e0b" />
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <Text style={styles.title}>PokemonScan</Text>
        <Text style={styles.subtitle}>Serve il permesso fotocamera per scansionare le carte.</Text>
        <Pressable style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>Abilita fotocamera</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>PokemonScan</Text>
        <Text style={styles.subtitle}>{message}</Text>

        <View style={styles.cameraBox}>
          <CameraView ref={cameraRef} style={styles.camera} facing="back" />
        </View>

        <View style={styles.row}>
          <Pressable style={styles.primaryButton} onPress={handleCapture}>
            <Text style={styles.primaryButtonText}>{isProcessing ? "OCR..." : "Scatta e riconosci"}</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={handleSaveSelectedCard}>
            <Text style={styles.secondaryButtonText}>{isSaving ? "Salvataggio..." : "Salva carta"}</Text>
          </Pressable>
        </View>

        {photoUri ? <Image source={{ uri: photoUri }} style={styles.preview} /> : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Ricerca TCG</Text>
          <TextInput
            style={styles.input}
            placeholder="Nome carta"
            placeholderTextColor="#64748b"
            value={searchName}
            onChangeText={setSearchName}
          />
          <Pressable style={styles.primaryButton} onPress={() => handleSearch()}>
            <Text style={styles.primaryButtonText}>{isSearching ? "Cerco..." : "Cerca su TCG"}</Text>
          </Pressable>
        </View>

        {ocrText ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Testo OCR</Text>
            <Text style={styles.resultMeta}>{ocrText}</Text>
          </View>
        ) : null}

        {results.length > 0 ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Risultati</Text>
            {results.map((item) => (
              <Pressable
                key={item.id}
                style={[styles.resultItem, selectedCard?.id === item.id && styles.resultItemSelected]}
                onPress={() => setSelectedCard(item)}
              >
                <Text style={styles.resultName}>{item.name}</Text>
                <Text style={styles.resultMeta}>{item.setId} #{item.number}</Text>
                <Text style={styles.resultMeta}>{item.prices[0]?.market ? `Prezzo: ${item.prices[0].market} ${item.prices[0].currency}` : "Prezzo non disponibile"}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.panel}>
          <Text style={styles.panelTitle}>Archivio locale</Text>
          <Text style={styles.resultMeta}>Carte in collezione: {collection.length}</Text>
          <Text style={styles.resultMeta}>Deck stimato: {deckRecommendation.cards.length} carte</Text>
        </View>

        <Pressable style={styles.secondaryButton} onPress={() => router.push("/archive")}>
          <Text style={styles.secondaryButtonText}>Vai all'archivio</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#081120"
  },
  container: {
    padding: 16,
    gap: 14
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#081120",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16
  },
  title: {
    fontSize: 34,
    fontWeight: "800",
    color: "#f8fafc"
  },
  subtitle: {
    color: "#cbd5e1",
    lineHeight: 22
  },
  cameraBox: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    height: 280,
    backgroundColor: "#0f172a"
  },
  camera: {
    flex: 1
  },
  row: {
    flexDirection: "row",
    gap: 12
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#f59e0b",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center"
  },
  primaryButtonText: {
    color: "#111827",
    fontWeight: "800"
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#1e293b",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155"
  },
  secondaryButtonText: {
    color: "#e2e8f0",
    fontWeight: "700"
  },
  preview: {
    width: "100%",
    height: 240,
    borderRadius: 18
  },
  panel: {
    backgroundColor: "#0f172a",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1f2937",
    gap: 10
  },
  panelTitle: {
    color: "#f8fafc",
    fontSize: 18,
    fontWeight: "700"
  },
  input: {
    backgroundColor: "#111827",
    color: "#f8fafc",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#334155"
  },
  resultItem: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: "#111827",
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 10
  },
  resultItemSelected: {
    borderColor: "#f59e0b"
  },
  resultName: {
    color: "#f8fafc",
    fontWeight: "700",
    marginBottom: 4
  },
  resultMeta: {
    color: "#94a3b8",
    fontSize: 13,
    lineHeight: 18
  }
});
