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
  final TextEditingController _searchController = TextEditingController();
  List<MediaItem> _items = [];
  bool _loading = true;
  bool _permissionDenied = false;
  bool _gridView = false;
  String? _error;
  String? _playingUri;

  bool get _isVideo => widget.type == MediaLibraryType.video;
  List<MediaItem> get _filteredItems {
    final query = _searchController.text.trim().toLowerCase();
    if (query.isEmpty) {
      return _items;
    }
    return _items.where((item) => item.name.toLowerCase().contains(query)).toList();
  }

  @override
  void initState() {
    super.initState();
    _searchController.addListener(_refresh);
    _audioPlayer.playerStateStream.listen((_) {
      if (mounted) {
      setState(() {});
    }
    });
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

  void _refresh() {
    if (mounted) {
      setState(() {});
    }
  }

  Future<void> _scan() async {
    setState(() {
      _loading = true;
      _error = null;
      _permissionDenied = false;
    });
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
      if (mounted) {
        setState(() {
          _items = items;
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
    _searchController.dispose();
    _audioPlayer.dispose();
    super.dispose();
  }

  Future<void> _playAudio(MediaItem item) async {
    try {
      if (_playingUri == item.uri && _audioPlayer.playing) {
        await _audioPlayer.pause();
      } else {
        if (_playingUri != item.uri) {
          await _audioPlayer.setAudioSource(AudioSource.uri(Uri.parse(item.uri)));
          _playingUri = item.uri;
        }
        await _audioPlayer.play();
      }
    } catch (e) {
      _message('Unable to play this audio file: $e');
    }
  }

  void _message(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  String _formatSize(int bytes) {
    if (bytes >= 1024 * 1024 * 1024) {
      return '${(bytes / (1024 * 1024 * 1024)).toStringAsFixed(2)} GB';
    }
    if (bytes >= 1024 * 1024) {
      return '${(bytes / (1024 * 1024)).toStringAsFixed(2)} MB';
    }
    if (bytes >= 1024) {
      return '${(bytes / 1024).toStringAsFixed(0)} KB';
    }
    return '$bytes B';
  }

  String _formatDuration(int milliseconds) {
    final duration = Duration(milliseconds: milliseconds);
    final hours = duration.inHours;
    final minutes = duration.inMinutes.remainder(60).toString().padLeft(2, '0');
    final seconds = duration.inSeconds.remainder(60).toString().padLeft(2, '0');
    return hours > 0 ? '$hours:$minutes:$seconds' : '$minutes:$seconds';
  }

  @override
  Widget build(BuildContext context) {
    final items = _filteredItems;
    final accent = _isVideo ? const Color(0xFF25C987) : const Color(0xFFB58BFF);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 12, 12, 8),
          child: Row(
            children: [
              Expanded(
                child: Text(_isVideo ? 'Video' : 'Music',
                  style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w900)),
              ),
              Text('${_items.length} files', style: TextStyle(color: Colors.white.withValues(alpha: .55))),
              IconButton(onPressed: _loading ? null : _scan, icon: const Icon(Icons.refresh_rounded), tooltip: 'Rescan'),
              IconButton(
                onPressed: () => setState(() => _gridView = !_gridView),
                icon: Icon(_gridView ? Icons.view_list_rounded : Icons.grid_view_rounded),
                tooltip: 'Change layout',
              ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
          child: TextField(
            controller: _searchController,
            decoration: InputDecoration(
              hintText: _isVideo ? 'Search videos' : 'Search music',
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: _searchController.text.isEmpty ? null : IconButton(
                onPressed: _searchController.clear,
                icon: const Icon(Icons.close_rounded),
              ),
              filled: true,
              fillColor: const Color(0xFF17181D),
              contentPadding: const EdgeInsets.symmetric(vertical: 0),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
            ),
          ),
        ),
        Expanded(child: _buildBody(items, accent)),
        if (!_isVideo && _playingUri != null) _miniPlayer(),
      ],
    );
  }

  Widget _buildBody(List<MediaItem> items, Color accent) {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_permissionDenied) {
      return _EmptyState(icon: Icons.folder_off_rounded, title: 'Media permission needed',
        message: 'Allow PLAYit to access audio and video files on your phone.',
        action: 'Allow access', onPressed: _scan);
    }
    if (_error != null) {
      return _EmptyState(icon: Icons.error_outline, title: 'Could not scan media',
        message: _error!, action: 'Try again', onPressed: _scan);
    }
    if (items.isEmpty) {
      return _EmptyState(
        icon: _isVideo ? Icons.video_library_outlined : Icons.library_music_outlined,
        title: _searchController.text.isEmpty ? (_isVideo ? 'No videos found' : 'No music found') : 'No matching files',
        message: _searchController.text.isEmpty
          ? 'Media from your phone and accessible SD card will appear here.'
          : 'Try another file name.',
        action: 'Scan again', onPressed: _scan);
    }
    if (_gridView) {
      return GridView.builder(
        padding: const EdgeInsets.fromLTRB(12, 4, 12, 20),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2, childAspectRatio: 1.12, crossAxisSpacing: 12, mainAxisSpacing: 12),
        itemCount: items.length,
        itemBuilder: (context, index) => _gridTile(items[index], accent),
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 20),
      itemCount: items.length,
      separatorBuilder: (_, __) => Divider(height: 1, indent: 132, color: Colors.white.withValues(alpha: .07)),
      itemBuilder: (context, index) => _listTile(items[index], accent),
    );
  }

  Widget _listTile(MediaItem item, Color accent) {
    final playing = _playingUri == item.uri && _audioPlayer.playing;
    return InkWell(
      onTap: () => _isVideo
        ? Navigator.of(context).push(MaterialPageRoute(builder: (_) => _VideoPlayerPage(item: item)))
        : _playAudio(item),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 4),
        child: Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(9),
              child: SizedBox(width: 116, height: 88,
                child: _MediaThumbnail(manager: _manager, item: item, isVideo: _isVideo)),
            ),
            const SizedBox(width: 13),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(item.name, maxLines: 2, overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                const SizedBox(height: 7),
                Text('${_isVideo && item.width > 0 ? '${item.width}p  •  ' : ''}${_formatSize(item.size)}',
                  style: TextStyle(color: Colors.white.withValues(alpha: .58), fontSize: 12)),
                const SizedBox(height: 6),
                Row(children: [
                  Icon(_isVideo ? Icons.folder_rounded : Icons.music_note_rounded, size: 13, color: accent),
                  const SizedBox(width: 4),
                  Expanded(child: Text(_folderName(item), maxLines: 1, overflow: TextOverflow.ellipsis,
                    style: TextStyle(color: Colors.white.withValues(alpha: .55), fontSize: 11))),
                ]),
              ]),
            ),
            if (_isVideo)
              Text(_formatDuration(item.duration), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600))
            else
              IconButton(
                onPressed: () => _playAudio(item),
                icon: Icon(playing ? Icons.pause_circle_filled_rounded : Icons.play_circle_fill_rounded,
                  color: accent, size: 32),
              ),
            if (_isVideo)
              IconButton(
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => _VideoPlayerPage(item: item))),
                icon: const Icon(Icons.more_vert_rounded),
              ),
          ],
        ),
      ),
    );
  }

  Widget _gridTile(MediaItem item, Color accent) {
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: () => _isVideo
        ? Navigator.of(context).push(MaterialPageRoute(builder: (_) => _VideoPlayerPage(item: item)))
        : _playAudio(item),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Expanded(child: ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: SizedBox(width: double.infinity, child: _MediaThumbnail(manager: _manager, item: item, isVideo: _isVideo)),
        )),
        const SizedBox(height: 6),
        Text(item.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 12)),
        Text(_formatSize(item.size), style: TextStyle(color: Colors.white.withValues(alpha: .55), fontSize: 11)),
      ]),
    );
  }

  String _folderName(MediaItem item) {
    final path = item.path ?? item.uri;
    final clean = path.split('?').first;
    final parts = clean.split('/');
    return parts.length > 1 ? parts[parts.length - 2] : 'On this device';
  }

  Widget _miniPlayer() {
    MediaItem? current;
    for (final item in _items) {
      if (item.uri == _playingUri) { current = item; break; }
    }
    if (current == null) {
      return const SizedBox.shrink();
    }
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 4, 12, 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      decoration: BoxDecoration(color: const Color(0xFF211A32), borderRadius: BorderRadius.circular(14)),
      child: Row(children: [
        const Icon(Icons.music_note_rounded, color: Color(0xFFC4B5FD)),
        const SizedBox(width: 10),
        Expanded(child: Text(current.name, maxLines: 1, overflow: TextOverflow.ellipsis)),
        IconButton(
          onPressed: () => _audioPlayer.playing ? _audioPlayer.pause() : _audioPlayer.play(),
          icon: Icon(_audioPlayer.playing ? Icons.pause_rounded : Icons.play_arrow_rounded)),
      ]),
    );
  }
}

