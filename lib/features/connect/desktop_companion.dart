import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

import 'package:cryptography/cryptography.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Client for the encrypted local-network protocol implemented by the
/// Windows app's CompanionServer (port 47831, AES-256-GCM).
class DesktopCompanion {
  DesktopCompanion._({
    required this.host,
    required this.port,
    required List<int> key,
    String? token,
  }) : _key = key,
       _token = token;

  static const int defaultPort = 47831;
  static const String _storageKey = 'playit.desktop.companion.v1';

  final String host;
  final int port;
  final List<int> _key;
  String? _token;
  final AesGcm _cipher = AesGcm.with256bits();
  final HttpClient _http = HttpClient()..connectionTimeout = const Duration(seconds: 5);

  bool get isPaired => _token != null;

  static Future<DesktopCompanion?> restore() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_storageKey);
    if (raw == null) {
      return null;
    }
    try {
      final data = jsonDecode(raw) as Map<String, dynamic>;
      final key = base64Url.decode(base64Url.normalize(data['key'] as String));
      final token = data['token'] as String;
      if (key.length != 32 || token.isEmpty) {
        await prefs.remove(_storageKey);
        return null;
      }
      return DesktopCompanion._(
        host: data['host'] as String,
        port: data['port'] as int,
        key: key,
        token: token,
      );
    } catch (_) {
      await prefs.remove(_storageKey);
      return null;
    }
  }

  static Future<DesktopCompanion> pairFromPayload(String payload) async {
    final uri = Uri.tryParse(payload.trim());
    if (uri == null || uri.scheme != 'playit' || uri.host != 'pair') {
      throw const FormatException('This is not a PLAYit desktop pairing QR code.');
    }
    final host = uri.queryParameters['host'] ?? '';
    final port = int.tryParse(uri.queryParameters['port'] ?? '');
    final encodedKey = uri.queryParameters['key'] ?? '';
    final key = base64Url.decode(base64Url.normalize(encodedKey));
    if (!_isPrivateIpv4(host) || port == null || port < 1 || port > 65535 || key.length != 32) {
      throw const FormatException('The desktop pairing code is invalid.');
    }

    final companion = DesktopCompanion._(host: host, port: port, key: key);
    try {
      final response = await companion._request('/api/pair', {'type': 'pair'});
      final token = response['token']?.toString();
      if (token == null || token.isEmpty) {
        throw const FormatException('The desktop did not return a pairing token.');
      }
      companion._token = token;
      await companion._save();
      return companion;
    } catch (_) {
      companion.dispose();
      rethrow;
    }
  }

  Future<void> _save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_storageKey, jsonEncode({
      'host': host,
      'port': port,
      'key': base64UrlEncode(_key).replaceAll('=', ''),
      'token': _token,
    }));
  }

  Future<Map<String, dynamic>> getState() async {
    return _request('/api/state', {'token': _requireToken()});
  }

  Future<void> control(String action, {int? positionMs, double? value}) async {
    final body = <String, dynamic>{'token': _requireToken(), 'action': action};
    if (positionMs != null) {
      body['positionMs'] = positionMs;
    }
    if (value != null) {
      body['value'] = value;
    }
    await _request('/api/control', body);
  }

  Future<void> disconnect() async {
    try {
      if (isPaired) {
        await _request('/api/revoke', {'token': _token});
      }
    } finally {
      final prefs = await SharedPreferences.getInstance();
      await prefs.remove(_storageKey);
      _token = null;
      dispose();
    }
  }

  String _requireToken() {
    final token = _token;
    if (token == null) {
      throw StateError('This phone is not paired with a desktop.');
    }
    return token;
  }

  Future<Map<String, dynamic>> _request(
    String path,
    Map<String, dynamic> body,
  ) async {
    final nonce = Uint8List.fromList(
      List<int>.generate(12, (_) => Random.secure().nextInt(256)),
    );
    final box = await _cipher.encrypt(
      utf8.encode(jsonEncode(body)),
      secretKey: SecretKey(_key),
      nonce: nonce,
    );
    final combined = <int>[...box.cipherText, ...box.mac.bytes];
    final envelope = jsonEncode({
      'nonce': base64UrlEncode(box.nonce).replaceAll('=', ''),
      'ciphertext': base64UrlEncode(combined).replaceAll('=', ''),
    });

    final request = await _http.postUrl(Uri(
      scheme: 'http',
      host: host,
      port: port,
      path: path,
    ));
    request.headers.contentType = ContentType.json;
    request.headers.set(HttpHeaders.cacheControlHeader, 'no-store');
    request.write(envelope);
    final response = await request.close().timeout(const Duration(seconds: 8));
    final responseText = await response.transform(utf8.decoder).join();
    if (response.statusCode != HttpStatus.ok) {
      String message = 'Desktop connection failed (HTTP ${response.statusCode}).';
      try {
        message = (jsonDecode(responseText) as Map<String, dynamic>)['error']?.toString() ?? message;
      } catch (_) {}
      throw HttpException(message);
    }

    final encrypted = jsonDecode(responseText) as Map<String, dynamic>;
    final responseNonce = base64Url.decode(base64Url.normalize(encrypted['nonce'] as String));
    final responseBytes = base64Url.decode(base64Url.normalize(encrypted['ciphertext'] as String));
    if (responseNonce.length != 12 || responseBytes.length < 16) {
      throw const FormatException('The desktop returned an invalid encrypted response.');
    }
    final responseBox = SecretBox(
      responseBytes.sublist(0, responseBytes.length - 16),
      nonce: responseNonce,
      mac: Mac(responseBytes.sublist(responseBytes.length - 16)),
    );
    final clear = await _cipher.decrypt(responseBox, secretKey: SecretKey(_key));
    return jsonDecode(utf8.decode(clear)) as Map<String, dynamic>;
  }

  void dispose() {
    _http.close(force: true);
  }

  static bool _isPrivateIpv4(String value) {
    final parts = value.split('.');
    if (parts.length != 4) {
      return false;
    }
    final octets = parts.map(int.tryParse).toList();
    if (octets.any((part) => part == null || part < 0 || part > 255)) {
      return false;
    }
    final a = octets[0]!;
    final b = octets[1]!;
    return a == 10 || (a == 172 && b >= 16 && b <= 31) || (a == 192 && b == 168);
  }
}
