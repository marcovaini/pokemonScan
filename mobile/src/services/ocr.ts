import * as FileSystem from "expo-file-system";

export type OCRRecognitionResult = {
  rawText: string;
  suggestedName: string;
  confidence: number;
};

export async function recognizeCardImage(sourceUri: string): Promise<OCRRecognitionResult> {
  const apiUrl = process.env.EXPO_PUBLIC_OCR_API_URL ?? "";

  if (!apiUrl) {
    throw new Error("EXPO_PUBLIC_OCR_API_URL non configurato");
  }

  const imageBase64 = await readImageAsBase64(sourceUri);
  const response = await fetch(`${apiUrl.replace(/\/$/, "")}/ocr`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ imageBase64 })
  });

  if (!response.ok) {
    throw new Error(`OCR backend error: ${response.status}`);
  }

  return (await response.json()) as OCRRecognitionResult;
}

async function readImageAsBase64(uri: string): Promise<string> {
  return FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64
  });
}
