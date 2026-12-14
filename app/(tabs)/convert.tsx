import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import * as MediaLibrary from "expo-media-library";
import { colors } from "@/theme";
import { decodePairingKey, decryptPayload, encryptPayload } from "@/companionCrypto";

const STORAGE_KEY = "playit.desktop.connection";
type Connection = { baseUrl: string; token: string; key: string };
type Job = { jobId: string; status: string; progress: number; message?: string; filename?: string; format?: string };
type Envelope = { nonce: string; ciphertext: string };

export default function ConvertScreen() {
  const [format, setFormat] = useState("mp4");
  const [codec, setCodec] = useState("H.264");
  const [job, setJob] = useState<Job | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const request = async <T,>(connection: Connection, path: string, body: unknown): Promise<T> => {
    const key = decodePairingKey(connection.key);
    const envelope = await encryptPayload(key, { ...(body as Record<string, unknown>), token: connection.token });
    const response = await fetch(connection.baseUrl + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(envelope),
    });
    const result = await response.json() as Envelope | { error?: string };
    if (!response.ok) throw new Error((result as { error?: string }).error || "Desktop request failed.");
    return decryptPayload<T>(key, result as Envelope);
  };

  const start = async () => {
    setBusy(true);
    setMessage("");
    setJob(null);
    try {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (!saved) throw new Error("Pair your phone with a Windows PC in the Connect tab first.");
      const connection = JSON.parse(saved) as Connection;
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["video/*", "audio/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      if (asset.size && asset.size > 36 * 1024 * 1024) {
        throw new Error("For this first release, choose a file smaller than 36 MB.");
      }
      const dataBase64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      if (dataBase64.length > 48 * 1024 * 1024) throw new Error("File exceeds the 36 MB transfer limit.");
      const started = await request<{ jobId: string; status: string }>(connection, "/api/convert/start", {
        filename: asset.name,
        format,
        codec,
        dataBase64,
      });
      let current: Job = { ...started, progress: 0, filename: asset.name, format };
      setJob(current);
      for (let attempt = 0; attempt < 300; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        current = await request<Job>(connection, "/api/convert/status", { jobId: started.jobId });
        setJob(current);
        if (current.status === "completed") {
          const result = await request<{ filename: string; dataBase64: string; sizeBytes: number }>(
            connection, "/api/convert/result", { jobId: started.jobId },
          );
          const safeName = result.filename.replace(/[^a-zA-Z0-9._-]/g, "_");
          const outputUri = (FileSystem.documentDirectory || FileSystem.cacheDirectory || "") + safeName;
          if (!outputUri) throw new Error("Android storage is unavailable.");
          await FileSystem.writeAsStringAsync(outputUri, result.dataBase64, {
            encoding: FileSystem.EncodingType.Base64,
          });
          let savedToLibrary = false;
          try {
            const permission = await MediaLibrary.requestPermissionsAsync();
            if (permission.granted) {
              await MediaLibrary.createAssetAsync(outputUri);
              savedToLibrary = true;
            }
          } catch {
            // Keep the private app copy if media-library saving is unavailable.
          }
          setMessage(savedToLibrary
            ? "Conversion complete. Saved to your Android media library: " + safeName
            : "Conversion complete. Saved in Playit Mobile private storage: " + safeName);
          return;
        }
        if (current.status === "failed" || current.status === "cancelled") {
          throw new Error(current.message || "Conversion did not complete.");
        }
      }
      throw new Error("Conversion is taking too long. Check the Windows app and reconnect.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not convert this file.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    try {
      const saved = await SecureStore.getItemAsync(STORAGE_KEY);
      if (saved && job?.jobId) {
        await request(JSON.parse(saved) as Connection, "/api/convert/cancel", { jobId: job.jobId });
      }
      setJob((value) => value ? { ...value, status: "cancelled", message: "Cancelled" } : value);
    } catch {
      setMessage("Could not send cancellation to the desktop.");
    }
  };

  const formats = ["mp4", "mkv", "webm", "mp3", "aac", "wav", "flac", "ogg", "m4a"];
  const codecs = ["H.264", "H.265", "VP9", "AV1"];
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.title}>Desktop Converter</Text>
      <Text style={s.body}>Choose media on your phone. Your paired Windows PC performs the FFmpeg conversion and sends the result back over the encrypted local connection.</Text>
      <View style={s.card}>
        <Text style={s.label}>Output format</Text>
        <View style={s.choices}>{formats.map((item) => (
          <Pressable key={item} onPress={() => setFormat(item)} style={[s.choice, format === item && s.selected]}>
            <Text style={[s.choiceText, format === item && s.selectedText]}>{item.toUpperCase()}</Text>
          </Pressable>
        ))}</View>
        {!["mp3", "aac", "wav", "flac", "ogg", "m4a"].includes(format) && <>
          <Text style={s.label}>Video codec</Text>
          <View style={s.choices}>{codecs.map((item) => (
            <Pressable key={item} onPress={() => setCodec(item)} style={[s.choice, codec === item && s.selected]}>
              <Text style={[s.choiceText, codec === item && s.selectedText]}>{item}</Text>
            </Pressable>
          ))}</View>
        </>}
        <Text style={s.note}>Initial transfer limit: 36 MB per file. Keep both devices on trusted private Wi-Fi.</Text>
        <Pressable style={[s.primary, busy && s.disabled]} disabled={busy} onPress={() => void start()}>
          <Text style={s.primaryText}>{busy ? "Converting on Windows…" : "Choose file and convert"}</Text>
        </Pressable>
        {busy && <Pressable style={s.cancel} onPress={() => void cancel()}><Text style={s.cancelText}>Cancel conversion</Text></Pressable>}
      </View>
      {job && <View style={s.card}>
        <Text style={s.label}>{job.filename || "Conversion job"}</Text>
        <Text style={s.body}>{job.status.toUpperCase()} · {Math.round((job.progress || 0) * 100)}%</Text>
        <View style={s.track}><View style={[s.fill, { width: `${Math.max(0, Math.min(100, (job.progress || 0) * 100))}%` as `${number}%` }]} /></View>
        {!!job.message && <Text style={s.note}>{job.message}</Text>}
      </View>}
      {!!message && <Text style={s.message}>{message}</Text>}
      <View style={s.notice}>
        <Text style={s.label}>How it works</Text>
        <Text style={s.body}>The media file is encrypted before transfer. Windows runs the conversion locally. The converted file is encrypted during return transfer and saved in Playit Mobile's private app storage.</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, paddingTop: 42, paddingBottom: 48, gap: 16 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800" },
  body: { color: colors.muted, marginTop: 8, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, padding: 18 },
  label: { color: colors.text, fontSize: 16, fontWeight: "700" },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, marginBottom: 16 },
  choice: { borderWidth: 1, borderColor: colors.border, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  selected: { backgroundColor: colors.accent, borderColor: colors.accent },
  choiceText: { color: colors.muted, fontWeight: "700" },
  selectedText: { color: "#090B10" },
  note: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 10 },
  primary: { backgroundColor: colors.accent, borderRadius: 12, padding: 15, alignItems: "center", marginTop: 18 },
  disabled: { opacity: 0.55 },
  primaryText: { color: "#090B10", fontWeight: "800" },
  cancel: { alignItems: "center", padding: 14 },
  cancelText: { color: colors.danger, fontWeight: "700" },
  track: { height: 8, borderRadius: 6, backgroundColor: colors.surfaceRaised, overflow: "hidden", marginTop: 12 },
  fill: { height: 8, backgroundColor: colors.accent },
  message: { color: colors.text, lineHeight: 21 },
  notice: { backgroundColor: colors.surfaceRaised, borderRadius: 14, padding: 16 },
});
