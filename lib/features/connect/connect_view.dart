import 'dart:async';
import 'dart:io';

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import 'desktop_companion.dart';

class ConnectView extends StatefulWidget {
  const ConnectView({super.key});

  @override
  State<ConnectView> createState() => _ConnectViewState();
}

class _ConnectViewState extends State<ConnectView> {
  final TextEditingController _pairingCode = TextEditingController();
  DesktopCompanion? _desktop;
  Map<String, dynamic>? _playback;
  Timer? _poller;
  bool _connecting = false;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _restore();
  }

  Future<void> _restore() async {
    final desktop = await DesktopCompanion.restore();
    if (!mounted || desktop == null) {
      return;
    }
    setState(() => _desktop = desktop);
    await _refresh();
    _startPolling();
  }

  Future<void> _scanQr() async {
    final payload = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Scan desktop QR code'),
        content: SizedBox(
          width: 320,
          height: 320,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: MobileScanner(
              onDetect: (capture) {
                for (final barcode in capture.barcodes) {
                  final value = barcode.rawValue;
                  if (value != null && value.startsWith('playit://pair')) {
                    Navigator.of(dialogContext).pop(value);
                    break;
                  }
                }
              },
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Cancel'),
          ),
        ],
      ),
    );
    if (payload != null) {
      await _connect(payload);
    }
  }

  Future<void> _connectFromField() async {
    await _connect(_pairingCode.text);
  }

  Future<void> _connect(String payload) async {
    if (payload.trim().isEmpty) {
      setState(() => _error = 'Scan the QR code or paste the PLAYit pairing code.');
      return;
    }
    setState(() {
      _connecting = true;
      _error = null;
    });
    try {
      final desktop = await DesktopCompanion.pairFromPayload(payload);
      if (!mounted) {
        desktop.dispose();
        return;
      }
      _desktop?.dispose();
      setState(() {
        _desktop = desktop;
        _pairingCode.clear();
      });
      await _refresh();
      _startPolling();
    } catch (error) {
      if (mounted) {
        setState(() => _error = _friendlyError(error));
      }
    } finally {
      if (mounted) {
        setState(() => _connecting = false);
      }
    }
  }

  void _startPolling() {
    _poller?.cancel();
    _poller = Timer.periodic(const Duration(seconds: 2), (_) => _refresh(silent: true));
  }

  Future<void> _refresh({bool silent = false}) async {
    final desktop = _desktop;
    if (desktop == null || _loading) {
      return;
    }
    _loading = true;
    try {
      final state = await desktop.getState();
      if (!mounted) {
        return;
      }
      setState(() {
        _playback = state;
        _error = null;
      });
    } catch (error) {
      if (!mounted) {
        return;
      }
      setState(() {
        _playback = null;
        if (!silent) {
          _error = _friendlyError(error);
        }
      });
    } finally {
      _loading = false;
    }
  }

  Future<void> _control(String action, {int? positionMs, double? value}) async {
    final desktop = _desktop;
    if (desktop == null) {
      return;
    }
    try {
      await desktop.control(action, positionMs: positionMs, value: value);
      await _refresh();
    } catch (error) {
      if (mounted) {
        setState(() => _error = _friendlyError(error));
      }
    }
  }

  Future<void> _disconnect() async {
    final desktop = _desktop;
    _poller?.cancel();
    _poller = null;
    setState(() {
      _desktop = null;
      _playback = null;
      _error = null;
    });
    try {
      await desktop?.disconnect();
    } catch (_) {
      if (mounted) {
        setState(() => _error = 'Disconnected locally. Desktop may still show this phone as paired.');
      }
    }
  }

  String _friendlyError(Object error) {
    if (error is SocketException || error is TimeoutException) {
      return 'Cannot reach the PC. Check that both devices are on the same Wi-Fi or phone hotspot and pairing is active on Windows.';
    }
    return error.toString().replaceFirst('Exception: ', '');
  }

  String _time(int milliseconds) {
    final duration = Duration(milliseconds: milliseconds < 0 ? 0 : milliseconds);
    final hours = duration.inHours;
    final minutes = duration.inMinutes.remainder(60).toString().padLeft(2, '0');
    final seconds = duration.inSeconds.remainder(60).toString().padLeft(2, '0');
    return hours > 0 ? '$hours:$minutes:$seconds' : '$minutes:$seconds';
  }

  @override
  void dispose() {
    _poller?.cancel();
    _desktop?.dispose();
    _pairingCode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final desktop = _desktop;
    final state = _playback;
    final connected = desktop != null && state != null;

    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      children: [
        Text('Connect to PLAYit Desktop', style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 8),
        Text(
          'Use your phone as a remote control for PLAYit on your Windows PC.',
          style: TextStyle(color: colors.onSurfaceVariant, height: 1.45),
        ),
        const SizedBox(height: 22),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Icon(connected ? Icons.link_rounded : Icons.phonelink_rounded, color: connected ? Colors.greenAccent : colors.primary, size: 26),
                const SizedBox(width: 10),
                Expanded(child: Text(connected ? 'Connected to PLAYit Desktop' : 'Connect your Windows PC', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800))),
                if (connected) const Icon(Icons.check_circle_rounded, color: Colors.greenAccent),
              ]),
              const SizedBox(height: 10),
              Text(
                connected ? 'PC: ${desktop.host}:${desktop.port}' : 'On Windows, open PLAYit → Connect → Show pairing QR. Then scan it here.',
                style: TextStyle(color: colors.onSurfaceVariant, height: 1.45),
              ),
              if (!connected) ...[
                const SizedBox(height: 18),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: _connecting ? null : _scanQr,
                    icon: const Icon(Icons.qr_code_scanner_rounded),
                    label: const Text('Scan desktop QR code'),
                  ),
                ),
                const SizedBox(height: 16),
                const Center(child: Text('OR', style: TextStyle(fontWeight: FontWeight.w700))),
                const SizedBox(height: 12),
                const Text('Enter pairing code', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 8),
                TextField(
                  controller: _pairingCode,
                  minLines: 2,
                  maxLines: 4,
                  decoration: const InputDecoration(
                    hintText: 'Paste playit://pair?... code',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton(
                    onPressed: _connecting ? null : _connectFromField,
                    child: Text(_connecting ? 'Connecting…' : 'Pair with desktop'),
                  ),
                ),
              ] else ...[
                const SizedBox(height: 20),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: colors.surfaceContainerHighest.withValues(alpha: .45),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(state['title']?.toString() ?? 'Nothing playing', style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w800)),
                    const SizedBox(height: 5),
                    Text(state['playing'] == true ? 'Playing on Windows' : 'Paused on Windows', style: TextStyle(color: colors.onSurfaceVariant)),
                    const SizedBox(height: 14),
                    Row(children: [
                      Text(_time((state['positionMs'] as num?)?.toInt() ?? 0), style: const TextStyle(fontFeatures: [])),
                      Expanded(
                        child: Slider(
                          value: _sliderValue(state),
                          min: 0,
                          max: _sliderMax(state),
                          onChanged: (value) => setState(() => _playback = {...state, 'positionMs': value.round()}),
                          onChangeEnd: (value) => _control('seek', positionMs: value.round()),
                        ),
                      ),
                      Text(_time((state['durationMs'] as num?)?.toInt() ?? 0)),
                    ]),
                    Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                      IconButton.filledTonal(onPressed: () => _control('previous'), icon: const Icon(Icons.skip_previous_rounded), iconSize: 30),
                      const SizedBox(width: 12),
                      IconButton.filled(onPressed: () => _control(state['playing'] == true ? 'pause' : 'play'), icon: Icon(state['playing'] == true ? Icons.pause_rounded : Icons.play_arrow_rounded), iconSize: 34),
                      const SizedBox(width: 12),
                      IconButton.filledTonal(onPressed: () => _control('next'), icon: const Icon(Icons.skip_next_rounded), iconSize: 30),
                    ]),
                    const SizedBox(height: 12),
                    Row(children: [
                      const Icon(Icons.volume_down_rounded),
                      Expanded(child: Slider(
                        value: ((state['volume'] as num?)?.toDouble() ?? 80).clamp(0, 100),
                        min: 0,
                        max: 100,
                        onChanged: (value) => setState(() => _playback = {...state, 'volume': value}),
                        onChangeEnd: (value) => _control('volume', value: value),
                      )),
                      Text('${((state['volume'] as num?)?.round() ?? 80)}%'),
                    ]),
                  ]),
                ),
                const SizedBox(height: 14),
                Row(children: [
                  Expanded(child: OutlinedButton.icon(onPressed: () => _refresh(), icon: const Icon(Icons.refresh_rounded), label: const Text('Refresh'))),
                  const SizedBox(width: 10),
                  Expanded(child: TextButton.icon(onPressed: _disconnect, icon: const Icon(Icons.link_off_rounded), label: const Text('Disconnect'))),
                ]),
              ],
              if (_error != null) ...[
                const SizedBox(height: 14),
                Text(_error!, style: TextStyle(color: colors.error, height: 1.4)),
              ],
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [Icon(Icons.wifi_rounded, color: colors.primary), const SizedBox(width: 9), Text('Works without internet', style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w800))]),
              const SizedBox(height: 8),
              Text('Connect your phone and PC to the same Wi-Fi network, or turn on your phone hotspot and connect Windows to it. Internet access is not needed. Keep PLAYit Desktop pairing active while connecting.', style: TextStyle(color: colors.onSurfaceVariant, height: 1.45)),
              const SizedBox(height: 10),
              Text('Pairing traffic is encrypted with AES-256-GCM. The desktop app accepts connections only from private IPv4 networks.', style: TextStyle(color: colors.onSurfaceVariant, height: 1.45)),
            ]),
          ),
        ),
      ],
    );
  }

  double _sliderMax(Map<String, dynamic> state) {
    final duration = (state['durationMs'] as num?)?.toDouble() ?? 1;
    return duration <= 0 ? 1 : duration;
  }

  double _sliderValue(Map<String, dynamic> state) {
    final position = (state['positionMs'] as num?)?.toDouble() ?? 0;
    return position.clamp(0, _sliderMax(state));
  }
}
