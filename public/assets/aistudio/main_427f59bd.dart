// Online Food Delivery System - Flutter version (single file: lib/main.dart)
// Needs: crypto, image_picker (see pubspec.yaml notes). Data is kept in memory only.
import 'package:firebase_core/firebase_core.dart';
import 'firebase_options.dart';
import 'dataconnect_generated/generated.dart';
import 'auth_page.dart';
import 'payment_service.dart';
import 'checkout_page.dart';
import 'customer_ui.dart';
import 'rider_dashboard.dart';
import 'dart:async' show unawaited;
import 'dart:convert';
import 'dart:math' show max;
import 'dart:typed_data';
import 'dart:ui' show PointerDeviceKind;

import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  await PaymentService.init();
  await store.syncFromSql();
  runApp(const FoodDeliveryApp());
}

// ───────────────────────── helpers ─────────────────────────
String hashPassword(String username, String password) =>
    sha256.convert(utf8.encode('fd:${username.toLowerCase()}:$password')).toString();

String rm(double v) => 'RM ${v.toStringAsFixed(2)}';
String today() => DateTime.now().toIso8601String().substring(0, 10);

bool luhn(String n) {
  var sum = 0;
  var dbl = false;
  for (var i = n.length - 1; i >= 0; i--) {
    var x = int.parse(n[i]);
    if (dbl) {
      x *= 2;
      if (x > 9) x -= 9;
    }
    sum += x;
    dbl = !dbl;
  }
  return sum % 10 == 0;
}

String emojiFor(String name) {
  final n = name.toLowerCase();
  if (n.contains('noodle')) return '🍜';
  if (n.contains('chicken')) return '🍗';
  if (n.contains('rice') || n.contains('nasi')) return '🍛';
  if (n.contains('tea') || n.contains('teh')) return '🍵';
  return '🍽️';
}

// ───────────────────────── models ─────────────────────────
const roleNames = {
  1: 'Customer',
  2: 'Restaurant',
  3: 'Delivery Rider',
  4: 'Administrator',
  5: 'Manager',
  6: 'Support Staff',
};

const orderStatuses = ['Pending', 'Preparing', 'Out for delivery', 'Delivered', 'Cancelled'];
const deliveryStatuses = ['Assigned', 'Picked up', 'Delivered'];
const ticketStatuses = ['Open', 'In progress', 'Resolved'];

class AppUser {
  final int id;
  String name, username, passwordHash, phone, email, address;
  int roleId;
  String status = 'Active', headline = '', about = '', skills = '', work = '', bio = '', emoji = '🙂';
  Color color = const Color(0xFF071C46);
  Uint8List? avatar, banner;

  AppUser({
    required this.id,
    required this.name,
    required this.username,
    required this.passwordHash,
    required this.roleId,
    this.phone = '',
    this.email = '',
    this.address = '',
  });
}

class Restaurant {
  final int id;
  final int ownerId;
  String name, cuisine, address, area, status;
  Uint8List? banner;
  Restaurant(this.id, this.ownerId, this.name, this.cuisine, this.address, this.area, this.status);
}

class MenuItem {
  final int id, restId;
  String name, category, description;
  double price;
  bool available;
  Uint8List? photo;
  MenuItem(this.id, this.restId, this.name, this.category, this.description, this.price,
      {this.available = true});
}

class Promo {
  final int id;
  final String code, start, end;
  final double pct;
  final bool active;
  Promo(this.id, this.code, this.pct, this.start, this.end, this.active);
  bool get valid => active && start.compareTo(today()) <= 0 && today().compareTo(end) <= 0;
}

class OrderLine {
  final int itemId, qty;
  final double price;
  OrderLine(this.itemId, this.qty, this.price);
}

class Order {
  final int id, customerId, restId;
  final String date, address, mode;
  final int? promoId;
  final double total;
  final List<OrderLine> lines;
  String status;
  Order(this.id, this.customerId, this.restId, this.date, this.address, this.total, this.lines,
      {this.promoId, this.status = 'Pending', this.mode = 'Delivery'});
}

class Payment {
  final int id, orderId;
  final String method, last4, date;
  final double amount;
  String status;
  Payment(this.id, this.orderId, this.method, this.status, this.last4, this.amount, this.date);
}

class Delivery {
  final int id, orderId, riderUserId;
  String pickup, done, status;
  Delivery(this.id, this.orderId, this.riderUserId, {this.pickup = '', this.done = '', this.status = 'Assigned'});
}

class Ticket {
  final int id, userId;
  final String subject, message, date;
  String status;
  Ticket(this.id, this.userId, this.subject, this.message, this.date, {this.status = 'Open'});
}

// ───────────────────────── data store ─────────────────────────
class Store extends ChangeNotifier {
  AppUser? me;
  final cart = <int, int>{};
  String orderMode = 'Delivery';
  String promoPrefill = '';
  bool riderOnline = true; // Delivery Rider available toggle

  final users = <AppUser>[
    AppUser(id: 1, name: 'Hafsa Hossen', username: 'hafsa', roleId: 6, phone: '60114006785', email: 'hafsa@gmail.com', passwordHash: hashPassword('hafsa', '2234')),
    AppUser(id: 2, name: 'Ibne Wassy', username: 'wasy', roleId: 5, phone: '601130006745', email: 'wasy5@gmail.com', passwordHash: hashPassword('wasy', '1234')),
    AppUser(id: 3, name: 'Tavonga Murowe', username: 'tavonga', roleId: 4, phone: '601120004587', email: 'tavonga7@gmail.com', passwordHash: hashPassword('tavonga', '5543')),
    AppUser(id: 4, name: 'Syed Basim Ali', username: 'basim', roleId: 3, phone: '601150006329', email: 'basim@gmail.com', passwordHash: hashPassword('basim', '2465')),
    AppUser(id: 5, name: 'Alawlaqi Saleh', username: 'saleh', roleId: 2, phone: '601170005840', email: 'saleh4@gmail.com', passwordHash: hashPassword('saleh', '1467')),
    AppUser(id: 6, name: 'Abdelazim Omar Ahmed Omar', username: 'omar', roleId: 1, phone: '601150006131', email: 'omar9@gmail.com', address: '12 Jalan Ampang', passwordHash: hashPassword('omar', '7645')),
  ];

  final restaurants = <Restaurant>[
    Restaurant(1, 5, 'Pelita Resturant', 'Malaysian', 'Jalan Ampang, KL', 'Kuala Lumpur', 'Active'),
  ];

  final menu = <MenuItem>[
    MenuItem(1, 1, 'Chicken Rice', 'Malaysian', 'Steamed Chicken with rice', 10),
    MenuItem(2, 1, 'Fried Noodles', 'Malaysian', 'Malaysian Fried Noodles', 8),
    MenuItem(3, 1, 'Nasi Lemak', 'Malaysian', 'Malaysian Fried rice', 12),
    MenuItem(4, 1, 'Nasi Goreng Udang', 'Malaysian', 'Malaysian Fried Rice', 8),
  ];

  final promos = <Promo>[
    Promo(1, 'WELCOME10', 10, '2026-11-25', '2026-12-31', true),
    Promo(2, 'FOOD15', 15, '2026-11-25', '2026-12-31', true),
    Promo(3, 'FREEDELIVERY', 0, '2026-11-25', '2026-12-31', true),
  ];

  final orders = <Order>[];
  final payments = <Payment>[];
  final deliveries = <Delivery>[];
  final tickets = <Ticket>[];

  // ---- lookups
  String roleOf(AppUser u) => roleNames[u.roleId] ?? '';
  String get myRole => me == null ? '' : roleOf(me!);
  bool get isCustomer => myRole == 'Customer';
  bool get isStaff => myRole == 'Manager' || myRole == 'Administrator';
  AppUser? userById(int id) {
    for (final u in users) {
      if (u.id == id) return u;
    }
    return null;
  }

  MenuItem? itemById(int id) {
    for (final m in menu) {
      if (m.id == id) return m;
    }
    return null;
  }

  int _next(Iterable<int> ids) => ids.isEmpty ? 1 : ids.reduce(max) + 1;
  void changed() => notifyListeners();

  // ---- SQL (Firebase Data Connect). Local seed data stays if SQL is empty/offline.
  Future<void> syncFromSql() async {
    try {
      final res = await ExampleConnector.instance.getStoreData().execute().timeout(const Duration(seconds: 8));
      final d = res.data;
      if (d.restaurants.isNotEmpty) {
        restaurants
          ..clear()
          ..addAll(d.restaurants.map((r) => Restaurant(r.id, r.ownerId, r.name, r.cuisine, r.address, r.area, r.status)));
      }
      if (d.menuItems.isNotEmpty) {
        menu
          ..clear()
          ..addAll(d.menuItems.map((m) =>
              MenuItem(m.id, m.restId, m.name, m.category, m.description, m.price, available: m.available)));
      }
      if (d.promos.isNotEmpty) {
        promos
          ..clear()
          ..addAll(d.promos.map((p) => Promo(p.id, p.code, p.pct, p.startDate, p.endDate, p.active)));
      }
    } catch (e) {
      debugPrint('SQL sync fallback (using local seed data): $e');
    }
    notifyListeners();
  }

