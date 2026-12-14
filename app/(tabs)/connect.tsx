import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as SecureStore from "expo-secure-store";
import { colors } from "@/theme";
import { decodePairingKey, decryptPayload, encryptPayload } from "@/companionCrypto";

type Connection = { baseUrl: string; token: string; key: string };
type DesktopState = { connected?: boolean; playing?: boolean; title?: string | null; positionMs?: number; durationMs?: number; volume?: number };
type Envelope = { nonce: string; ciphertext: string };

const STORAGE_KEY = "playit.desktop.connection";

export default function ConnectScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [connection, setConnection] = useState<Connection | null>(null);
  const [desktop, setDesktop] = useState<DesktopState | null>(null);
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY).then((value) => {
      if (value) {
        try { setConnection(JSON.parse(value) as Connection); }
        catch { void SecureStore.deleteItemAsync(STORAGE_KEY); }
      }
    });
  }, []);

  const sendEncrypted = useCallback(async <T,>(path: string, body: unknown): Promise<T> => {
    if (!connection) throw new Error("No paired desktop.");
    const key = decodePairingKey(connection.key);
    const envelope = await encryptPayload(key, { ...body as object, token: connection.token });
    const response = await fetch(`${connection.baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(envelope),
    });
    const result = await response.json() as Envelope | { error?: string };
    if (!response.ok) throw new Error("Desktop rejected the encrypted request.");
    return decryptPayload<T>(key, result as Envelope);
  }, [connection]);

  const refreshStatus = useCallback(async () => {
    if (!connection) return;
    try {
      const state = await sendEncrypted<DesktopState>("/api/state", {});
      setDesktop(state);
      setError("");
    } catch {
      setError("Cannot reach the paired desktop. Check that both devices are on the same Wi-Fi.");
    }
  }, [connection, sendEncrypted]);

  useEffect(() => {
    if (!connection) return;
    void refreshStatus();
    const timer = setInterval(() => void refreshStatus(), 2500);
    return () => clearInterval(timer);
  }, [connection, refreshStatus]);

  const pairFromQr = async (data: string) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const qr = new URL(data);
      if (qr.protocol !== "playit:" || qr.hostname !== "pair") throw new Error("This is not a Playit pairing QR code.");
      const host = qr.searchParams.get("host");
      const port = qr.searchParams.get("port") || "47831";
      const keyText = qr.searchParams.get("key");
      if (!host || !keyText || !/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
        throw new Error("The pairing QR code is incomplete.");
      }
      const key = decodePairingKey(keyText);
      const envelope = await encryptPayload(key, { type: "pair" });
      const baseUrl = `http://${host}:${port}`;
      const response = await fetch(`${baseUrl}/api/pair`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(envelope),
      });
      const encrypted = await response.json() as Envelope | { error?: string };
      if (!response.ok) throw new Error("Pairing failed. Generate a new QR code on the PC.");
      const payload = decryptPayload<{ token: string }>(key, encrypted as Envelope);
      if (!payload.token) throw new Error("The desktop returned an invalid pairing response.");
      const saved = { baseUrl, token: payload.token, key: keyText };
      await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify(saved));
      setConnection(saved);
      setScanning(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not pair with the desktop.");
    } finally {
      setBusy(false);
    }
  };

  const command = async (action: string, values: Record<string, number> = {}) => {
    try {
      await sendEncrypted("/api/control", { action, ...values });
      await refreshStatus();
    } catch {
      setError("Command could not reach the desktop.");
    }
  };

  const disconnect = async () => {
    if (connection) {
      try { await sendEncrypted("/api/revoke", {}); } catch { /* Desktop may be offline. */ }
    }
    await SecureStore.deleteItemAsync(STORAGE_KEY);
    setConnection(null);
    setDesktop(null);
    setScanning(false);
  };

  const formatTime = (ms = 0) => {
    const seconds = Math.floor(ms / 1000);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content}>
      <Text style={s.title}>Connect to PC</Text>
      <Text style={s.subtitle}>Pair with Playit on Windows to control playback from your phone.</Text>
      {connection ? (
        <View style={s.card}>
          <View style={s.statusRow}><View style={s.dot} /><Text style={s.cardTitle}>Paired desktop</Text><Text style={s.connected}>SAVED</Text></View>
          <Text style={s.track}>{desktop?.title || "No media currently playing"}</Text>
          <Text style={s.muted}>{desktop?.playing ? "Playing" : "Paused"} · {formatTime(desktop?.positionMs)} / {formatTime(desktop?.durationMs)}</Text>
          <View style={s.controls}>
            <Pressable style={s.control} onPress={() => void command("previous")}><Text style={s.controlText}>|◀</Text></Pressable>
            <Pressable style={s.playButton} onPress={() => void command("toggle")}><Text style={s.playText}>{desktop?.playing ? "Ⅱ" : "▶"}</Text></Pressable>
            <Pressable style={s.control} onPress={() => void command("next")}><Text style={s.controlText}>▶|</Text></Pressable>
          </View>
          <View style={s.extraControls}>
            <Pressable style={s.smallControl} onPress={() => void command("seek", { positionMs: Math.max(0, (desktop?.positionMs || 0) - 10000) })}><Text style={s.buttonText}>−10 sec</Text></Pressable>
            <Pressable style={s.smallControl} onPress={() => void command("seek", { positionMs: Math.min(desktop?.durationMs || 0, (desktop?.positionMs || 0) + 10000) })}><Text style={s.buttonText}>+10 sec</Text></Pressable>
          </View>
          <Text style={s.muted}>Desktop volume: {Math.round(desktop?.volume ?? 100)}%</Text>
          <View style={s.extraControls}>
            <Pressable style={s.smallControl} onPress={() => void command("volume", { value: Math.max(0, (desktop?.volume ?? 100) - 10) })}><Text style={s.buttonText}>Volume −</Text></Pressable>
            <Pressable style={s.smallControl} onPress={() => void command("volume", { value: Math.min(100, (desktop?.volume ?? 100) + 10) })}><Text style={s.buttonText}>Volume +</Text></Pressable>
          </View>
          <Pressable style={s.outlineButton} onPress={() => void command("stop")}><Text style={s.buttonText}>Stop playback</Text></Pressable>
          <Pressable style={s.disconnect} onPress={() => void disconnect()}><Text style={s.dangerText}>Disconnect and revoke access</Text></Pressable>
        </View>
      ) : (
        <View style={s.card}>
          <Text style={s.cardTitle}>Pair a Windows PC</Text>
          <Text style={s.muted}>Open Playit on Windows, choose “Connect phone”, then show its pairing QR code.</Text>
          {scanning ? (
            <View style={s.cameraFrame}>
              {permission?.granted ? (
                <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={({ data }) => void pairFromQr(data)} />
              ) : (
                <View style={s.permission}><Text style={s.muted}>Camera permission is needed to scan the QR code.</Text><Pressable style={s.primaryButton} onPress={() => void requestPermission()}><Text style={s.buttonText}>Allow camera</Text></Pressable></View>
              )}
              {busy && <View style={s.scanBusy}><ActivityIndicator color={colors.accent} /><Text style={s.buttonText}>Pairing…</Text></View>}
            </View>
          ) : (
            <Pressable style={s.primaryButton} onPress={async () => { if (!permission?.granted) await requestPermission(); setScanning(true); }}>
              <Text style={s.buttonText}>Scan desktop QR code</Text>
            </Pressable>
          )}
          {scanning && <Pressable style={s.outlineButton} onPress={() => setScanning(false)}><Text style={s.buttonText}>Cancel scan</Text></Pressable>}
        </View>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
      <View style={s.notice}>
        <Text style={s.noticeTitle}>Encrypted local connection</Text>
        <Text style={s.muted}>Commands and playback details are protected with AES-256-GCM using a random key transferred by the desktop QR code. The LAN address and traffic timing remain visible. Use a trusted private Wi-Fi network and never forward the desktop port to the internet.</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background }, content: { padding: 24, paddingTop: 42, paddingBottom: 48 },
  title: { color: colors.text, fontSize: 28, fontWeight: "800" }, subtitle: { color: colors.muted, marginTop: 8, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 18, padding: 20, marginTop: 24 },
  cardTitle: { color: colors.text, fontSize: 18, fontWeight: "700", flex: 1 }, muted: { color: colors.muted, lineHeight: 21, marginTop: 8 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 9 }, dot: { width: 9, height: 9, borderRadius: 6, backgroundColor: colors.accent },
  connected: { color: colors.accent, fontSize: 11, fontWeight: "800" }, track: { color: colors.text, fontSize: 20, fontWeight: "700", marginTop: 24 },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, marginVertical: 24 },
  extraControls: { flexDirection: "row", justifyContent: "center", gap: 12, marginTop: 12 },
  smallControl: { flex: 1, backgroundColor: colors.surfaceRaised, borderRadius: 10, padding: 13, alignItems: "center" },
  control: { width: 52, height: 52, alignItems: "center", justifyContent: "center", borderRadius: 26, backgroundColor: colors.surfaceRaised },
  controlText: { color: colors.text, fontSize: 20 }, playButton: { width: 66, height: 66, borderRadius: 33, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent },
  playText: { color: "#090B10", fontSize: 24, fontWeight: "900" }, primaryButton: { backgroundColor: colors.accent, borderRadius: 12, padding: 15, alignItems: "center", marginTop: 22 },
  outlineButton: { borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 13, alignItems: "center", marginTop: 12 },
  buttonText: { color: colors.text, fontWeight: "700" }, dangerText: { color: colors.danger, fontWeight: "700" }, disconnect: { alignItems: "center", padding: 14, marginTop: 10 },
  cameraFrame: { height: 280, overflow: "hidden", borderRadius: 14, marginTop: 18, backgroundColor: "#000" },
  permission: { flex: 1, alignItems: "center", justifyContent: "center", padding: 18 },
  scanBusy: { ...StyleSheet.absoluteFillObject, backgroundColor: "#0009", alignItems: "center", justifyContent: "center", gap: 12 },
  notice: { backgroundColor: colors.surfaceRaised, borderRadius: 14, padding: 16, marginTop: 18 }, noticeTitle: { color: colors.text, fontWeight: "700" },
  error: { color: colors.danger, marginTop: 14, lineHeight: 20 },
});
