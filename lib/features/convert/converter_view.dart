import 'dart:io';

import 'package:file_picker/file_picker.dart';
// ignore: deprecated_member_use
import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:ffmpeg_kit_flutter_new_full/ffmpeg_kit.dart';
import 'package:ffmpeg_kit_flutter_new_full/return_code.dart';

enum _ConversionKind { videoToMp3, videoFormat, audioFormat }

class ConverterView extends StatefulWidget {
  const ConverterView({super.key});

  @override
  State<ConverterView> createState() => _ConverterViewState();
}

class _ConverterViewState extends State<ConverterView> {
  _ConversionKind _kind = _ConversionKind.videoToMp3;
  String _format = 'mp4';
  PlatformFile? _input;
  bool _working = false;
  String? _resultPath;
  String? _error;

  String get _outputExtension =>
      _kind == _ConversionKind.videoToMp3 ? 'mp3' : _format;

  String _quoted(String path) =>
      "'${path.replaceAll("'", "'\\''")}'";

  Future<void> _pickFile() async {
    final type =
        _kind == _ConversionKind.audioFormat ? FileType.audio : FileType.video;
    final result =
        await FilePicker.platform.pickFiles(type: type, allowMultiple: false);
    if (result != null && result.files.single.path != null) {
      setState(() {
        _input = result.files.single;
        _resultPath = null;
        _error = null;
      });
    }
  }

  Future<void> _convert() async {
    final inputPath = _input?.path;
    if (inputPath == null) return;
    setState(() {
      _working = true;
      _resultPath = null;
      _error = null;
    });
    try {
      final directory = await getApplicationDocumentsDirectory();
      final convertedDir = Directory('${directory.path}/PLAYit/Converted');
      await convertedDir.create(recursive: true);
      final baseName = _input!.name.replaceAll(RegExp(r'\.[^.]+$'), '');
      final outputPath =
          '${convertedDir.path}/${baseName}_converted.$_outputExtension';
      final input = _quoted(inputPath);
      final output = _quoted(outputPath);
      final command = switch (_kind) {
        _ConversionKind.videoToMp3 =>
          '-y -i $input -vn -c:a libmp3lame -q:a 2 $output',
        _ConversionKind.videoFormat => _format == 'webm'
            ? '-y -i $input -c:v libvpx-vp9 -crf 32 -b:v 0 -c:a libopus $output'
            : '-y -i $input -c:v mpeg4 -q:v 4 -c:a aac -b:a 192k $output',
        _ConversionKind.audioFormat => switch (_format) {
            'wav' => '-y -i $input -vn -c:a pcm_s16le $output',
            'ogg' => '-y -i $input -vn -c:a libvorbis -q:a 5 $output',
            _ => '-y -i $input -vn -c:a aac -b:a 192k $output',
          },
      };
      final session = await FFmpegKit.execute(command);
      final code = await session.getReturnCode();
      if (ReturnCode.isSuccess(code) && await File(outputPath).exists()) {
        if (mounted) setState(() => _resultPath = outputPath);
      } else {
        final logs = await session.getOutput();
        throw Exception(logs ?? 'FFmpeg conversion failed.');
      }
    } catch (e) {
      if (mounted) setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _working = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final formats = _kind == _ConversionKind.videoFormat
        ? ['mp4', 'mkv', 'webm']
        : ['m4a', 'wav', 'ogg'];
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      children: [
        Text('Convert on your phone',
            style: Theme.of(context)
                .textTheme
                .headlineMedium
                ?.copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 6),
        Text('No Windows PC or internet connection required.',
            style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant)),
        const SizedBox(height: 22),
        DropdownButtonFormField<_ConversionKind>(
          initialValue: _kind,
          decoration: const InputDecoration(
              labelText: 'Conversion type', border: OutlineInputBorder()),
          items: const [
            DropdownMenuItem(
                value: _ConversionKind.videoToMp3,
                child: Text('Video to MP3')),
            DropdownMenuItem(
                value: _ConversionKind.videoFormat,
                child: Text('Video format conversion')),
            DropdownMenuItem(
                value: _ConversionKind.audioFormat,
                child: Text('Audio format conversion')),
          ],
          onChanged: _working
              ? null
              : (value) => setState(() {
                    _kind = value!;
                    _input = null;
                    _resultPath = null;
                  }),
        ),
        if (_kind != _ConversionKind.videoToMp3) ...[
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            initialValue: formats.contains(_format) ? _format : formats.first,
            decoration: const InputDecoration(
                labelText: 'Output format', border: OutlineInputBorder()),
            items: formats
                .map((item) => DropdownMenuItem(
                    value: item, child: Text(item.toUpperCase())))
                .toList(),
            onChanged: _working
                ? null
                : (value) => setState(() {
                      _format = value!;
                      _resultPath = null;
                    }),
          ),
        ],
        const SizedBox(height: 20),
        OutlinedButton.icon(
          onPressed: _working ? null : _pickFile,
          icon: const Icon(Icons.folder_open_rounded),
          label: Text(_input?.name ?? 'Choose a media file'),
        ),
        if (_input != null) ...[
          const SizedBox(height: 12),
          Text('Selected: ${_input!.name}',
              maxLines: 2, overflow: TextOverflow.ellipsis),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: _working ? null : _convert,
            icon: const Icon(Icons.transform_rounded),
            label: Text(_working ? 'Converting…' : 'Start conversion'),
          ),
        ],
        if (_working) ...[
          const SizedBox(height: 18),
          const LinearProgressIndicator(),
          const SizedBox(height: 8),
          const Text(
              'Conversion is running on this phone. Large videos may take time.'),
        ],
        if (_resultPath != null) ...[
          const SizedBox(height: 20),
          const Row(children: [
            Icon(Icons.check_circle, color: Colors.green),
            SizedBox(width: 8),
            Text('Conversion complete')
          ]),
          const SizedBox(height: 8),
          SelectableText(_resultPath!),
          const SizedBox(height: 6),
          const Text('Saved in PLAYit/Converted inside app storage.'),
        ],
        if (_error != null) ...[
          const SizedBox(height: 18),
          Text(_error!, style: const TextStyle(color: Colors.redAccent)),
        ],
        const SizedBox(height: 22),
        const Text(
            'Convert videos to MP3, convert video formats, and convert audio formats. Available codecs depend on the selected source and output format.'),
      ],
    );
  }
}