  Future<void> saveMenuItemSql(MenuItem m) async {
    try {
      await ExampleConnector.instance
          .addMenuItem(
            id: m.id,
            restId: m.restId,
            name: m.name,
            category: m.category,
            description: m.description,
            price: m.price,
            available: m.available,
          )
          .execute();
    } catch (e) {
      debugPrint('SQL addMenuItem failed: $e');
    }
  }

  Future<void> _saveOrderSql(Order o) async {
    try {
      await ExampleConnector.instance
          .createOrder(
            id: o.id,
            customerId: o.customerId,
            restId: o.restId,
            orderDate: o.date,
            address: o.address,
            mode: o.mode,
            total: o.total,
            status: o.status,
          )
          .execute();
    } catch (e) {
      debugPrint('SQL createOrder failed: $e');
    }
  }

  // ---- auth
  String? login(String username, String password) {
    final h = hashPassword(username, password);
    final found = users.where((x) =>
        x.username.toLowerCase() == username.toLowerCase() && x.passwordHash == h && x.status == 'Active');
    if (found.isEmpty) return 'Invalid username or password. Check both and try again.';
    me = found.first;
    notifyListeners();
    return null;
  }

  String? signUp(String name, String username, String phone, String password) {
    if (name.isEmpty || username.isEmpty) return 'Please fill in your name and username.';
    if (users.any((u) => u.username.toLowerCase() == username.toLowerCase())) {
      return 'That username is taken. Choose another.';
    }
    if (password.length < 6) return 'Password must be at least 6 characters.';
    final u = AppUser(
      id: _next(users.map((e) => e.id)),
      name: name,
      username: username,
      roleId: 1,
      phone: phone,
      passwordHash: hashPassword(username, password),
    );
    users.add(u);
    me = u;
    notifyListeners();
    return null;
  }

  void logout() {
    me = null;
    cart.clear();
    notifyListeners();
  }

  // ---- ordering
  double get subtotal {
    var t = 0.0;
    cart.forEach((id, q) => t += (itemById(id)?.price ?? 0) * q);
    return t;
  }

  Promo? findPromo(String code) {
    final c = code.trim().toUpperCase();
    for (final p in promos) {
      if (p.code == c && p.valid) return p;
    }
    return null;
  }

  Order? placeOrder({required String address, required String promoCode, required String method, String last4 = ''}) {
    if (cart.isEmpty || me == null) return null;
    final promo = promoCode.trim().isEmpty ? null : findPromo(promoCode);
    final sub = subtotal;
    final total = double.parse((sub * (1 - (promo?.pct ?? 0) / 100)).toStringAsFixed(2));
    final lines = cart.entries.map((e) => OrderLine(e.key, e.value, itemById(e.key)!.price)).toList();
    final order = Order(
      _next(orders.map((o) => o.id)),
      me!.id,
      itemById(cart.keys.first)!.restId,
      today(),
      address,
      total,
      lines,
      promoId: promo?.id,
      mode: orderMode,
    );
    orders.insert(0, order);
    unawaited(_saveOrderSql(order));
    payments.add(Payment(_next(payments.map((p) => p.id)), order.id, method,
        method == 'Cash on delivery' ? 'Pending' : 'Paid', last4, total, today()));
    final rider = users.firstWhere((u) => u.roleId == 3, orElse: () => users.first);
    deliveries.add(Delivery(_next(deliveries.map((d) => d.id)), order.id, rider.id));
    cart.clear();
    notifyListeners();
    return order;
  }

  void settleCash(int orderId) {
    for (final p in payments) {
      if (p.orderId == orderId && p.method == 'Cash on delivery') p.status = 'Paid';
    }
  }

  void setOrderStatus(Order o, String s) {
    o.status = s;
    if (s == 'Delivered') settleCash(o.id);
    notifyListeners();
  }

  void setDeliveryStatus(Delivery d, String s) {
    d.status = s;
    if (s == 'Picked up') d.pickup = today();
    if (s == 'Delivered') d.done = today();
    for (final o in orders) {
      if (o.id == d.orderId) {
        if (s == 'Delivered') {
          o.status = 'Delivered';
          settleCash(o.id);
        }
        if (s == 'Picked up') o.status = 'Out for delivery';
      }
    }
    notifyListeners();
  }

  Iterable<Order> get visibleOrders =>
      isCustomer ? orders.where((o) => o.customerId == me!.id) : orders;
}

final store = Store();

// ───────────────────────── brand palette + theme ─────────────────────────
const kEmber = Color(0xFFF5297F); // GOODFOOD pink (primary)
const kCream = Color(0xFFFAE3EB); // light pink
const kMatcha = Color(0xFF071C46); // GOODFOOD navy
const kYolk = Color(0xFFFB9CBE); // soft pink accent
const kTofu = Color(0xFFFEFDFD); // background
const kInk = Color(0xFF071C46);
const kLine = Color(0xFFFABFD7);

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(seedColor: kEmber).copyWith(
    primary: kEmber,
    onPrimary: Colors.white,
    primaryContainer: kYolk,
    onPrimaryContainer: kMatcha,
    secondary: kMatcha,
    onSecondary: kCream,
    secondaryContainer: kCream,
    onSecondaryContainer: kMatcha,
    tertiary: kYolk,
    onTertiary: kMatcha,
    surface: kTofu,
    onSurface: kInk,
    surfaceContainerHighest: kCream,
    outlineVariant: kLine,
  );
  OutlineInputBorder border(Color c, [double w = 1]) =>
      OutlineInputBorder(borderRadius: BorderRadius.circular(18), borderSide: BorderSide(color: c, width: w));
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: kTofu,
    cardColor: Colors.white,
    dividerColor: kLine,
    appBarTheme: const AppBarTheme(
      backgroundColor: kTofu,
      foregroundColor: kMatcha,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(color: kMatcha, fontSize: 22, fontWeight: FontWeight.w800),
    ),
    cardTheme: CardThemeData(
      color: Colors.white,
      elevation: 0,
      margin: const EdgeInsets.symmetric(vertical: 6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24), side: const BorderSide(color: kLine)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: const StadiumBorder(),
        foregroundColor: kMatcha,
        side: const BorderSide(color: kMatcha, width: 1.2),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: kEmber, shape: const StadiumBorder()),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
      border: border(kLine),
      enabledBorder: border(kLine),
      focusedBorder: border(kMatcha, 2),
      errorBorder: border(kEmber),
      focusedErrorBorder: border(kEmber, 2),
      labelStyle: const TextStyle(color: Color(0xFF5D6581)),
      floatingLabelStyle: const TextStyle(color: kMatcha, fontWeight: FontWeight.w600),
    ),
    floatingActionButtonTheme: const FloatingActionButtonThemeData(
      backgroundColor: kMatcha,
      foregroundColor: kCream,
      shape: StadiumBorder(),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: kCream,
      side: BorderSide.none,
      shape: const StadiumBorder(),
      labelStyle: const TextStyle(color: kMatcha, fontWeight: FontWeight.w600),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: ButtonStyle(
        backgroundColor: WidgetStateProperty.resolveWith(
            (st) => st.contains(WidgetState.selected) ? kMatcha : Colors.transparent),
        foregroundColor: WidgetStateProperty.resolveWith(
            (st) => st.contains(WidgetState.selected) ? kCream : kMatcha),
        side: const WidgetStatePropertyAll(BorderSide.none),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: kTofu,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
    ),
    drawerTheme: const DrawerThemeData(backgroundColor: kTofu),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: kMatcha,
      contentTextStyle: const TextStyle(color: kCream),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
    ),
    listTileTheme: const ListTileThemeData(iconColor: kMatcha),
    dividerTheme: const DividerThemeData(color: kLine),
  );
}

// ───────────────────────── app root ─────────────────────────
class FoodDeliveryApp extends StatelessWidget {
  const FoodDeliveryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'GOODFOOD',
      theme: buildTheme(),
      home: ListenableBuilder(
        listenable: store,
        builder: (context, _) => store.me == null ? const AuthPage() : const HomeShell(),
      ),
    );
  }
}

