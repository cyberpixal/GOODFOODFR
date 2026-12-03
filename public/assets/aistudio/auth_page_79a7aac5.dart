// lib/auth_page.dart  — GOODFOOD login: opposing vertical poster wall + dig-hole reveal
import 'dart:math' as math;
import 'dart:math' show Random;

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart' show kIsWeb, defaultTargetPlatform, TargetPlatform;
import 'package:flutter/material.dart';

import 'main.dart';
import 'store_extras.dart';

const int kPosterCount = 33; // assets/posters/p01.jpg … p33.jpg
String posterPath(int i) => 'assets/posters/p${((i % kPosterCount) + 1).toString().padLeft(2, '0')}.jpg';

// ───────────── logo (drawn in code, no image files needed) ─────────────
class GoodFoodLogo extends StatelessWidget {
  final double size;
  final bool showWord;
  final Color good;
  const GoodFoodLogo({super.key, this.size = 40, this.showWord = true, this.good = kMatcha});

  @override
  Widget build(BuildContext context) {
    final mark = Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: kEmber, borderRadius: BorderRadius.circular(size * 0.3)),
      child: CustomPaint(painter: _ClochePainter()),
    );
    if (!showWord) return mark;
    return Row(mainAxisSize: MainAxisSize.min, children: [
      mark,
      SizedBox(width: size * 0.28),
      Text.rich(
        TextSpan(children: [
          TextSpan(text: 'GOOD', style: TextStyle(color: good)),
          const TextSpan(text: 'FOOD', style: TextStyle(color: kEmber)),
        ]),
        style: TextStyle(fontSize: size * 0.62, fontWeight: FontWeight.w900, letterSpacing: -0.5, height: 1),
      ),
    ]);
  }
}

