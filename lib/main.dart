// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'features/connect/connect_view.dart';
import 'features/media/media_library_view.dart';
import 'features/convert/converter_view.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const PlayitMobileApp());
}

class PlayitMobileApp extends StatelessWidget {
  const PlayitMobileApp({super.key});

  @override
  Widget build(BuildContext context) {
    const seed = Color(0xFF8B5CF6);
    return MaterialApp(
      title: 'PLAYit',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: seed,
          brightness: Brightness.dark,
          surface: const Color(0xFF101116),
        ),
        scaffoldBackgroundColor: const Color(0xFF0B0C10),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B0C10),
          surfaceTintColor: Colors.transparent,
          centerTitle: false,
        ),
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: const Color(0xFF111219),
          indicatorColor: seed.withValues(alpha: 0.22),
          labelTextStyle: WidgetStateProperty.resolveWith((states) {
            final selected = states.contains(WidgetState.selected);
            return TextStyle(
              fontSize: 11,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            );
          }),
        ),
      ),
      home: const PlayitHomePage(),
    );
  }
}

class PlayitHomePage extends StatefulWidget {
  const PlayitHomePage({super.key});

  @override
  State<PlayitHomePage> createState() => _PlayitHomePageState();
}

class _PlayitHomePageState extends State<PlayitHomePage> {
  int _selectedIndex = 0;

  static const _destinations = <_Destination>[
    _Destination('Videos', Icons.video_library_rounded),
    _Destination('Music', Icons.library_music_rounded),
    _Destination('Connect', Icons.cast_connected_rounded),
    _Destination('Convert', Icons.transform_rounded),
    _Destination('Settings', Icons.settings_rounded),
  ];

  @override
  Widget build(BuildContext context) {
    final destination = _destinations[_selectedIndex];
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(11),
                gradient: const LinearGradient(
                  colors: [Color(0xFFA78BFA), Color(0xFF6D28D9)],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
              ),
              child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 25),
            ),
            const SizedBox(width: 11),
            const Text('PLAYit',
                style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.4)),
          ],
        ),
      ),
      body: SafeArea(
        child: IndexedStack(
          index: _selectedIndex,
          children: const [
            MediaLibraryView(type: MediaLibraryType.video, active: _selectedIndex == 0),
            MediaLibraryView(type: MediaLibraryType.audio, active: _selectedIndex == 1),
            ConnectView(),
            ConverterView(),
            _SettingsView(),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) => setState(() => _selectedIndex = index),
        destinations: _destinations
            .map((item) => NavigationDestination(
                  icon: Icon(item.icon),
                  selectedIcon: Icon(item.icon, color: const Color(0xFFA78BFA)),
                  label: item.label,
                ))
            .toList(),
      ),
    );
  }
}

class _SettingsView extends StatelessWidget {
  const _SettingsView();

  @override
  Widget build(BuildContext context) => const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Text(
            'PLAYit scans media stored on your phone. Your media library and converter work without connecting to a Windows PC.',
            textAlign: TextAlign.center,
          ),
        ),
      );
}

class _Destination {
  const _Destination(this.label, this.icon);
  final String label;
  final IconData icon;
}
