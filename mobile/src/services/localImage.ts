import * as FileSystem from "expo-file-system";

export async function persistImageFromUri(sourceUri: string, cardId: string): Promise<string> {
  if (!FileSystem.documentDirectory) {
    return sourceUri;
  }

  const dir = `${FileSystem.documentDirectory}cards/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  const fileName = `${cardId}-${Date.now()}.jpg`;
  const destination = `${dir}${fileName}`;
  await FileSystem.copyAsync({ from: sourceUri, to: destination });
  return destination;
}