class _ClochePainter extends CustomPainter {
  @override
  void paint(Canvas c, Size s) {
    final p = Paint()..color = Colors.white;
    final w = s.width, h = s.height;
    c.drawArc(Rect.fromLTWH(w * 0.22, h * 0.30, w * 0.56, h * 0.56), math.pi, math.pi, true, p);
    c.drawCircle(Offset(w * 0.5, h * 0.27), w * 0.045, p);
    c.drawRRect(
      RRect.fromRectAndRadius(Rect.fromLTWH(w * 0.16, h * 0.62, w * 0.68, h * 0.08), Radius.circular(h * 0.04)),
      p,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

// ───────────── opposing vertical poster wall ─────────────
class PosterWall extends StatefulWidget {
  const PosterWall({super.key});
  @override
  State<PosterWall> createState() => _PosterWallState();
}

class _PosterWallState extends State<PosterWall> with SingleTickerProviderStateMixin {
  late final AnimationController ctl = AnimationController(vsync: this, duration: const Duration(seconds: 70))..repeat();

  @override
  void dispose() {
    ctl.dispose();
    super.dispose();
  }

  Widget _column(int i, double colW, double cardH, double gap, int perCol, double viewH) {
    final cards = [
      for (var k = 0; k < perCol * 2; k++)
        Padding(
          padding: EdgeInsets.only(bottom: gap),
          child: SizedBox(
            width: colW,
            height: cardH,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(14),
              child: Image.asset(posterPath(i * 5 + (k % perCol)),
                  fit: BoxFit.cover, cacheWidth: 360, filterQuality: FilterQuality.low),
            ),
          ),
        ),
    ];
    final up = i.isOdd; // odd columns climb, even columns fall → opposing flow
    final total = perCol * (cardH + gap);
    return SizedBox(
      width: colW,
      height: viewH,
      child: ClipRect(
        child: OverflowBox(
          alignment: Alignment.topCenter,
          minHeight: 0,
          maxHeight: double.infinity,
          child: AnimatedBuilder(
            animation: ctl,
            child: Column(children: cards),
            builder: (_, child) {
              final t = (ctl.value + i * 0.17) % 1.0;
              final dy = up ? -total * t : -total * (1 - t);
              return Transform.translate(offset: Offset(0, dy), child: child);
            },
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, c) {
      final cols = (c.maxWidth / 170).floor().clamp(2, 6);
      const gap = 10.0;
      final colW = (c.maxWidth - gap * (cols + 1)) / cols;
      final cardH = colW * 1.45;
      return Row(children: [
        for (var i = 0; i < cols; i++) ...[
          const SizedBox(width: gap),
          _column(i, colW, cardH, gap, 8, c.maxHeight),
        ],
        const SizedBox(width: gap),
      ]);
    });
  }
}

// ───────────── dig-hole overlay ─────────────
class DigHolePainter extends CustomPainter {
  final double open; // 0 → 1 : hole is dug
  final double expand; // 0 → 1 : hole swallows the screen on success
  DigHolePainter(this.open, this.expand);

  @override
  void paint(Canvas canvas, Size size) {
    final center = size.center(Offset.zero);
    final hw = math.min(size.width * 1.0, 760.0);
    final hh = math.min(size.height * 0.88, 780.0);
    final scale = Curves.easeOutCubic.transform(open) + Curves.easeInCubic.transform(expand) * 3.0;
    if (scale <= 0.001) {
      canvas.drawRect(Offset.zero & size, Paint()..color = kMatcha.withValues(alpha: 0.88));
      return;
    }
    final hole = Rect.fromCenter(center: center, width: hw * scale, height: hh * scale);
    final holePath = Path()..addOval(hole);
    final cover = Path.combine(PathOperation.difference, Path()..addRect(Offset.zero & size), holePath);
    canvas.drawPath(cover, Paint()..color = kMatcha.withValues(alpha: 0.88));

  
    canvas.drawOval(
      hole,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 8
        ..color = kEmber.withValues(alpha: 0.55)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 12),
    );
    canvas.drawOval(
      hole,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.5
        ..color = kYolk,
    );
  }

  @override
  bool shouldRepaint(covariant DigHolePainter old) => old.open != open || old.expand != expand;
}

// ───────────── login / sign-up page ─────────────
enum AuthMethod { username, email, phone }

class AuthPage extends StatefulWidget {
  const AuthPage({super.key});
  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> with TickerProviderStateMixin {
  late final AnimationController dig =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..forward();
  late final AnimationController expand =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 520));
  late final cardScale = CurvedAnimation(parent: dig, curve: const Interval(0.35, 1.0, curve: Curves.easeOutBack));
  late final cardFade = CurvedAnimation(parent: dig, curve: const Interval(0.35, 0.8, curve: Curves.easeOut));

  bool signup = false, hide = true, busy = false;
  AuthMethod method = AuthMethod.username;
  int roleId = 1; // 1 = Customer, 3 = Delivery Rider
  String error = '';
  ConfirmationResult? sms;
  final name = TextEditingController();
  final user = TextEditingController();
  final email = TextEditingController();
  final phone = TextEditingController();
  final pass = TextEditingController();
  final otp = TextEditingController();

  @override
  void dispose() {
    dig.dispose();
    expand.dispose();
    for (final c in [name, user, email, phone, pass, otp]) {
      c.dispose();
    }
    super.dispose();
  }

  bool get showApple => kIsWeb || defaultTargetPlatform == TargetPlatform.iOS || defaultTargetPlatform == TargetPlatform.macOS;

  void fail(String m) => setState(() => error = m);

  Future<void> digIn() async {
    await expand.forward();
  }

  String fbMessage(FirebaseAuthException e) {
    switch (e.code) {
      case 'email-already-in-use':
        return 'That email already has an account. Try logging in.';
      case 'invalid-credential':
      case 'wrong-password':
      case 'user-not-found':
        return 'Wrong email or password.';
      case 'weak-password':
        return 'Password must be at least 6 characters.';
      case 'invalid-email':
        return 'That email address looks wrong.';
      case 'invalid-verification-code':
        return 'That SMS code is not correct.';
      case 'invalid-phone-number':
        return 'Enter a valid phone number, e.g. 012 345 6789.';
      case 'operation-not-allowed':
        return 'This sign-in method is not switched on in Firebase Console yet.';
      case 'popup-closed-by-user':
      case 'canceled':
      case 'web-context-canceled':
        return 'Sign-in cancelled.';
      default:
        return e.message ?? 'Sign-in failed. Try again.';
    }
  }

  Future<void> enterFirebase(User u) async {
    final display = (u.displayName?.isNotEmpty ?? false)
        ? u.displayName!
        : name.text.trim().isNotEmpty
            ? name.text.trim()
            : (u.email ?? u.phoneNumber ?? 'GOODFOOD user');
    await digIn();
    store.signInExternal(
      uid: u.uid,
      name: display,
      email: u.email ?? '',
      phone: u.phoneNumber ?? '',
      roleId: signup ? roleId : 1,
    );
  }

  Future<void> guarded(Future<void> Function() job) async {
    if (busy) return;
    setState(() {
      busy = true;
      error = '';
    });
    try {
      await job();
    } on FirebaseAuthException catch (e) {
      fail(fbMessage(e));
    } catch (_) {
      fail('Something went wrong. Check your connection and try again.');
    } finally {
      if (mounted) {
        setState(() => busy = false);
        if (expand.value > 0 && store.me == null) expand.reverse();
      }
    }
  }

  Future<void> submit() async {
    switch (method) {
      case AuthMethod.username:
        return usernameFlow();
      case AuthMethod.email:
        return guarded(emailFlow);
      case AuthMethod.phone:
        return guarded(phoneFlow);
    }
  }

  Future<void> usernameFlow() async {
    if (!signup) {
      if (!store.credentialsOk(user.text.trim(), pass.text)) {
        return fail('Invalid username or password. Check both and try again.');
      }
      setState(() => error = '');
      await digIn();
      store.login(user.text.trim(), pass.text);
      return;
    }
    final err = store.validateSignUp(name.text.trim(), user.text.trim(), phone.text.trim(), pass.text);
    if (err != null) return fail(err);
    setState(() => error = '');
    final ok = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (_) => DemoOtpDialog(phone: phone.text.trim(), roleLabel: roleId == 3 ? 'Delivery Rider' : 'Customer'),
    );
    if (ok != true) return;
    await digIn();
    final e2 = store.completeSignUp(name.text.trim(), user.text.trim(), phone.text.trim(), pass.text, roleId);
    if (e2 != null && mounted) {
      expand.reverse();
      fail(e2);
    }
  }

  Future<void> emailFlow() async {
    final em = email.text.trim();
    if (!em.contains('@') || pass.text.length < 6) {
      return fail('Enter a valid email and a password of 6+ characters.');
    }
    final auth = FirebaseAuth.instance;
    if (signup) {
      if (name.text.trim().isEmpty) return fail('Please enter your name.');
      final cred = await auth.createUserWithEmailAndPassword(email: em, password: pass.text);
      await cred.user?.updateDisplayName(name.text.trim());
      await enterFirebase(cred.user!);
    } else {
      final cred = await auth.signInWithEmailAndPassword(email: em, password: pass.text);
      await enterFirebase(cred.user!);
    }
  }

  String e164(String raw) {
    var d = raw.replaceAll(RegExp(r'[\s\-()]'), '');
    if (d.startsWith('+')) return d;
    if (d.startsWith('0')) return '+60${d.substring(1)}';
    if (d.startsWith('60')) return '+$d';
    return '+$d';
  }

  Future<void> phoneFlow() async {
    final auth = FirebaseAuth.instance;
    if (sms == null) {
      if (phone.text.trim().length < 8) return fail('Enter your mobile number.');
      if (signup && name.text.trim().isEmpty) return fail('Please enter your name.');
      sms = await auth.signInWithPhoneNumber(e164(phone.text));
      if (mounted) setState(() {});
      return;
    }
    if (otp.text.trim().length < 6) return fail('Enter the 6-digit code we texted you.');
    final cred = await sms!.confirm(otp.text.trim());
    await enterFirebase(cred.user!);
  }

  Future<void> social(AuthProvider p) => guarded(() async {
        final auth = FirebaseAuth.instance;
        final cred = kIsWeb ? await auth.signInWithPopup(p) : await auth.signInWithProvider(p);
        await enterFirebase(cred.user!);
      });

  void showDemo() {
    const demos = [
      ('tavonga', '5543', 'Admin'),
      ('wasy', '1234', 'Manager'),
      ('hafsa', '2234', 'Support'),
      ('basim', '2465', 'Rider'),
      ('omar', '7645', 'Customer'),
      ('saleh', '1467', 'Restaurant'),
    ];
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          const Padding(
            padding: EdgeInsets.only(bottom: 8),
            child: Text('Demo accounts · tap to fill', style: TextStyle(fontWeight: FontWeight.w800, color: kMatcha)),
          ),
          for (final d in demos)
            ListTile(
              dense: true,
              leading: const Icon(Icons.person_outline_rounded),
              title: Text('${d.$1} / ${d.$2}'),
              trailing: Text(d.$3),
              onTap: () {
                setState(() {
                  signup = false;
                  method = AuthMethod.username;
                  user.text = d.$1;
                  pass.text = d.$2;
                  error = '';
                });
                Navigator.pop(ctx);
              },
            ),
        ]),
      ),
    );
  }

  Widget field(TextEditingController c, String label, IconData icon,
      {TextInputType? type, bool obscure = false, Widget? suffix, VoidCallback? onSubmit, bool next = true}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TextField(
        controller: c,
        obscureText: obscure,
        keyboardType: type,
        textInputAction: next ? TextInputAction.next : TextInputAction.done,
        onSubmitted: onSubmit == null ? null : (_) => onSubmit(),
        decoration: InputDecoration(
          labelText: label,
          prefixIcon: Icon(icon),
          suffixIcon: suffix,
          isDense: true,
        ),
      ),
    );
  }

  String mLabel(AuthMethod m) => switch (m) {
        AuthMethod.username => 'Username',
        AuthMethod.email => 'Email',
        AuthMethod.phone => 'Phone SMS',
      };

  @override
  Widget build(BuildContext context) {
    final passField = field(
      pass,
      signup ? 'Password (6+ characters)' : 'Password',
      Icons.lock_outline_rounded,
      obscure: hide,
      next: false,
      onSubmit: submit,
      suffix: IconButton(
        icon: Icon(hide ? Icons.visibility_outlined : Icons.visibility_off_outlined),
        onPressed: () => setState(() => hide = !hide),
      ),
    );

    final inputs = <Widget>[
      if (signup && !(method == AuthMethod.phone && sms != null))
        field(name, 'Full name', Icons.badge_outlined),
      if (method == AuthMethod.username) ...[
        field(user, 'Username', Icons.person_outline_rounded),
        if (signup) field(phone, 'Phone (for demo OTP)', Icons.sms_outlined, type: TextInputType.phone),
        passField,
      ],
      if (method == AuthMethod.email) ...[
        field(email, 'Email address', Icons.alternate_email_rounded, type: TextInputType.emailAddress),
        passField,
      ],
      if (method == AuthMethod.phone) ...[
        if (sms == null)
          field(phone, 'Mobile number', Icons.phone_iphone_rounded, type: TextInputType.phone, onSubmit: submit, next: false)
        else
          field(otp, '6-digit SMS code', Icons.pin_outlined, type: TextInputType.number, onSubmit: submit, next: false),
      ],
    ];

    final buttonText = busy
        ? 'Please wait…'
        : method == AuthMethod.phone
            ? (sms == null ? 'Send SMS code' : 'Verify & continue')
            : (signup ? (method == AuthMethod.username ? 'Send demo OTP & register' : 'Create account') : 'Log in');

    final card = Container(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 12),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: kLine),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: 0.35), blurRadius: 30, offset: const Offset(0, 12))],
      ),
      child: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Center(child: GoodFoodLogo(size: 36)),
          const SizedBox(height: 4),
          const Center(
            child: Text('Order · Enjoy · Delivered',
                style: TextStyle(color: Color(0xFF5D6581), fontSize: 12, letterSpacing: 1)),
          ),
          const SizedBox(height: 12),
          SegmentedButton<bool>(
            showSelectedIcon: false,
            segments: const [
              ButtonSegment(value: false, label: Text('Log in')),
              ButtonSegment(value: true, label: Text('Sign up')),
            ],
            selected: {signup},
            onSelectionChanged: (s) => setState(() {
              signup = s.first;
              error = '';
              sms = null;
            }),
          ),
          const SizedBox(height: 10),
          if (signup) ...[
            SegmentedButton<int>(
              showSelectedIcon: false,
              segments: const [
                ButtonSegment(value: 1, icon: Icon(Icons.person_rounded), label: Text('Customer')),
                ButtonSegment(value: 3, icon: Icon(Icons.delivery_dining_rounded), label: Text('Rider')),
              ],
              selected: {roleId},
              onSelectionChanged: (s) => setState(() => roleId = s.first),
            ),
            const SizedBox(height: 10),
          ],
          Wrap(spacing: 8, children: [
            for (final m in AuthMethod.values)
              ChoiceChip(
                label: Text(mLabel(m)),
                selected: method == m,
                selectedColor: kEmber,
                showCheckmark: false,
                labelStyle: TextStyle(color: method == m ? Colors.white : kMatcha, fontWeight: FontWeight.w600),
                onSelected: (_) => setState(() {
                  method = m;
                  error = '';
                  sms = null;
                }),
              ),
          ]),
          const SizedBox(height: 12),
          ...inputs,
          if (error.isNotEmpty)
            Container(
              margin: const EdgeInsets.only(bottom: 10),
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: kEmber.withValues(alpha: 0.10), borderRadius: BorderRadius.circular(14)),
              child: Row(children: [
                const Icon(Icons.error_outline_rounded, color: kEmber, size: 18),
                const SizedBox(width: 8),
                Expanded(child: Text(error, style: const TextStyle(color: kEmber, fontSize: 13))),
              ]),
            ),
          FilledButton(onPressed: busy ? null : submit, child: Text(buttonText)),
          const SizedBox(height: 10),
          Row(children: const [
            Expanded(child: Divider()),
            Padding(padding: EdgeInsets.symmetric(horizontal: 8), child: Text('or continue with', style: TextStyle(fontSize: 12))),
            Expanded(child: Divider()),
          ]),
          const SizedBox(height: 10),
          Row(children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: busy ? null : () => social(GoogleAuthProvider()),
                icon: const Icon(Icons.g_mobiledata_rounded, size: 28),
                label: const Text('Google'),
              ),
            ),
            if (showApple) ...[
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: busy ? null : () => social(AppleAuthProvider()),
                  icon: const Icon(Icons.apple),
                  label: const Text('Apple'),
                ),
              ),
            ],
          ]),
          if (!signup)
            TextButton.icon(
              onPressed: showDemo,
              icon: const Icon(Icons.science_outlined, size: 18),
              label: const Text('Demo accounts'),
            ),
        ]),
      ),
    );

    return Scaffold(
      backgroundColor: kMatcha,
      body: Stack(children: [
        const Positioned.fill(child: PosterWall()),
        Positioned.fill(
          child: IgnorePointer(
            child: AnimatedBuilder(
              animation: Listenable.merge([dig, expand]),
              builder: (_, _) => CustomPaint(painter: DigHolePainter(dig.value, expand.value)),
            ),
          ),
        ),
        SafeArea(
          child: LayoutBuilder(
            builder: (context, c) => Center(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: ConstrainedBox(
                  constraints: BoxConstraints(maxWidth: 400, maxHeight: c.maxHeight - 24),
                  child: AnimatedBuilder(
                    animation: expand,
                    builder: (_, child) => Opacity(opacity: 1 - expand.value, child: child),
                    child: FadeTransition(opacity: cardFade, child: ScaleTransition(scale: cardScale, child: card)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ]),
    );
  }
}

// ───────────── demo OTP dialog (username sign-up, unchanged behaviour) ─────────────
class DemoOtpDialog extends StatefulWidget {
  final String phone;
  final String roleLabel;
  const DemoOtpDialog({super.key, required this.phone, required this.roleLabel});
  @override
  State<DemoOtpDialog> createState() => _DemoOtpDialogState();
}

class _DemoOtpDialogState extends State<DemoOtpDialog> {
  late String generatedOtp = _makeOtp();
  final otpCtrl = TextEditingController();
  String otpError = '';

  String _makeOtp() => (100000 + Random().nextInt(900000)).toString();

  @override
  void dispose() {
    otpCtrl.dispose();
    super.dispose();
  }

  void verify() {
    if (otpCtrl.text.trim() != generatedOtp) {
      setState(() => otpError = 'Incorrect OTP code. Enter $generatedOtp to verify.');
      return;
    }
    Navigator.pop(context, true);
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Row(children: [
        Icon(Icons.verified_user_rounded, color: kMatcha),
        SizedBox(width: 8),
        Expanded(child: Text('Demo OTP Verification', style: TextStyle(color: kMatcha, fontWeight: FontWeight.w800))),
      ]),
      content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Registering as ${widget.roleLabel} for ${widget.phone}.'),
        const SizedBox(height: 12),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: kMatcha, borderRadius: BorderRadius.circular(18)),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('DEMO SMS OTP CODE', style: TextStyle(color: kCream, fontSize: 11, letterSpacing: 1.2)),
                const SizedBox(height: 2),
                Text(generatedOtp,
                    style: const TextStyle(color: kYolk, fontSize: 26, fontWeight: FontWeight.w900, letterSpacing: 6)),
              ]),
            ),
            IconButton(
              tooltip: 'Auto-fill OTP',
              icon: const Icon(Icons.auto_fix_high_rounded, color: kCream),
              onPressed: () => setState(() {
                otpCtrl.text = generatedOtp;
                otpError = '';
              }),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        TextField(
          controller: otpCtrl,
          keyboardType: TextInputType.number,
          maxLength: 6,
          onSubmitted: (_) => verify(),
          decoration: const InputDecoration(labelText: 'Enter 6-digit OTP', prefixIcon: Icon(Icons.pin_outlined)),
        ),
        if (otpError.isNotEmpty)
          Text(otpError, style: const TextStyle(color: kEmber, fontSize: 12, fontWeight: FontWeight.w600)),
      ]),
      actions: [
        TextButton(
          onPressed: () => setState(() {
            generatedOtp = _makeOtp();
            otpCtrl.clear();
            otpError = '';
          }),
          child: const Text('Resend OTP'),
        ),
        TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
        FilledButton(onPressed: verify, child: const Text('Verify & Create')),
      ],
    );
  }
}