// ───────────────────────── shell with role-based drawer ─────────────────────────
const navByRole = {
  'Customer': ['dash', 'menu', 'orders', 'support', 'profile'],
  'Restaurant': ['dash', 'rest', 'menu', 'orders', 'profile'],
  'Delivery Rider': ['dash', 'dels', 'profile'],
  'Support Staff': ['dash', 'orders', 'support', 'profile'],
  'Manager': ['dash', 'rest', 'menu', 'orders', 'dels', 'pays', 'support', 'users', 'profile'],
  'Administrator': ['dash', 'users', 'db', 'profile'],
};
const navLabel = {
  'dash': 'Dashboard', 'rest': 'My restaurant', 'menu': 'Menu', 'orders': 'Orders', 'dels': 'Deliveries',
  'pays': 'Payments', 'support': 'Support', 'users': 'Users', 'db': 'Database', 'profile': 'My profile',
};
const navIcon = {
  'dash': Icons.dashboard_rounded, 'rest': Icons.storefront_rounded, 'menu': Icons.restaurant_menu_rounded,
  'orders': Icons.receipt_long_rounded, 'dels': Icons.delivery_dining_rounded, 'pays': Icons.payments_rounded,
  'support': Icons.support_agent_rounded, 'users': Icons.people_rounded, 'db': Icons.storage_rounded,
  'profile': Icons.account_circle_rounded,
};
String labelFor(String id) => id == 'dash' && store.isCustomer ? 'Home' : (navLabel[id] ?? '');

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  String page = 'dash';
  String menuQuery = '';
  AppUser? viewing;

  Widget body() {
    switch (page) {
      case 'rest':
        return RestaurantsPage(onMenu: (q) => setState(() {
              menuQuery = q;
              page = 'menu';
            }));
      case 'menu':
        return MenuPage(key: ValueKey(menuQuery), initialQuery: menuQuery, onOrdered: () => setState(() => page = 'orders'));
      case 'orders':
        return const OrdersPage();
      case 'dels':
        return const DeliveriesPage();
      case 'pays':
        return const PaymentsPage();
      case 'support':
        return const SupportPage();
      case 'users':
        return UsersPage(onProfile: (u) => setState(() {
              viewing = u;
              page = 'profile';
            }));
      case 'db':
        return const DatabasePage();
      case 'profile':
        return ProfilePage(user: viewing ?? store.me!);
      default:
        return DashboardPage(onNavigate: go);
    }
  }

  void go(String id) => setState(() {
        page = id;
        viewing = null;
        menuQuery = '';
      });

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final me = store.me;
        if (me == null) return const SizedBox.shrink();
        if (store.isCustomer) return const CustomerShell();
        final nav = navByRole[store.myRole] ?? ['dash', 'profile'];
        final wide = MediaQuery.of(context).size.width >= 900;
        final sidebar = SideNav(
          nav: nav,
          page: page,
          onSelect: (id) {
            go(id);
            if (!wide) Navigator.pop(context);
          },
        );
        if (wide) {
          return Scaffold(
            body: SafeArea(
              child: Row(children: [
                Container(
                  width: 280,
                  margin: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(32),
                    border: Border.all(color: kLine),
                  ),
                  child: sidebar,
                ),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 20, 24, 0),
                      child: Text(labelFor(page),
                          style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: kMatcha)),
                    ),
                    Expanded(child: body()),
                  ]),
                ),
              ]),
            ),
          );
        }
        return Scaffold(
          appBar: AppBar(title: Text(labelFor(page))),
          drawer: Drawer(
            width: 300,
            backgroundColor: kTofu,
            shape: const RoundedRectangleBorder(borderRadius: BorderRadius.horizontal(right: Radius.circular(32))),
            child: sidebar,
          ),
          body: body(),
        );
      },
    );
  }
}

// Sidebar / drawer content: logo, role-based navigation, signed-in user card
class SideNav extends StatelessWidget {
  final List<String> nav;
  final String page;
  final ValueChanged<String> onSelect;
  const SideNav({super.key, required this.nav, required this.page, required this.onSelect});

  @override
  Widget build(BuildContext context) {
    final me = store.me!;
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
          child: const Align(alignment: Alignment.centerLeft, child: GoodFoodLogo(size: 38)),
        ),
        const SizedBox(height: 12),
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: MagneticDock(nav: nav, page: page, onSelect: onSelect),
          ),
        ),
        Container(
          margin: const EdgeInsets.all(12),
          padding: const EdgeInsets.fromLTRB(12, 10, 4, 10),
          decoration: BoxDecoration(color: kCream, borderRadius: BorderRadius.circular(24)),
          child: Row(children: [
            AvatarCircle(user: me, radius: 22),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(me.name,
                    maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(store.myRole, style: const TextStyle(fontSize: 12, color: Color(0xFF5D6581))),
              ]),
            ),
            IconButton(tooltip: 'Log out', icon: const Icon(Icons.logout_rounded, color: kMatcha), onPressed: store.logout),
          ]),
        ),
      ]),
    );
  }
}

// Magnetic dock: icons swell and lean toward the pointer (mouse hover or finger drag)
const double kDockSlot = 56;

class MagneticDock extends StatefulWidget {
  final List<String> nav;
  final String page;
  final ValueChanged<String> onSelect;
  const MagneticDock({super.key, required this.nav, required this.page, required this.onSelect});
  @override
  State<MagneticDock> createState() => _MagneticDockState();
}

class _MagneticDockState extends State<MagneticDock> {
  double? y;

  void _set(Offset p) => setState(() => y = p.dy);
  void _clear() => setState(() => y = null);

  double _scale(int i) {
    final py = y;
    if (py == null) return 1;
    final d = (py - (i * kDockSlot + kDockSlot / 2)).abs();
    final t = (1 - d / (kDockSlot * 2.4)).clamp(0.0, 1.0);
    return 1 + 0.4 * (t * t * (3 - 2 * t));
  }

  @override
  Widget build(BuildContext context) {
    return MouseRegion(
      onHover: (e) => _set(e.localPosition),
      onExit: (_) => _clear(),
      child: Listener(
        onPointerDown: (e) => _set(e.localPosition),
        onPointerMove: (e) => _set(e.localPosition),
        onPointerUp: (e) {
          if (e.kind != PointerDeviceKind.mouse) _clear();
        },
        onPointerCancel: (_) => _clear(),
        child: Column(children: [
          for (var i = 0; i < widget.nav.length; i++)
            DockItem(
              id: widget.nav[i],
              selected: widget.page == widget.nav[i],
              scale: _scale(i),
              onTap: () => widget.onSelect(widget.nav[i]),
            ),
        ]),
      ),
    );
  }
}

class DockItem extends StatelessWidget {
  final String id;
  final bool selected;
  final double scale;
  final VoidCallback onTap;
  const DockItem({super.key, required this.id, required this.selected, required this.scale, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final hot = (scale - 1) / 0.4;
    return SizedBox(
      height: kDockSlot,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 90),
          curve: Curves.easeOut,
          margin: EdgeInsets.only(left: (scale - 1) * 14, top: 4, bottom: 4),
          padding: const EdgeInsets.fromLTRB(6, 0, 16, 0),
          decoration: BoxDecoration(
            color: selected ? kMatcha : kCream.withValues(alpha: (hot * 0.9).clamp(0.0, 1.0)),
            borderRadius: BorderRadius.circular(32),
          ),
          child: Row(children: [
            AnimatedContainer(
              duration: const Duration(milliseconds: 90),
              width: 34 * scale,
              height: 34 * scale,
              decoration: BoxDecoration(shape: BoxShape.circle, color: selected ? kYolk : kCream),
              child: Icon(navIcon[id], size: 18 * scale, color: kMatcha),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(labelFor(id),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                      fontSize: 15 + (scale - 1) * 3,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                      color: selected ? kCream : kInk)),
            ),
          ]),
        ),
      ),
    );
  }
}

// ───────────────────────── small shared widgets ─────────────────────────
class AvatarCircle extends StatelessWidget {
  final AppUser user;
  final double radius;
  const AvatarCircle({super.key, required this.user, this.radius = 24});

  @override
  Widget build(BuildContext context) {
    return CircleAvatar(
      radius: radius,
      backgroundColor: Theme.of(context).colorScheme.surfaceContainerHighest,
      backgroundImage: user.avatar != null ? MemoryImage(user.avatar!) : null,
      child: user.avatar == null ? Text(user.emoji, style: TextStyle(fontSize: radius * 0.9)) : null,
    );
  }
}

class StatTile extends StatelessWidget {
  final String value, label;
  const StatTile(this.value, this.label, {super.key});
  @override
  Widget build(BuildContext context) {
    return Container(
      constraints: const BoxConstraints(minWidth: 150),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: kLine),
      ),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(value, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: kMatcha)),
        const SizedBox(height: 2),
        Text(label, style: const TextStyle(color: Color(0xFF5D6581))),
      ]),
    );
  }
}