class _MediaThumbnail extends StatefulWidget {
  const _MediaThumbnail({required this.manager, required this.item, required this.isVideo});
  final MediaManager manager;
  final MediaItem item;
  final bool isVideo;

  @override
  State<_MediaThumbnail> createState() => _MediaThumbnailState();
}

class _MediaThumbnailState extends State<_MediaThumbnail> {
  String? _thumbnailPath;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final path = await widget.manager.getThumbnail(
        uriOrPath: widget.item.uri,
        width: widget.isVideo ? 320 : 160,
        dateModified: widget.item.dateModified,
        kind: widget.item.kind,
      );
      if (mounted) {
        setState(() => _thumbnailPath = path);
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    if (_thumbnailPath != null && File(_thumbnailPath!).existsSync()) {
      return Image.file(File(_thumbnailPath!), fit: BoxFit.cover, cacheWidth: 320,
        errorBuilder: (_, __, ___) => _placeholder());
    }
    return _placeholder();
  }

  Widget _placeholder() => Container(
    color: const Color(0xFF202127),
    child: Center(child: Icon(widget.isVideo ? Icons.play_circle_fill_rounded : Icons.music_note_rounded,
      size: 34, color: const Color(0xFFB58BFF))),
  );
}

class _VideoPlayerPage extends StatefulWidget {
  const _VideoPlayerPage({required this.item});
  final MediaItem item;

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
    final uri = Uri.parse(widget.item.uri);
    _controller = uri.scheme == 'content'
      ? VideoPlayerController.contentUri(uri)
      : VideoPlayerController.file(File(widget.item.path ?? uri.toFilePath()));
    _controller.initialize().then((_) {
        if (mounted) {
          setState(() => _ready = true);
        }
        _controller.play();
      }).catchError((Object error) {
        if (mounted) {
          setState(() => _error = error.toString());
        }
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
      backgroundColor: Colors.black,
      appBar: AppBar(backgroundColor: Colors.black, title: Text(widget.item.name,
        maxLines: 1, overflow: TextOverflow.ellipsis)),
      body: Center(
        child: _error != null
          ? Padding(padding: const EdgeInsets.all(24), child: Text('Cannot play this video: $_error'))
          : !_ready
            ? const CircularProgressIndicator()
            : Column(mainAxisSize: MainAxisSize.min, children: [
                AspectRatio(aspectRatio: _controller.value.aspectRatio, child: VideoPlayer(_controller)),
                VideoProgressIndicator(_controller, allowScrubbing: true, padding: const EdgeInsets.all(18)),
                Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  IconButton(onPressed: () => _controller.seekTo(_controller.value.position - const Duration(seconds: 10)),
                    icon: const Icon(Icons.replay_10_rounded, color: Colors.white, size: 34)),
                  IconButton(
                    iconSize: 54,
                    onPressed: () => setState(() => _controller.value.isPlaying ? _controller.pause() : _controller.play()),
                    icon: Icon(_controller.value.isPlaying ? Icons.pause_circle_filled : Icons.play_circle_fill, color: Colors.white)),
                  IconButton(onPressed: () => _controller.seekTo(_controller.value.position + const Duration(seconds: 10)),
                    icon: const Icon(Icons.forward_10_rounded, color: Colors.white, size: 34)),
                ]),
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
    child: Padding(padding: const EdgeInsets.all(28), child: Column(mainAxisSize: MainAxisSize.min, children: [
      Icon(icon, size: 58, color: const Color(0xFFA78BFA)),
      const SizedBox(height: 18),
      Text(title, style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
      const SizedBox(height: 8),
      Text(message, textAlign: TextAlign.center, style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant)),
      const SizedBox(height: 18),
      FilledButton(onPressed: onPressed, child: Text(action)),
    ])),
  );
}
