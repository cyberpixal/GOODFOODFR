// From Uiverse.io by JustCode14 - https://uiverse.io/JustCode14/red-dingo-61
// MIT License, Copyright (c) JustCode14

import 'package:flutter/material.dart';
import 'main.dart';

class DayNightSwitch extends StatelessWidget {
  const DayNightSwitch({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final isDay = !store.darkMode;
        const duration = Duration(milliseconds: 400);
        const curve = Cubic(0.81, -0.04, 0.38, 1.5);

        return Semantics(
          button: true,
          toggled: isDay,
          label: isDay ? 'Switch to Dark Mode' : 'Switch to Light Mode',
          child: GestureDetector(
            onTap: store.toggleDarkMode,
            child: Container(
              width: 64,
              height: 35,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(30),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.14),
                    blurRadius: 10,
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(30),
                child: AnimatedContainer(
                  duration: duration,
                  curve: Curves.easeInOut,
                  color: isDay ? const Color(0xFF00A6FF) : const Color(0xFF2A2A2A),
                  child: Stack(
                    children: [
                      // 3 white stars (visible in dark / night mode)
                      AnimatedOpacity(
                        duration: duration,
                        opacity: isDay ? 0.0 : 1.0,
                        child: Stack(
                          children: [
                            _star(left: 40, top: 8),
                            _star(left: 35, top: 19),
                            _star(left: 48, top: 14),
                          ],
                        ),
                      ),
                      // White cloud (visible in light / day mode)
                      Positioned(
                        left: -6,
                        bottom: -8,
                        child: AnimatedOpacity(
                          duration: duration,
                          opacity: isDay ? 1.0 : 0.0,
                          child: CustomPaint(
                            size: const Size(54, 28),
                            painter: _CloudPainter(),
                          ),
                        ),
                      ),
                      // Sliding crescent moon / sun knob
                      AnimatedAlign(
                        duration: duration,
                        curve: curve,
                        alignment: isDay ? Alignment.centerRight : Alignment.centerLeft,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 7),
                          child: SizedBox(
                            width: 20,
                            height: 20,
                            child: CustomPaint(
                              painter: _MoonSunPainter(isDay: isDay),
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _star({required double left, required double top}) {
    return Positioned(
      left: left,
      top: top,
      child: Container(
        width: 4.5,
        height: 4.5,
        decoration: const BoxDecoration(
          color: Colors.white,
          shape: BoxShape.circle,
        ),
      ),
    );
  }
}

class _MoonSunPainter extends CustomPainter {
  final bool isDay;
  _MoonSunPainter({required this.isDay});

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2;

    if (isDay) {
      canvas.drawCircle(center, radius, Paint()..color = const Color(0xFFFFCF48));
    } else {
      final moonPath = Path()
        ..addOval(Rect.fromCircle(center: center, radius: radius));
      final cutout = Path()
        ..addOval(
          Rect.fromCircle(
            center: Offset(center.dx + radius * 0.42, center.dy - radius * 0.25),
            radius: radius * 0.85,
          ),
        );
      final crescent = Path.combine(PathOperation.difference, moonPath, cutout);
      canvas.drawPath(crescent, Paint()..color = Colors.white);
    }
  }

  @override
  bool shouldRepaint(covariant _MoonSunPainter oldDelegate) => oldDelegate.isDay != isDay;
}

class _CloudPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint()..color = Colors.white;
    canvas.drawCircle(Offset(size.width * 0.28, size.height * 0.65), 10, p);
    canvas.drawCircle(Offset(size.width * 0.50, size.height * 0.48), 12, p);
    canvas.drawCircle(Offset(size.width * 0.74, size.height * 0.65), 9, p);
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(size.width * 0.14, size.height * 0.55, size.width * 0.72, size.height * 0.45),
        const Radius.circular(10),
      ),
      p,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