class FoodPic extends StatelessWidget {
  final MenuItem item;
  final double size;
  const FoodPic({super.key, required this.item, this.size = 56});

  @override
  Widget build(BuildContext context) {
    if (item.photo != null) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(8),
        child: Image.memory(item.photo!, width: size, height: size, fit: BoxFit.cover),
      );
    }
    return SizedBox(
      width: size,
      height: size,
      child: Center(child: Text(emojiFor(item.name), style: TextStyle(fontSize: size * 0.65))),
    );
  }
}

Widget statusDropdown(String value, List<String> options, void Function(String) onChanged) {
  return DropdownButton<String>(
    value: value,
    items: [for (final o in options) DropdownMenuItem(value: o, child: Text(o))],
    onChanged: (v) {
      if (v != null) onChanged(v);
    },
  );
}

void snack(BuildContext c, String m) => ScaffoldMessenger.of(c).showSnackBar(SnackBar(content: Text(m)));

// ───────────────────────── dashboard ─────────────────────────
class OrderModePicker extends StatelessWidget {
  const OrderModePicker({super.key});
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => SegmentedButton<String>(
        showSelectedIcon: false,
        expandedInsets: EdgeInsets.zero,
        segments: const [
          ButtonSegment(value: 'Delivery', label: Text('Delivery')),
          ButtonSegment(value: 'Dine In', label: Text('Dine In')),
          ButtonSegment(value: 'Self Collect', label: Text('Self Collect')),
        ],
        selected: {store.orderMode},
        onSelectionChanged: (s) {
          store.orderMode = s.first;
          store.changed();
        },
      ),
    );
  }
}

// Dashboards for everyone who is not a customer (each role sees its own numbers)
class DashboardPage extends StatelessWidget {
  final void Function(String)? onNavigate;
  const DashboardPage({super.key, this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final role = store.myRole;
    if (role == 'Administrator') return AdminDashboard(onNavigate: onNavigate);
    if (role == 'Delivery Rider') return RiderDashboardView(onNavigate: onNavigate);
    final List<Widget> tiles;
    final List<Widget> latest;
    final String title;
    final sales = store.orders.fold<double>(0, (s, o) => s + o.total);
    int n(Iterable<Object> x) => x.length;
    switch (role) {
      case 'Restaurant':
        title = 'Incoming orders';
        tiles = [
          StatTile('${n(store.orders.where((o) => o.status == 'Pending'))}', 'New orders'),
          StatTile('${n(store.orders.where((o) => o.status == 'Preparing'))}', 'Preparing'),
          StatTile('${n(store.menu.where((m) => m.available))}', 'Dishes on sale'),
          StatTile(rm(sales), 'Sales'),
        ];
        latest = [for (final o in store.orders.take(5)) OrderCard(order: o)];
      case 'Delivery Rider':
        title = 'My deliveries';
        tiles = [
          StatTile('${n(store.deliveries.where((d) => d.status == 'Assigned'))}', 'Assigned'),
          StatTile('${n(store.deliveries.where((d) => d.status == 'Picked up'))}', 'On the way'),
          StatTile('${n(store.deliveries.where((d) => d.status == 'Delivered'))}', 'Delivered'),
        ];
        latest = [
          for (final d in store.deliveries.reversed.take(5))
            Card(child: ListTile(title: Text('Delivery #${d.id} · Order #${d.orderId}'), trailing: Text(d.status))),
        ];
      case 'Support Staff':
        title = 'Support overview';
        tiles = [
          StatTile('${n(store.tickets.where((t) => t.status == 'Open'))}', 'Open tickets'),
          StatTile('${n(store.tickets.where((t) => t.status == 'In progress'))}', 'In progress'),
          StatTile('${n(store.tickets.where((t) => t.status == 'Resolved'))}', 'Resolved'),
        ];
        latest = [
          for (final t in store.tickets.reversed.take(5))
            Card(child: ListTile(title: Text('#${t.id} ${t.subject}'), subtitle: Text(t.message), trailing: Text(t.status))),
        ];
      default:
        title = 'Business overview';
        tiles = [
          StatTile(rm(sales), 'Total sales'),
          StatTile('${store.orders.length}', 'Total orders'),
          StatTile('${n(store.users.where((u) => u.roleId == 1))}', 'Customers'),
          StatTile('${n(store.menu.where((m) => m.available))}', 'Available items'),
        ];
        latest = [for (final o in store.orders.take(5)) OrderCard(order: o)];
    }
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text(title, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
      Text('Welcome, ${store.me!.name} ($role)'),
      const SizedBox(height: 12),
      Wrap(spacing: 8, runSpacing: 8, children: tiles),
      const SizedBox(height: 16),
      const Text('Latest', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
      if (latest.isEmpty) const Padding(padding: EdgeInsets.only(top: 8), child: Text('Nothing here yet.')),
      ...latest,
    ]);
  }
}

// ───────────────────────── admin dashboard ─────────────────────────
class Panel extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;
  const Panel({super.key, required this.child, this.padding = const EdgeInsets.all(20)});
  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: padding,
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: kLine),
      ),
      child: child,
    );
  }
}

class QuickStat extends StatelessWidget {
  final IconData icon;
  final String value, label;
  final bool dark;
  const QuickStat({super.key, required this.icon, required this.value, required this.label, this.dark = false});
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: dark ? kMatcha : Colors.white,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: dark ? kMatcha : kLine),
      ),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        CircleAvatar(radius: 20, backgroundColor: dark ? kYolk : kCream, child: Icon(icon, size: 20, color: kMatcha)),
        const SizedBox(height: 14),
        FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: Text(value, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: dark ? kCream : kMatcha)),
        ),
        const SizedBox(height: 2),
        Text(label, style: TextStyle(fontSize: 12, color: dark ? kCream.withValues(alpha: 0.75) : const Color(0xFF5D6581))),
      ]),
    );
  }
}

class AdminDashboard extends StatelessWidget {
  final void Function(String)? onNavigate;
  const AdminDashboard({super.key, this.onNavigate});

  static const _dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  Widget _pill(String text, {Color bg = kCream, Color fg = kMatcha}) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
        child: Text(text, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: fg)),
      );

  Widget _legend(Color c, String t) => Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 10, height: 10, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Text(t, style: const TextStyle(fontSize: 12, color: Color(0xFF5D6581))),
      ]);

  Widget _userRow(AppUser u, {bool showPhone = false, bool showStatus = false}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          AvatarCircle(user: u, radius: 20),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(u.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
              Text('@${u.username}', style: const TextStyle(fontSize: 12, color: Color(0xFF5D6581))),
            ]),
          ),
          if (showPhone) ...[
            Text(u.phone, style: const TextStyle(fontSize: 13)),
            const SizedBox(width: 16),
          ],
          _pill(store.roleOf(u)),
          if (showStatus) ...[
            const SizedBox(width: 8),
            u.status == 'Active'
                ? _pill('Active', bg: kMatcha.withValues(alpha: 0.10))
                : _pill(u.status, bg: kEmber.withValues(alpha: 0.12), fg: kEmber),
          ],
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final sales = store.orders.fold<double>(0, (s, o) => s + o.total);
    final first = store.me!.name.split(' ').first;
    final days = [for (var i = 6; i >= 0; i--) DateTime.now().subtract(Duration(days: i))];
    String key(DateTime d) => d.toIso8601String().substring(0, 10);
    final placed = [for (final d in days) store.orders.where((o) => o.date == key(d)).length.toDouble()];
    final delivered = [
      for (final d in days) store.orders.where((o) => o.date == key(d) && o.status == 'Delivered').length.toDouble()
    ];
    final labels = [for (final d in days) _dayNames[d.weekday - 1]];

    final stats = <(IconData, String, String)>[
      (Icons.people_rounded, '${store.users.length}', 'Total users'),
      (Icons.person_rounded, '${store.users.where((u) => u.roleId == 1).length}', 'Customers'),
      (Icons.receipt_long_rounded, '${store.orders.length}', 'Total orders'),
      (Icons.payments_rounded, rm(sales), 'Total sales'),
      (Icons.support_agent_rounded, '${store.tickets.where((t) => t.status == 'Open').length}', 'Open tickets'),
      (Icons.ramen_dining_rounded, '${store.menu.where((m) => m.available).length}', 'Dishes on sale'),
    ];

    return LayoutBuilder(builder: (context, c) {
      final wide = c.maxWidth >= 900;
      final pad = wide ? 24.0 : 16.0;
      final inner = c.maxWidth - pad * 2;
      final cols = inner >= 840 ? 6 : (inner >= 480 ? 3 : 2);
      final cw = (inner - (cols - 1) * 12) / cols;

      final chart = Panel(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('Statistics', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: kMatcha)),
          const SizedBox(height: 2),
          const Text('Orders over the last 7 days', style: TextStyle(fontSize: 12, color: Color(0xFF5D6581))),
          const SizedBox(height: 10),
          Wrap(spacing: 16, children: [_legend(kMatcha, 'Placed'), _legend(kYolk, 'Delivered')]),
          const SizedBox(height: 16),
          SizedBox(
            height: 220,
            width: double.infinity,
            child: CustomPaint(painter: BarChartPainter(placed, delivered, labels)),
          ),
        ]),
      );

      final members = Panel(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Text('New members', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: kMatcha)),
          const SizedBox(height: 6),
          for (final u in store.users.reversed.take(5)) _userRow(u),
        ]),
      );

      final manage = Panel(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            const Expanded(
              child: Text('Manage users', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: kMatcha)),
            ),
            FilledButton(
              style: FilledButton.styleFrom(
                  backgroundColor: kMatcha,
                  foregroundColor: kCream,
                  padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 10)),
              onPressed: () => onNavigate?.call('users'),
              child: const Text('View all'),
            ),
          ]),
          const SizedBox(height: 6),
          for (final u in store.users.take(6)) ...[
            const Divider(height: 1),
            _userRow(u, showPhone: inner >= 640, showStatus: inner >= 480),
          ],
        ]),
      );

      return ListView(padding: EdgeInsets.all(pad), children: [
        Text('Hello, $first 👋', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: kMatcha)),
        const SizedBox(height: 2),
        const Text('Here is how GOODFOOD is doing today.', style: TextStyle(color: Color(0xFF5D6581))),
        const SizedBox(height: 18),
        Wrap(spacing: 12, runSpacing: 12, children: [
          for (var i = 0; i < stats.length; i++)
            SizedBox(
              width: cw,
              child: QuickStat(icon: stats[i].$1, value: stats[i].$2, label: stats[i].$3, dark: i == 2),
            ),
        ]),
        const SizedBox(height: 16),
        if (wide)
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(flex: 3, child: chart),
            const SizedBox(width: 16),
            Expanded(flex: 2, child: members),
          ])
        else ...[
          chart,
          const SizedBox(height: 16),
          members,
        ],
        const SizedBox(height: 16),
        manage,
      ]);
    });
  }
}

