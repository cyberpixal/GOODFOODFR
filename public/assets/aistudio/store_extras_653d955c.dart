// lib/store_extras.dart — extra Store helpers (no need to touch the Store class)
import 'dart:math' show max;
import 'main.dart';

extension StoreExtras on Store {
  /// True if username + password match an active account (does NOT log in).
  bool credentialsOk(String username, String password) {
    final h = hashPassword(username, password);
    return users.any((x) =>
        x.username.toLowerCase() == username.toLowerCase() && x.passwordHash == h && x.status == 'Active');
  }

  /// Sign in or register an account that was verified by Firebase Auth
  /// (email, phone SMS, Google, Apple). Existing accounts keep their role.
  void signInExternal({
    required String uid,
    required String name,
    String email = '',
    String phone = '',
    int roleId = 1, // 1 = Customer, 3 = Delivery Rider
  }) {
    final uname = 'fb_${uid.length > 8 ? uid.substring(0, 8) : uid}';
    AppUser? u;
    for (final x in users) {
      if (x.username == uname) u = x;
    }
    if (u == null) {
      final nextId = users.fold<int>(0, (a, e) => max(a, e.id)) + 1;
      u = AppUser(
        id: nextId,
        name: name,
        username: uname,
        roleId: roleId,
        phone: phone,
        email: email,
        passwordHash: hashPassword(uname, uid),
      );
      users.add(u);
    }
    me = u;
    changed();
  }

  /// Total to pay after the promo code (same maths as placeOrder).
  double quote(String promoCode) {
    final promo = promoCode.trim().isEmpty ? null : findPromo(promoCode);
    return double.parse((subtotal * (1 - (promo?.pct ?? 0) / 100)).toStringAsFixed(2));
  }

  String? validateSignUp(String name, String username, String phone, String password) {
    if (name.isEmpty || username.isEmpty) return 'Please fill in your name and username.';
    if (phone.isEmpty) return 'Please enter your phone number for OTP verification.';
    if (users.any((u) => u.username.toLowerCase() == username.toLowerCase())) {
      return 'That username is taken. Choose another.';
    }
    if (password.length < 6) return 'Password must be at least 6 characters.';
    return null;
  }

  /// Creates the account and logs in. roleId: 1 = Customer, 3 = Delivery Rider.
  String? completeSignUp(String name, String username, String phone, String password, int roleId) {
    final err = validateSignUp(name, username, phone, password);
    if (err != null) return err;
    final u = AppUser(
      id: users.fold<int>(0, (a, e) => max(a, e.id)) + 1,
      name: name,
      username: username,
      roleId: roleId,
      phone: phone,
      passwordHash: hashPassword(username, password),
    );
    users.add(u);
    me = u;
    changed();
    return null;
  }
}
