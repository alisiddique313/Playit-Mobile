// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'features/connect/connect_view.dart';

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
    _Destination('Convert', Icons.auto_awesome_rounded),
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
            const Text(
              'PLAYit',
              style: TextStyle(fontWeight: FontWeight.w900, letterSpacing: 0.4),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Refresh library',
            onPressed: _selectedIndex < 2 ? () {} : null,
            icon: const Icon(Icons.refresh_rounded),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: SafeArea(
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 180),
          child: _selectedIndex == 2
              ? const ConnectView(key: ValueKey('connect'))
              : _FeatureLanding(
                  key: ValueKey(_selectedIndex),
                  title: destination.label,
                  icon: destination.icon,
                  description: _descriptionFor(_selectedIndex),
                ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (index) =>
            setState(() => _selectedIndex = index),
        destinations: _destinations
            .map(
              (destination) => NavigationDestination(
                icon: Icon(destination.icon),
                selectedIcon: Icon(
                  destination.icon,
                  color: const Color(0xFFA78BFA),
                ),
                label: destination.label,
              ),
            )
            .toList(),
      ),
    );
  }

  String _descriptionFor(int index) {
    switch (index) {
      case 0:
        return 'Your videos, organised in one beautiful library.';
      case 1:
        return 'Your music collection and listening queue.';
      case 2:
        return 'Pair with PLAYit for Windows over your local network.';
      case 3:
        return 'Convert media with your paired Windows computer.';
      default:
        return 'Personalise your PLAYit experience.';
    }
  }
}

class _FeatureLanding extends StatelessWidget {
  const _FeatureLanding({
    super.key,
    required this.title,
    required this.icon,
    required this.description,
  });

  final String title;
  final IconData icon;
  final String description;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 28),
      children: [
        Text(
          'YOUR MEDIA. YOUR WAY.',
          style: Theme.of(context).textTheme.labelSmall?.copyWith(
                color: colorScheme.primary,
                fontWeight: FontWeight.w800,
                letterSpacing: 1.8,
              ),
        ),
        const SizedBox(height: 8),
        Text(
          title,
          style: Theme.of(context).textTheme.headlineLarge?.copyWith(
                fontWeight: FontWeight.w900,
                letterSpacing: -0.8,
              ),
        ),
        const SizedBox(height: 8),
        Text(
          description,
          style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                color: colorScheme.onSurfaceVariant,
                height: 1.5,
              ),
        ),
        const SizedBox(height: 26),
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(26),
            border: Border.all(color: Colors.white.withValues(alpha: 0.07)),
            gradient: const LinearGradient(
              colors: [Color(0xFF211A36), Color(0xFF15131F), Color(0xFF111219)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 58,
                height: 58,
                decoration: BoxDecoration(
                  color: colorScheme.primary.withValues(alpha: 0.18),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Icon(icon, size: 30, color: const Color(0xFFC4B5FD)),
              ),
              const SizedBox(height: 22),
              Text(
                'A better way to play',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                    ),
              ),
              const SizedBox(height: 8),
              Text(
                'The Flutter foundation is in place. This screen is the starting point for the full feature migration; media scanning, playback, pairing and conversion will be added in their dedicated implementation phases.',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: colorScheme.onSurfaceVariant,
                      height: 1.55,
                    ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _Destination {
  const _Destination(this.label, this.icon);

  final String label;
  final IconData icon;
}