// Simple paired bar chart (no extra packages needed)
class BarChartPainter extends CustomPainter {
  final List<double> a, b;
  final List<String> labels;
  BarChartPainter(this.a, this.b, this.labels);

  void _text(Canvas canvas, String s, Offset at, {bool center = false}) {
    final tp = TextPainter(
      text: TextSpan(text: s, style: const TextStyle(fontSize: 10, color: Color(0xFF8A8A80))),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, center ? Offset(at.dx - tp.width / 2, at.dy) : at);
  }

  void _bar(Canvas canvas, double x, double w, double height, double base, Color color) {
    final hh = height < 3 ? 3.0 : height;
    canvas.drawRRect(
      RRect.fromRectAndCorners(Rect.fromLTWH(x, base - hh, w, hh),
          topLeft: const Radius.circular(6), topRight: const Radius.circular(6)),
      Paint()..color = color,
    );
  }

  @override
  void paint(Canvas canvas, Size size) {
    const left = 30.0, bottom = 26.0, top = 6.0;
    final h = size.height - bottom - top;
    final w = size.width - left;
    var peak = 0.0;
    for (final v in [...a, ...b]) {
      if (v > peak) peak = v;
    }
    final maxV = peak <= 4 ? 4.0 : (peak / 4).ceil() * 4.0;
    final grid = Paint()
      ..color = const Color(0xFFEFE3CC)
      ..strokeWidth = 1;
    for (var i = 0; i <= 4; i++) {
      final y = top + h - h * i / 4;
      canvas.drawLine(Offset(left, y), Offset(size.width, y), grid);
      _text(canvas, (maxV * i / 4).toStringAsFixed(0), Offset(0, y - 6));
    }
    final n = a.length;
    final gw = w / n;
    final bw = (gw * 0.26).clamp(6.0, 16.0).toDouble();
    final base = top + h;
    for (var i = 0; i < n; i++) {
      final cx = left + gw * i + gw / 2;
      _bar(canvas, cx - bw - 2, bw, a[i] / maxV * h, base, kMatcha);
      _bar(canvas, cx + 2, bw, b[i] / maxV * h, base, kYolk);
      _text(canvas, labels[i], Offset(cx, size.height - 16), center: true);
    }
  }

  @override
  bool shouldRepaint(covariant BarChartPainter old) => true;
}

// ───────────────────────── restaurants ─────────────────────────
class RestaurantsPage extends StatefulWidget {
  final void Function(String) onMenu;
  const RestaurantsPage({super.key, required this.onMenu});
  @override
  State<RestaurantsPage> createState() => _RestaurantsPageState();
}

class _RestaurantsPageState extends State<RestaurantsPage> {
  String q = '';
  @override
  Widget build(BuildContext context) {
    final list = store.restaurants
        .where((r) => '${r.name} ${r.cuisine} ${r.area}'.toLowerCase().contains(q.toLowerCase()))
        .toList();
    return ListView(padding: const EdgeInsets.all(16), children: [
      TextField(
        decoration: const InputDecoration(prefixIcon: Icon(Icons.search), labelText: 'Search by name, cuisine or area'),
        onChanged: (v) => setState(() => q = v),
      ),
      for (final r in list)
        Card(
          child: ListTile(
            leading: const Text('🏮', style: TextStyle(fontSize: 32)),
            title: Text(r.name),
            subtitle: Text('${r.cuisine} · ${r.address}, ${r.area}\n${r.status}'),
            isThreeLine: true,
            trailing: Row(mainAxisSize: MainAxisSize.min, children: [
              if (const ['Restaurant', 'Manager', 'Administrator'].contains(store.myRole))
                IconButton(
                  icon: const Icon(Icons.edit),
                  onPressed: () => showDialog<void>(context: context, builder: (_) => RestaurantDialog(r: r)),
                ),
              FilledButton(onPressed: () => widget.onMenu(r.name), child: const Text('Menu')),
            ]),
          ),
        ),
      if (list.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No restaurants match your search.')),
    ]);
  }
}

class RestaurantDialog extends StatefulWidget {
  final Restaurant r;
  const RestaurantDialog({super.key, required this.r});
  @override
  State<RestaurantDialog> createState() => _RestaurantDialogState();
}

class _RestaurantDialogState extends State<RestaurantDialog> {
  late final name = TextEditingController(text: widget.r.name);
  late final cuisine = TextEditingController(text: widget.r.cuisine);
  late final address = TextEditingController(text: widget.r.address);
  late final area = TextEditingController(text: widget.r.area);
  late String status = ['Active', 'Closed'].contains(widget.r.status) ? widget.r.status : 'Active';
  late Uint8List? banner = widget.r.banner;

  @override
  void dispose() {
    for (final c in [name, cuisine, address, area]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> pickBanner() async {
    final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 1200, maxHeight: 600, imageQuality: 82);
    if (x == null) return;
    final bytes = await x.readAsBytes();
    setState(() => banner = bytes);
  }

  void save() {
    final r = widget.r;
    r.name = name.text.trim().isEmpty ? r.name : name.text.trim();
    r.cuisine = cuisine.text.trim();
    r.address = address.text.trim();
    r.area = area.text.trim();
    r.status = status;
    r.banner = banner;
    store.changed();
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Edit restaurant'),
      content: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(
            height: 100,
            width: double.infinity,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(8),
              image: banner != null ? DecorationImage(image: MemoryImage(banner!), fit: BoxFit.cover) : null,
            ),
            child: banner == null ? const Text('No banner yet') : null,
          ),
          Row(children: [
            TextButton.icon(onPressed: pickBanner, icon: const Icon(Icons.photo), label: const Text('Choose banner')),
            if (banner != null) TextButton(onPressed: () => setState(() => banner = null), child: const Text('Remove')),
          ]),
          TextField(controller: name, decoration: const InputDecoration(labelText: 'Restaurant name')),
          TextField(controller: cuisine, decoration: const InputDecoration(labelText: 'Cuisine')),
          TextField(controller: address, decoration: const InputDecoration(labelText: 'Address')),
          TextField(controller: area, decoration: const InputDecoration(labelText: 'Area')),
          DropdownButton<String>(
            isExpanded: true,
            value: status,
            items: [for (final s in ['Active', 'Closed']) DropdownMenuItem(value: s, child: Text(s))],
            onChanged: (v) => setState(() => status = v ?? status),
          ),
        ]),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(onPressed: save, child: const Text('Save')),
      ],
    );
  }
}

