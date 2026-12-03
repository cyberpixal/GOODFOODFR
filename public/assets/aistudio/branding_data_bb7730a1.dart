import 'dart:convert';
import 'dart:typed_data';

// Temporary 1x1 transparent PNG so the app compiles right away.
final Uint8List _kPlaceholderPng = base64Decode(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
);

final Uint8List kPaperJpg = _kPlaceholderPng;
final Uint8List kLogoPng = _kPlaceholderPng;
final Uint8List kTitlePng = _kPlaceholderPng;