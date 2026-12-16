import 'dart:io';

// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:media_manager/media_manager.dart';
import 'package:just_audio/just_audio.dart';
import 'package:video_player/video_player.dart';

enum MediaLibraryType { video, audio }

class MediaLibraryView extends StatefulWidget {
  const MediaLibraryView({super.key, required this.type, required this.active});
  final MediaLibraryType type;
  final bool active;

  @override
  State<MediaLibraryView> createState() => _MediaLibraryViewState();
}

class _MediaLibraryViewState extends State<MediaLibraryView> {
  final MediaManager _manager = const MediaManager();
  final AudioPlayer _audioPlayer = AudioPlayer();
  List<String> _files = [];
  bool _loading = true;
  bool _permissionDenied = false;
  String? _error;
  String? _playingPath;

  bool get _isVideo => widget.type == MediaLibraryType.video;

  @override
  void initState() {
    super.initState();
    if (widget.active) {
      _scan();
    }
  }

  @override
  void didUpdateWidget(covariant MediaLibraryView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.active && (!oldWidget.active || oldWidget.type != widget.type)) {
      _scan();
    }
  }

  Future<void> _scan() async {
    if (mounted) {
      setState(() {
        _loading = true;
        _error = null;
        _permissionDenied = false;
      });
    }
    try {
      final granted = await _manager.requestStoragePermission();
      if (!granted) {
        if (mounted) {
          setState(() {
            _permissionDenied = true;
            _loading = false;
          });
        }
        return;
      }
      final items = await _manager.getMediaPage(
        type: _isVideo ? MediaType.video : MediaType.audio,
        page: 0,
        pageSize: 1000,
      );
      final files = items
          .map((item) => item.path ?? item.uri)
          .where((path) => path.isNotEmpty)
          .toList()
        ..sort((a, b) => a.toLowerCase().compareTo(b.toLowerCase()));
      if (mounted) {
        setState(() {
          _files = files;
          _loading = false;
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = e.toString();
          _loading = false;
        });
      }
    }
  }

  @override
  void dispose() {
    _audioPlayer.dispose();
    super.dispose();
  }

  String _name(String path) => path.split('/').last;

  Future<void> _playAudio(String path) async {
    try {
      if (_playingPath == path && _audioPlayer.playing) {
        await _audioPlayer.pause();
      } else {
        await _audioPlayer.setAudioSource(AudioSource.uri(Uri.parse(path)));
        _playingPath = path;
        await _audioPlayer.play();
      }
      if (mounted) setState(() {});
    } catch (e) {
      _message('Unable to play this audio file: $e');
    }
  }

  void _message(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    final title = _isVideo ? 'Your videos' : 'Your music';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 18, 12, 8),
          child: Row(
            children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(title, style: Theme.of(context).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w900)),
                  const SizedBox(height: 4),
                  Text(_loading ? 'Scanning your phone…' : '${_files.length} files found',
                      style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
                ]),
              ),
              IconButton(onPressed: _loading ? null : _scan, icon: const Icon(Icons.refresh_rounded), tooltip: 'Rescan'),
            ],
          ),
        ),
        Expanded(child: _buildBody()),
      ],
    );
  }

  Widget _buildBody() {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_permissionDenied) {
      return _EmptyState(
        icon: Icons.folder_off_rounded,
        title: 'Media permission needed',
        message: 'Allow PLAYit to access audio and video files so it can build your library.',
        action: 'Allow access',
        onPressed: _scan,
      );
    }
    if (_error != null) {
      return _EmptyState(icon: Icons.error_outline, title: 'Could not scan media', message: _error!, action: 'Try again', onPressed: _scan);
    }
    if (_files.isEmpty) {
      return _EmptyState(
        icon: _isVideo ? Icons.video_library_outlined : Icons.library_music_outlined,
        title: _isVideo ? 'No videos found' : 'No music found',
        message: 'Files on your phone and accessible SD card will appear here after scanning.',
        action: 'Scan again',
        onPressed: _scan,
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      itemCount: _files.length,
      separatorBuilder: (_, __) => const Divider(height: 1, indent: 72),
      itemBuilder: (context, index) {
        final path = _files[index];
        final isPlaying = _playingPath == path && _audioPlayer.playing;
        return ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          leading: Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(color: const Color(0xFF211A36), borderRadius: BorderRadius.circular(14)),
            child: Icon(_isVideo ? Icons.play_circle_fill_rounded : Icons.music_note_rounded, color: const Color(0xFFC4B5FD), size: 28),
          ),
          title: Text(_name(path), maxLines: 1, overflow: TextOverflow.ellipsis),
          subtitle: Text(path, maxLines: 1, overflow: TextOverflow.ellipsis),
          trailing: IconButton(
            icon: Icon(_isVideo ? Icons.play_arrow_rounded : (isPlaying ? Icons.pause_rounded : Icons.play_arrow_rounded)),
            onPressed: () => _isVideo
                ? Navigator.of(context).push(MaterialPageRoute(builder: (_) => _VideoPlayerPage(path: path)))
                : _playAudio(path),
          ),
          onTap: () => _isVideo
              ? Navigator.of(context).push(MaterialPageRoute(builder: (_) => _VideoPlayerPage(path: path)))
              : _playAudio(path),
        );
      },
    );
  }
}

class _VideoPlayerPage extends StatefulWidget {
  const _VideoPlayerPage({required this.path});
  final String path;

  @override
  State<_VideoPlayerPage> createState() => _VideoPlayerPageState();
}

class _VideoPlayerPageState extends State<_VideoPlayerPage> {
  late final VideoPlayerController _controller;
  bool _ready = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final mediaUri = Uri.parse(widget.path);
    _controller = mediaUri.scheme == 'content'
        ? VideoPlayerController.contentUri(mediaUri)
        : VideoPlayerController.file(File(widget.path))
      ..initialize().then((_) {
        if (mounted) setState(() => _ready = true);
        _controller.play();
      }).catchError((Object error) {
        if (mounted) setState(() => _error = error.toString());
      });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.path.split('/').last, maxLines: 1, overflow: TextOverflow.ellipsis)),
      body: Center(
        child: _error != null
            ? Text('Cannot play this video: $_error')
            : !_ready
                ? const CircularProgressIndicator()
                : Column(mainAxisSize: MainAxisSize.min, children: [
                    AspectRatio(aspectRatio: _controller.value.aspectRatio, child: VideoPlayer(_controller)),
                    VideoProgressIndicator(_controller, allowScrubbing: true, padding: const EdgeInsets.all(18)),
                    IconButton(
                      iconSize: 48,
                      onPressed: () => setState(() => _controller.value.isPlaying ? _controller.pause() : _controller.play()),
                      icon: Icon(_controller.value.isPlaying ? Icons.pause_circle : Icons.play_circle),
                    ),
                  ]),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.icon, required this.title, required this.message, required this.action, required this.onPressed});
  final IconData icon;
  final String title;
  final String message;
  final String action;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) => Center(
        child: Padding(
          padding: const EdgeInsets.all(28),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Icon(icon, size: 58, color: const Color(0xFFA78BFA)),
            const SizedBox(height: 18),
            Text(title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Text(message, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
            const SizedBox(height: 18),
            FilledButton(onPressed: onPressed, child: Text(action)),
          ]),
        ),
      );
}