// ───────────────────────── menu + cart ─────────────────────────
class MenuPage extends StatefulWidget {
  final String initialQuery;
  final VoidCallback onOrdered;
  const MenuPage({super.key, this.initialQuery = '', required this.onOrdered});
  @override
  State<MenuPage> createState() => _MenuPageState();
}

class _MenuPageState extends State<MenuPage> {
  late String q = widget.initialQuery;
  late final ctrl = TextEditingController(text: widget.initialQuery);

  @override
  void dispose() {
    ctrl.dispose();
    super.dispose();
  }

  bool get canEdit => const ['Restaurant', 'Manager', 'Administrator'].contains(store.myRole);

  String restName(int id) => store.restaurants.where((r) => r.id == id).map((r) => r.name).firstOrNull ?? '-';

  Future<void> openCart() async {
    final placed = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const CheckoutPage()));
    if (placed == true && mounted) {
      snack(context, 'Order placed. Thank you!');
      widget.onOrdered();
    }
  }

  Future<void> addItem() async {
    await showDialog<void>(context: context, builder: (_) => const MenuItemDialog());
  }

  @override
  Widget build(BuildContext context) {
    final items = store.menu
        .where((m) => '${m.name} ${m.category} ${m.description} ${restName(m.restId)}'.toLowerCase().contains(q.toLowerCase()))
        .toList();
    final cartCount = store.cart.values.fold<int>(0, (a, b) => a + b);
    return Scaffold(
      floatingActionButton: canEdit ? FloatingActionButton.extended(onPressed: addItem, icon: const Icon(Icons.add), label: const Text('Add item')) : null,
      bottomNavigationBar: store.isCustomer && cartCount > 0
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(8),
                child: FilledButton.icon(
                  onPressed: openCart,
                  icon: const Icon(Icons.shopping_cart),
                  label: Text('View cart ($cartCount) · ${rm(store.subtotal)}'),
                ),
              ),
            )
          : null,
      body: ListView(padding: const EdgeInsets.all(16), children: [
        TextField(
          controller: ctrl,
          decoration: const InputDecoration(prefixIcon: Icon(Icons.search), labelText: 'Search dishes'),
          onChanged: (v) => setState(() => q = v),
        ),
        for (final m in items)
          Card(
            child: ListTile(
              leading: FoodPic(item: m),
              onTap: canEdit ? () => showDialog<void>(context: context, builder: (_) => MenuItemDialog(item: m)) : null,
              title: Text('${m.name} · ${rm(m.price)}'),
              subtitle: Text('${m.category} · ${restName(m.restId)}\n${m.description}${m.available ? '' : '\nSold out'}'),
              isThreeLine: true,
              trailing: store.isCustomer
                  ? FilledButton(
                      onPressed: m.available ? () { store.cart[m.id] = (store.cart[m.id] ?? 0) + 1; store.changed(); } : null,
                      child: Text('Add (${store.cart[m.id] ?? 0})'),
                    )
                  : canEdit
                      ? Switch(value: m.available, onChanged: (v) { m.available = v; store.changed(); })
                      : null,
            ),
          ),
        if (items.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No dishes match your search.')),
      ]),
    );
  }
}

// One window for BOTH adding a new dish and editing an existing one
class MenuItemDialog extends StatefulWidget {
  final MenuItem? item;
  const MenuItemDialog({super.key, this.item});
  @override
  State<MenuItemDialog> createState() => _MenuItemDialogState();
}

class _MenuItemDialogState extends State<MenuItemDialog> {
  late final name = TextEditingController(text: widget.item?.name ?? '');
  late final cat = TextEditingController(text: widget.item?.category ?? 'Malaysian');
  late final desc = TextEditingController(text: widget.item?.description ?? '');
  late final price = TextEditingController(text: widget.item?.price.toStringAsFixed(2) ?? '');
  late Uint8List? photo = widget.item?.photo;
  String error = '';

  @override
  void dispose() {
    for (final c in [name, cat, desc, price]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> pickPhoto() async {
    final x = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      maxWidth: 800,
      maxHeight: 800,
      imageQuality: 82,
    );
    if (x == null) return;
    final bytes = await x.readAsBytes();
    setState(() => photo = bytes);
  }

  void save() {
    final p = double.tryParse(price.text.trim());
    if (name.text.trim().isEmpty || p == null || p < 0) {
      setState(() => error = 'Enter a dish name and a valid price.');
      return;
    }
    final it = widget.item;
    if (it == null) {
      final m = MenuItem(store.menu.fold<int>(0, (a, m) => max(a, m.id)) + 1, store.restaurants.first.id,
          name.text.trim(), cat.text.trim(), desc.text.trim(), p);
      m.photo = photo;
      store.menu.add(m);
      unawaited(store.saveMenuItemSql(m));
    } else {
      it.name = name.text.trim();
      it.category = cat.text.trim();
      it.description = desc.text.trim();
      it.price = p;
      it.photo = photo;
    }
    store.changed();
    Navigator.pop(context);
  }

  void remove() {
    final it = widget.item!;
    store.menu.remove(it);
    store.cart.remove(it.id);
    store.changed();
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final editing = widget.item != null;
    return AlertDialog(
      title: Text(editing ? 'Edit menu item' : 'Add menu item'),
      content: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Container(
            height: 140,
            width: double.infinity,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surfaceContainerHighest,
              borderRadius: BorderRadius.circular(8),
              image: photo != null ? DecorationImage(image: MemoryImage(photo!), fit: BoxFit.cover) : null,
            ),
            child: photo == null ? const Text('No photo yet') : null,
          ),
          Row(children: [
            TextButton.icon(onPressed: pickPhoto, icon: const Icon(Icons.photo), label: const Text('Choose photo')),
            if (photo != null) TextButton(onPressed: () => setState(() => photo = null), child: const Text('Remove')),
          ]),
          TextField(controller: name, decoration: const InputDecoration(labelText: 'Dish name')),
          TextField(controller: cat, decoration: const InputDecoration(labelText: 'Category')),
          TextField(controller: desc, maxLines: 3, decoration: const InputDecoration(labelText: 'Description')),
          TextField(
            controller: price,
            keyboardType: const TextInputType.numberWithOptions(decimal: true),
            decoration: const InputDecoration(labelText: 'Price (RM)'),
          ),
          if (error.isNotEmpty) Text(error, style: const TextStyle(color: Colors.red)),
        ]),
      ),
      actions: [
        if (editing) TextButton(onPressed: remove, child: const Text('Delete', style: TextStyle(color: Colors.red))),
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(onPressed: save, child: const Text('Save')),
      ],
    );
  }
}

// ───────────────────────── orders ─────────────────────────
class OrderCard extends StatelessWidget {
  final Order order;
  const OrderCard({super.key, required this.order});
  @override
  Widget build(BuildContext context) {
    final cust = store.userById(order.customerId)?.name ?? 'Customer ${order.customerId}';
    return Card(
      child: ListTile(
        title: Text('Order #${order.id} — ${rm(order.total)}'),
        subtitle: Text('$cust · ${order.date} · ${order.mode}\n${order.address}'),
        isThreeLine: true,
        trailing: Chip(label: Text(order.status)),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => OrderDetailPage(order: order))),
      ),
    );
  }
}

class OrdersPage extends StatelessWidget {
  const OrdersPage({super.key});
  @override
  Widget build(BuildContext context) {
    final list = store.visibleOrders.toList();
    return ListView(padding: const EdgeInsets.all(16), children: [
      if (list.isEmpty) const Text('No orders yet.'),
      for (final o in list) OrderCard(order: o),
    ]);
  }
}

class OrderDetailPage extends StatelessWidget {
  final Order order;
  const OrderDetailPage({super.key, required this.order});
  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        final pay = store.payments.where((p) => p.orderId == order.id).firstOrNull;
        final del = store.deliveries.where((d) => d.orderId == order.id).firstOrNull;
        final canSet = store.myRole != 'Customer' && store.myRole != 'Delivery Rider';
        return Scaffold(
          appBar: AppBar(title: Text('Order #${order.id}')),
          body: ListView(padding: const EdgeInsets.all(16), children: [
            Text('${store.userById(order.customerId)?.name ?? ''} · ${order.date} · ${order.mode}'),
            Text('Deliver to: ${order.address}'),
            Row(children: [
              const Text('Status: '),
              canSet ? statusDropdown(order.status, orderStatuses, (s) => store.setOrderStatus(order, s)) : Chip(label: Text(order.status)),
            ]),
            const Divider(),
            for (final l in order.lines)
              ListTile(
                dense: true,
                title: Text(store.itemById(l.itemId)?.name ?? 'Item ${l.itemId}'),
                subtitle: Text('Qty ${l.qty} · ${rm(l.price)} each'),
              ),
            const Divider(),
            Text('Total ${rm(order.total)}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            Text('Payment: ${pay == null ? 'not recorded' : '${pay.method} (${pay.status}${pay.last4.isEmpty ? '' : ', card ending ${pay.last4}'})'}'),
            Text('Delivery: ${del?.status ?? 'not assigned'}'),
          ]),
        );
      },
    );
  }
}

// ───────────────────────── deliveries / payments ─────────────────────────
class DeliveriesPage extends StatelessWidget {
  const DeliveriesPage({super.key});
  @override
  Widget build(BuildContext context) {
    final canEdit = const ['Delivery Rider', 'Manager', 'Administrator'].contains(store.myRole);
    final riders = store.users.where((u) => u.roleId == 3).toList();
    return ListView(padding: const EdgeInsets.all(16), children: [
      if (store.deliveries.isEmpty) const Text('No deliveries yet.'),
      for (final d in store.deliveries)
        Card(
          child: ListTile(
            title: Text('Delivery #${d.id} · Order #${d.orderId}'),
            subtitle: Text('Rider: ${store.userById(d.riderUserId)?.name ?? '-'}\nPickup: ${d.pickup.isEmpty ? '-' : d.pickup} · Delivered: ${d.done.isEmpty ? '-' : d.done}'),
            isThreeLine: true,
            trailing: canEdit ? statusDropdown(d.status, deliveryStatuses, (s) => store.setDeliveryStatus(d, s)) : Text(d.status),
          ),
        ),
      const SizedBox(height: 12),
      const Text('Riders', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
      for (final r in riders) ListTile(leading: AvatarCircle(user: r), title: Text(r.name), subtitle: Text('Motorcycle · ${r.phone}')),
    ]);
  }
}

class PaymentsPage extends StatelessWidget {
  const PaymentsPage({super.key});
  @override
  Widget build(BuildContext context) {
    return ListView(padding: const EdgeInsets.all(16), children: [
      if (store.payments.isEmpty) const Text('No payments yet.'),
      for (final p in store.payments)
        Card(
          child: ListTile(
            title: Text('Payment #${p.id} · Order #${p.orderId} · ${rm(p.amount)}'),
            subtitle: Text('${p.method}${p.last4.isEmpty ? '' : ' •••• ${p.last4}'} · ${p.date}'),
            trailing: Chip(label: Text(p.status)),
          ),
        ),
      const Padding(
        padding: EdgeInsets.only(top: 8),
        child: Text('Card payments are simulated. Only the last 4 digits are stored. Passwords are stored as salted SHA-256 hashes.', style: TextStyle(fontSize: 12)),
      ),
    ]);
  }
}

// ───────────────────────── support ─────────────────────────
class SupportPage extends StatelessWidget {
  const SupportPage({super.key});
  @override
  Widget build(BuildContext context) {
    final list = store.isCustomer ? store.tickets.where((t) => t.userId == store.me!.id).toList() : store.tickets;
    return Scaffold(
      floatingActionButton: store.isCustomer
          ? FloatingActionButton.extended(
              onPressed: () => showDialog<void>(context: context, builder: (_) => const NewTicketDialog()),
              icon: const Icon(Icons.add),
              label: const Text('New ticket'))
          : null,
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (list.isEmpty) const Text('No tickets yet.'),
        for (final t in list)
          Card(
            child: ListTile(
              title: Text('#${t.id} ${t.subject}'),
              subtitle: Text('${t.message}\n${t.date}'),
              isThreeLine: true,
              trailing: store.isCustomer ? Text(t.status) : statusDropdown(t.status, ticketStatuses, (s) { t.status = s; store.changed(); }),
            ),
          ),
      ]),
    );
  }
}

class NewTicketDialog extends StatefulWidget {
  const NewTicketDialog({super.key});
  @override
  State<NewTicketDialog> createState() => _NewTicketDialogState();
}

class _NewTicketDialogState extends State<NewTicketDialog> {
  final subject = TextEditingController(), message = TextEditingController();

  @override
  void dispose() {
    subject.dispose();
    message.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('New support ticket'),
      content: Column(mainAxisSize: MainAxisSize.min, children: [
        TextField(controller: subject, decoration: const InputDecoration(labelText: 'Subject')),
        TextField(controller: message, maxLines: 3, decoration: const InputDecoration(labelText: 'Message')),
      ]),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(
          onPressed: () {
            if (subject.text.trim().isEmpty || message.text.trim().isEmpty) return;
            store.tickets.add(Ticket(store.tickets.fold<int>(0, (a, t) => max(a, t.id)) + 1, store.me!.id,
                subject.text.trim(), message.text.trim(), today()));
            store.changed();
            Navigator.pop(context);
          },
          child: const Text('Send ticket'),
        ),
      ],
    );
  }
}

// ───────────────────────── users / database ─────────────────────────
class UsersPage extends StatelessWidget {
  final void Function(AppUser) onProfile;
  const UsersPage({super.key, required this.onProfile});
  @override
  Widget build(BuildContext context) {
    final admin = store.myRole == 'Administrator';
    return ListView(padding: const EdgeInsets.all(8), children: [
      for (final u in store.users)
        ListTile(
          leading: AvatarCircle(user: u),
          title: Text(u.name),
          subtitle: Text('@${u.username} · ${u.phone}'),
          onTap: () => onProfile(u),
          trailing: admin
              ? DropdownButton<int>(
                  value: u.roleId,
                  items: [for (final e in roleNames.entries) DropdownMenuItem(value: e.key, child: Text(e.value))],
                  onChanged: (v) {
                    if (v != null) {
                      u.roleId = v;
                      store.changed();
                    }
                  },
                )
              : Text(store.roleOf(u)),
        ),
    ]);
  }
}

const schema = <List<String>>[
  ['tblCustomers', 'CustomerID*', 'UserID→tblUsers', 'DefaultAddress', 'Area', 'PostCode', 'RegistrationDate'],
  ['tblDeliveries', 'DeliveryID*', 'OrderID→tblOrders', 'RiderID→tblRiders', 'PickupTime', 'DeliveredTime', 'DeliveryStatus', 'ProofOfDelivery'],
  ['tblMenuItems', 'ItemID*', 'ResturantID→tblResturants', 'ItemName', 'Category', 'Description', 'Price', 'Available', 'Photo'],
  ['tblOrderItems', 'OrderItemID*', 'OrderID→tblOrders', 'ItemID→tblMenuItems', 'Quantity', 'UnitPrice'],
  ['tblOrders', 'OrderID*', 'CustomersID→tblCustomers', 'ResturantID→tblResturants', 'PromoID→tblPromotions', 'OrderDate', 'DeliveryAddress', 'OrderStatus', 'TotalAmount'],
  ['tblPayments', 'PaymentID*', 'OrderID→tblOrders', 'Method', 'Amount', 'PaymentStatus', 'PaymentDate'],
  ['tblPromotions', 'PromoID*', 'PromoCode', 'DiscountPercent', 'StartDate', 'EndDate', 'Active'],
  ['tblResturants', 'ResturantID*', 'OwnerUserID→tblUsers', 'ResturantName', 'Cuisine', 'Address', 'Area', 'Status', 'Logo'],
  ['tblRiders', 'RiderID*', 'UserID→tblUsers', 'VehicleType', 'PlateNo', 'Registration Date', 'Availabilty'],
  ['tblRoles', 'RoleID*', 'RoleName'],
  ['tblSupportTickets', 'TicketID*', 'CustomerUserID→tblUsers', 'StaffUserID→tblUsers', 'Subject', 'Message', 'Status', 'CreateDate'],
  ['tblUsers', 'UserID*', 'RoleID→tblRoles', 'FullName', 'Email', 'Phone', 'Username', 'Password (hashed)', 'Status', 'DateRegistered'],
];

class DatabasePage extends StatelessWidget {
  const DatabasePage({super.key});
  @override
  Widget build(BuildContext context) {
    return ListView(padding: const EdgeInsets.all(16), children: [
      const Text('PK is a primary key. FK shows the table a foreign key points to.'),
      for (final t in schema)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t.first, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
              for (final f in t.skip(1))
                Text(f.endsWith('*') ? '${f.substring(0, f.length - 1)}   [PK]' : f.contains('→') ? '${f.split('→')[0]}   [FK → ${f.split('→')[1]}]' : f),
            ]),
          ),
        ),
    ]);
  }
}

// ───────────────────────── profile ─────────────────────────
const avatarEmojis = ['🙂', '😎', '🧑‍🍳', '🛵', '🍜', '🦊', '🐱', '🌶️', '🧋', '👑'];
const profileColors = {
  'Navy': Color(0xFF071C46), 'Pink': Color(0xFFF5297F), 'Ocean': Color(0xFF1D4ED8),
  'Grape': Color(0xFF7C3AED), 'Ginger': Color(0xFFB45309), 'Teal': Color(0xFF0E7490),
};

class ProfilePage extends StatelessWidget {
  final AppUser user;
  const ProfilePage({super.key, required this.user});

  @override
  Widget build(BuildContext context) {
    final own = user.id == store.me!.id;
    final isCust = user.roleId == 1;
    return ListView(padding: const EdgeInsets.all(16), children: [
      isCust ? _instagram(context) : _linkedin(context),
      if (own)
        Padding(
          padding: const EdgeInsets.only(top: 12),
          child: FilledButton.icon(
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => EditProfilePage(user: user))),
            icon: const Icon(Icons.edit),
            label: const Text('Edit profile'),
          ),
        ),
    ]);
  }

  Widget _linkedin(BuildContext context) {
    final cardColor = Theme.of(context).cardColor;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Stack(clipBehavior: Clip.none, children: [
          Container(
            height: 110,
            width: double.infinity,
            decoration: BoxDecoration(
              color: user.color,
              image: user.banner != null ? DecorationImage(image: MemoryImage(user.banner!), fit: BoxFit.cover) : null,
            ),
          ),
          Positioned(
            left: 16,
            bottom: -40,
            child: Container(
              decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: cardColor, width: 4)),
              child: AvatarCircle(user: user, radius: 40),
            ),
          ),
        ]),
        const SizedBox(height: 48),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(user.name, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            Text(user.headline.isEmpty ? store.roleOf(user) : user.headline),
            Text([if (user.work.isNotEmpty) user.work, store.roleOf(user), user.phone, if (user.email.isNotEmpty) user.email].join(' · '),
                style: const TextStyle(fontSize: 12)),
            const SizedBox(height: 12),
            const Text('About', style: TextStyle(fontWeight: FontWeight.bold)),
            Text(user.about.isEmpty ? 'No summary yet.' : user.about),
            const SizedBox(height: 12),
            const Text('Skills', style: TextStyle(fontWeight: FontWeight.bold)),
            Wrap(spacing: 6, children: [
              for (final s in user.skills.split(',').map((e) => e.trim()).where((e) => e.isNotEmpty)) Chip(label: Text(s)),
              if (user.skills.trim().isEmpty) const Text('No skills added yet.'),
            ]),
          ]),
        ),
      ]),
    );
  }

  Widget _instagram(BuildContext context) {
    final mine = store.orders.where((o) => o.customerId == user.id).toList();
    final dishes = <int>{for (final o in mine) for (final l in o.lines) l.itemId};
    final tickets = store.tickets.where((t) => t.userId == user.id).length;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (user.banner != null)
            Container(
              height: 110,
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(10),
                image: DecorationImage(image: MemoryImage(user.banner!), fit: BoxFit.cover),
              ),
            ),
          Row(children: [
            Container(
              padding: const EdgeInsets.all(3),
              decoration: BoxDecoration(shape: BoxShape.circle, gradient: SweepGradient(colors: [user.color, Colors.pinkAccent, user.color])),
              child: Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(shape: BoxShape.circle, color: Theme.of(context).cardColor),
                child: AvatarCircle(user: user, radius: 40),
              ),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('@${user.username}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
                Wrap(spacing: 12, children: [
                  Text('${mine.length} orders'),
                  Text('${dishes.length} dishes tried'),
                  Text('$tickets tickets'),
                ]),
              ]),
            ),
          ]),
          const SizedBox(height: 12),
          Text(user.name, style: const TextStyle(fontWeight: FontWeight.bold)),
          Text(user.bio.isEmpty ? 'No bio yet. Tell people what you love to eat.' : user.bio),
          const SizedBox(height: 12),
          if (dishes.isEmpty) const Text('Order something to fill your food grid.'),
          Wrap(spacing: 4, runSpacing: 4, children: [
            for (final id in dishes)
              Container(
                width: 80,
                height: 80,
                alignment: Alignment.center,
                color: Theme.of(context).colorScheme.surfaceContainerHighest,
                child: Text(emojiFor(store.itemById(id)?.name ?? ''), style: const TextStyle(fontSize: 36)),
              ),
          ]),
        ]),
      ),
    );
  }
}

class EditProfilePage extends StatefulWidget {
  final AppUser user;
  const EditProfilePage({super.key, required this.user});
  @override
  State<EditProfilePage> createState() => _EditProfilePageState();
}

class _EditProfilePageState extends State<EditProfilePage> {
  late final headline = TextEditingController(text: widget.user.headline);
  late final work = TextEditingController(text: widget.user.work);
  late final about = TextEditingController(text: widget.user.about);
  late final skills = TextEditingController(text: widget.user.skills);
  late final bio = TextEditingController(text: widget.user.bio);
  late String emoji = widget.user.emoji;
  late Color color = widget.user.color;
  Uint8List? avatar, banner;
  final picker = ImagePicker();

  @override
  void initState() {
    super.initState();
    avatar = widget.user.avatar;
    banner = widget.user.banner;
  }

  @override
  void dispose() {
    for (final c in [headline, work, about, skills, bio]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> pick(bool isBanner) async {
    final x = await picker.pickImage(
      source: ImageSource.gallery,
      maxWidth: isBanner ? 900 : 256,
      maxHeight: isBanner ? 300 : 256,
      imageQuality: 82,
    );
    if (x == null) return;
    final bytes = await x.readAsBytes();
    setState(() => isBanner ? banner = bytes : avatar = bytes);
  }

  void save() {
    final u = widget.user;
    u.avatar = avatar;
    u.banner = banner;
    u.emoji = emoji;
    u.color = color;
    if (u.roleId == 1) {
      u.bio = bio.text.trim();
    } else {
      u.headline = headline.text.trim();
      u.work = work.text.trim();
      u.about = about.text.trim();
      u.skills = skills.text.trim();
    }
    store.changed();
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final cust = widget.user.roleId == 1;
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile'), actions: [TextButton(onPressed: save, child: const Text('Save'))]),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Row(children: [
          CircleAvatar(radius: 36, backgroundImage: avatar != null ? MemoryImage(avatar!) : null, child: avatar == null ? Text(emoji, style: const TextStyle(fontSize: 32)) : null),
          const SizedBox(width: 12),
          Wrap(spacing: 8, children: [
            OutlinedButton(onPressed: () => pick(false), child: const Text('Profile photo')),
            if (avatar != null) TextButton(onPressed: () => setState(() => avatar = null), child: const Text('Remove')),
          ]),
        ]),
        const SizedBox(height: 12),
        Container(
          height: 90,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(8),
            image: banner != null ? DecorationImage(image: MemoryImage(banner!), fit: BoxFit.cover) : null,
          ),
        ),
        Wrap(spacing: 8, children: [
          OutlinedButton(onPressed: () => pick(true), child: const Text('Banner photo')),
          if (banner != null) TextButton(onPressed: () => setState(() => banner = null), child: const Text('Remove')),
        ]),
        const SizedBox(height: 8),
        const Text('Emoji avatar (used if there is no photo)'),
        DropdownButton<String>(
          value: emoji,
          items: [for (final e in avatarEmojis) DropdownMenuItem(value: e, child: Text(e))],
          onChanged: (v) => setState(() => emoji = v ?? emoji),
        ),
        const Text('Colour'),
        DropdownButton<Color>(
          value: profileColors.values.contains(color) ? color : profileColors.values.first,
          items: [for (final e in profileColors.entries) DropdownMenuItem(value: e.value, child: Text(e.key))],
          onChanged: (v) => setState(() => color = v ?? color),
        ),
        if (cust)
          TextField(controller: bio, maxLength: 150, maxLines: 3, decoration: const InputDecoration(labelText: 'Bio'))
        else ...[
          TextField(controller: headline, maxLength: 80, decoration: const InputDecoration(labelText: 'Headline', hintText: 'e.g. Operations manager')),
          TextField(controller: work, decoration: const InputDecoration(labelText: 'Company or workplace')),
          TextField(controller: about, maxLength: 300, maxLines: 3, decoration: const InputDecoration(labelText: 'About')),
          TextField(controller: skills, decoration: const InputDecoration(labelText: 'Skills (comma separated)')),
        ],
        const SizedBox(height: 12),
        FilledButton(onPressed: save, child: const Text('Save profile')),
      ]),
    );
  }
}