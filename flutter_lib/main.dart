// lib/main.dart — GOODFOOD Flutter app with Light/Dark Mode, Seeded Data, and all 6 Role Workflows
import 'package:firebase_core/firebase_core.dart';
import 'package:crypto/crypto.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:async' show unawaited;
import 'dart:convert';
import 'dart:math' show max;
import 'dart:typed_data';
import 'dart:ui' show PointerDeviceKind;

import 'auth_page.dart';
import 'checkout_page.dart';
import 'customer_ui.dart';
import 'dataconnect_generated/generated.dart';
import 'firebase_options.dart';
import 'rider_dashboard.dart';
import 'theme_switch.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  await store.syncFromSql();
  runApp(const FoodDeliveryApp());
}

// ───────────────────────── helpers ─────────────────────────
String hashPassword(String username, String password) =>
    sha256.convert(utf8.encode('fd:${username.toLowerCase()}:$password')).toString();

String rm(double v) => 'RM ${v.toStringAsFixed(2)}';
String today() => DateTime.now().toIso8601String().substring(0, 10);

bool luhn(String n) {
  final digits = n.replaceAll(RegExp(r'\D'), '');
  if (digits.length < 13) return false;
  var sum = 0;
  var dbl = false;
  for (var i = digits.length - 1; i >= 0; i--) {
    var x = int.parse(digits[i]);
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
  final List<String> replies;
  Ticket(this.id, this.userId, this.subject, this.message, this.date,
      {this.status = 'Open', List<String>? replies})
      : replies = replies ?? <String>[];
}

class InventoryItem {
  final int id;
  String name, unit;
  int stock, reorderAt;
  InventoryItem(this.id, this.name, this.unit, this.stock, this.reorderAt);
}

class Recipe {
  final int id;
  String title, category, ingredients, steps;
  int prepMinutes;
  Recipe(this.id, this.title, this.category, this.prepMinutes, this.ingredients, this.steps);
}

// ───────────────────────── data store ─────────────────────────
class Store extends ChangeNotifier {
  Store() {
    seedDemoData(notify: false);
  }

  AppUser? me;
  final cart = <int, int>{};
  String orderMode = 'Delivery';
  String promoPrefill = '';
  bool riderOnline = true;
  bool darkMode = false;
  bool allowCod = true;
  bool autoAssignRider = true;

  final users = <AppUser>[];
  final restaurants = <Restaurant>[];
  final menu = <MenuItem>[];
  final promos = <Promo>[];
  final orders = <Order>[];
  final payments = <Payment>[];
  final deliveries = <Delivery>[];
  final tickets = <Ticket>[];
  final inventory = <InventoryItem>[];
  final recipes = <Recipe>[];

  void toggleDarkMode() {
    darkMode = !darkMode;
    notifyListeners();
  }

  void seedDemoData({bool notify = true}) {
    final day = today();
    users
      ..clear()
      ..addAll([
        AppUser(id: 1, name: 'Hafsa Hossen', username: 'hafsa', roleId: 6, phone: '60114006785', email: 'hafsa@gmail.com', passwordHash: hashPassword('hafsa', '2234')),
        AppUser(id: 2, name: 'Ibne Wassy', username: 'wasy', roleId: 5, phone: '601130006745', email: 'wasy5@gmail.com', passwordHash: hashPassword('wasy', '1234')),
        AppUser(id: 3, name: 'Tavonga Murowe', username: 'tavonga', roleId: 4, phone: '601120004587', email: 'tavonga7@gmail.com', passwordHash: hashPassword('tavonga', '5543')),
        AppUser(id: 4, name: 'Syed Basim Ali', username: 'basim', roleId: 3, phone: '601150006329', email: 'basim@gmail.com', passwordHash: hashPassword('basim', '2465')),
        AppUser(id: 5, name: 'Alawlaqi Saleh', username: 'saleh', roleId: 2, phone: '601170005840', email: 'saleh4@gmail.com', passwordHash: hashPassword('saleh', '1467')),
        AppUser(id: 6, name: 'Abdelazim Omar Ahmed Omar', username: 'omar', roleId: 1, phone: '601150006131', email: 'omar9@gmail.com', address: '12 Jalan Ampang', passwordHash: hashPassword('omar', '7645')),
      ]);

    restaurants
      ..clear()
      ..add(Restaurant(1, 5, 'Pelita Restaurant', 'Malaysian', 'Jalan Ampang, KL', 'Kuala Lumpur', 'Active'));

    menu
      ..clear()
      ..addAll([
        MenuItem(1, 1, 'Chicken Rice', 'Malaysian', 'Steamed Chicken with fragrant rice', 10),
        MenuItem(2, 1, 'Fried Noodles', 'Malaysian', 'Wok-fried Malaysian noodles', 8),
        MenuItem(3, 1, 'Nasi Lemak', 'Malaysian', 'Coconut rice with sambal & anchovies', 12),
        MenuItem(4, 1, 'Nasi Goreng Udang', 'Malaysian', 'Malaysian prawn fried rice', 8),
      ]);

    promos
      ..clear()
      ..addAll([
        Promo(1, 'WELCOME10', 10, '2026-01-01', '2027-12-31', true),
        Promo(2, 'FOOD15', 15, '2026-01-01', '2027-12-31', true),
        Promo(3, 'FREEDELIVERY', 0, '2026-01-01', '2027-12-31', true),
      ]);

    orders
      ..clear()
      ..addAll([
        Order(101, 6, 1, day, '12 Jalan Ampang, KL', 22.0, [OrderLine(1, 1, 10), OrderLine(3, 1, 12)], status: 'Pending'),
        Order(102, 6, 1, day, 'Menara Citibank, KL', 16.0, [OrderLine(2, 2, 8)], status: 'Preparing'),
        Order(103, 6, 1, day, 'Pavilion Suites, Bukit Bintang', 18.0, [OrderLine(1, 1, 10), OrderLine(4, 1, 8)], status: 'Out for delivery'),
        Order(104, 6, 1, day, '12 Jalan Ampang, KL', 24.0, [OrderLine(3, 2, 12)], status: 'Delivered'),
      ]);

    payments
      ..clear()
      ..addAll([
        Payment(1, 101, 'Cash on delivery', 'Pending', '', 22.0, day),
        Payment(2, 102, "Touch 'n Go eWallet", 'Paid', '6131', 16.0, day),
        Payment(3, 103, 'Cash on delivery', 'Pending', '', 18.0, day),
        Payment(4, 104, 'Card', 'Paid', '4242', 24.0, day),
      ]);

    deliveries
      ..clear()
      ..addAll([
        Delivery(1, 101, 4, status: 'Assigned'),
        Delivery(2, 102, 4, status: 'Assigned'),
        Delivery(3, 103, 4, pickup: day, status: 'Picked up'),
        Delivery(4, 104, 4, pickup: day, done: day, status: 'Delivered'),
      ]);

    tickets
      ..clear()
      ..addAll([
        Ticket(1, 6, 'Extra ginger chili for #101', 'Please include two extra chili tubs.', day, status: 'Open'),
        Ticket(2, 6, 'Gate instructions for rider', 'Call at Lobby B security desk on arrival.', day,
            status: 'In progress', replies: ['Hafsa: Shared Lobby B note with Basim.']),
        Ticket(3, 6, 'Promo receipt confirmation', 'Confirming WELCOME10 applied on #104.', day,
            status: 'Resolved', replies: ['Hafsa: Receipt emailed to omar9@gmail.com.']),
      ]);

    inventory
      ..clear()
      ..addAll([
        InventoryItem(1, 'Fragrant Jasmine Rice', 'kg', 38, 15),
        InventoryItem(2, 'Free-Range Chicken', 'pcs', 8, 12),
        InventoryItem(3, 'Tiger Prawns', 'kg', 6, 8),
        InventoryItem(4, 'House Sambal Paste', 'liters', 14, 5),
      ]);

    recipes
      ..clear()
      ..addAll([
        Recipe(1, 'Signature Sambal Tumis', 'Condiment', 45, 'Dried chilies, shallots, garlic, belacan, tamarind',
            '1. Blend chilies & shallots.\n2. Slow fry 25 mins.\n3. Season with tamarind & palm sugar.'),
        Recipe(2, 'Hainanese Poached Chicken', 'Main', 50, 'Whole chicken, ginger, scallions, sesame oil',
            '1. Simmer ginger stock.\n2. Poach chicken 30 mins.\n3. Chill in ice bath and glaze.'),
      ]);

    if (notify) notifyListeners();
  }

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

  Future<void> syncFromSql() async {
    try {
      final res = await ExampleConnector.instance.getStoreData().execute().timeout(const Duration(seconds: 6));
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
    payments.insert(
      0,
      Payment(_next(payments.map((p) => p.id)), order.id, method,
          method == 'Cash on delivery' ? 'Pending' : 'Paid', last4, total, today()),
    );
    final rider = users.firstWhere((u) => u.roleId == 3 && u.status == 'Active', orElse: () => users.first);
    deliveries.insert(0, Delivery(_next(deliveries.map((d) => d.id)), order.id, rider.id));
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

  Iterable<Order> get visibleOrders => isCustomer ? orders.where((o) => o.customerId == me!.id) : orders;
}

final store = Store();

// ───────────────────────── brand palette + light/dark themes ─────────────────────────
const kEmber = Color(0xFFF5297F);
const kCream = Color(0xFFFAE3EB);
const kMatcha = Color(0xFF071C46);
const kYolk = Color(0xFFFB9CBE);
const kTofu = Color(0xFFFEFDFD);
const kInk = Color(0xFF071C46);
const kLine = Color(0xFFFABFD7);

ThemeData buildTheme({bool dark = false}) {
  final bg = dark ? const Color(0xFF121216) : kTofu;
  final card = dark ? const Color(0xFF1C1C24) : Colors.white;
  final surfaceAlt = dark ? const Color(0xFF262632) : kCream;
  final borderCol = dark ? const Color(0xFF2D2D3A) : kLine;
  final textCol = dark ? const Color(0xFFF8FAFC) : kInk;

  final scheme = ColorScheme.fromSeed(
    seedColor: kEmber,
    brightness: dark ? Brightness.dark : Brightness.light,
  ).copyWith(
    primary: kEmber,
    onPrimary: Colors.white,
    secondary: dark ? kEmber : kMatcha,
    surface: bg,
    onSurface: textCol,
    surfaceContainerHighest: surfaceAlt,
    outlineVariant: borderCol,
  );

  OutlineInputBorder border(Color c, [double w = 1]) =>
      OutlineInputBorder(borderRadius: BorderRadius.circular(18), borderSide: BorderSide(color: c, width: w));

  return ThemeData(
    useMaterial3: true,
    brightness: dark ? Brightness.dark : Brightness.light,
    colorScheme: scheme,
    scaffoldBackgroundColor: bg,
    cardColor: card,
    dividerColor: borderCol,
    appBarTheme: AppBarTheme(
      backgroundColor: bg,
      foregroundColor: textCol,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(color: textCol, fontSize: 22, fontWeight: FontWeight.w800),
    ),
    cardTheme: CardThemeData(
      color: card,
      elevation: 0,
      margin: const EdgeInsets.symmetric(vertical: 6),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24), side: BorderSide(color: borderCol)),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: kEmber,
        foregroundColor: Colors.white,
        shape: const StadiumBorder(),
        padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 16),
        textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: const StadiumBorder(),
        foregroundColor: textCol,
        side: BorderSide(color: borderCol, width: 1.2),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: card,
      contentPadding: const EdgeInsets.symmetric(horizontal: 18, vertical: 16),
      border: border(borderCol),
      enabledBorder: border(borderCol),
      focusedBorder: border(kEmber, 2),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: card,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
    ),
    drawerTheme: DrawerThemeData(backgroundColor: bg),
    dividerTheme: DividerThemeData(color: borderCol),
  );
}

class FoodDeliveryApp extends StatelessWidget {
  const FoodDeliveryApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => MaterialApp(
        debugShowCheckedModeBanner: false,
        title: 'GOODFOOD',
        theme: buildTheme(dark: false),
        darkTheme: buildTheme(dark: true),
        themeMode: store.darkMode ? ThemeMode.dark : ThemeMode.light,
        home: store.me == null ? const AuthPage() : const HomeShell(),
      ),
    );
  }
}

// ───────────────────────── shell with role-based drawer ─────────────────────────
const navByRole = {
  'Customer': ['dash', 'menu', 'orders', 'support', 'profile'],
  'Restaurant': ['dash', 'rest', 'menu', 'recipes', 'orders', 'profile'],
  'Delivery Rider': ['dash', 'dels', 'profile'],
  'Support Staff': ['dash', 'orders', 'support', 'profile'],
  'Manager': ['dash', 'staff', 'inventory', 'rest', 'menu', 'orders', 'dels', 'pays', 'support', 'profile'],
  'Administrator': ['dash', 'users', 'db', 'pays', 'profile'],
};
const navLabel = {
  'dash': 'Dashboard',
  'rest': 'My restaurant',
  'menu': 'Menu',
  'recipes': 'Chef Recipes',
  'orders': 'Orders',
  'dels': 'Deliveries',
  'pays': 'Payments',
  'staff': 'Staff Roster',
  'inventory': 'Inventory',
  'support': 'Support',
  'users': 'Users',
  'db': 'Database',
  'profile': 'My profile',
};
const navIcon = {
  'dash': Icons.dashboard_rounded,
  'rest': Icons.storefront_rounded,
  'menu': Icons.restaurant_menu_rounded,
  'recipes': Icons.menu_book_rounded,
  'orders': Icons.receipt_long_rounded,
  'dels': Icons.delivery_dining_rounded,
  'pays': Icons.payments_rounded,
  'staff': Icons.badge_rounded,
  'inventory': Icons.inventory_2_rounded,
  'support': Icons.support_agent_rounded,
  'users': Icons.people_rounded,
  'db': Icons.storage_rounded,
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
      case 'recipes':
        return const ChefRecipesPage();
      case 'orders':
        return const OrdersPage();
      case 'dels':
        return const DeliveriesPage();
      case 'pays':
        return const PaymentsPage();
      case 'staff':
        return const StaffPage();
      case 'inventory':
        return const InventoryPage();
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
        final isDark = Theme.of(context).brightness == Brightness.dark;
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
                    color: isDark ? const Color(0xFF1C1C24) : Colors.white,
                    borderRadius: BorderRadius.circular(32),
                    border: Border.all(color: isDark ? const Color(0xFF2D2D3A) : kLine),
                  ),
                  child: sidebar,
                ),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 20, 24, 0),
                      child: Row(children: [
                        Expanded(
                          child: Text(labelFor(page),
                              style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                        ),
                        const DayNightSwitch(),
                      ]),
                    ),
                    Expanded(child: body()),
                  ]),
                ),
              ]),
            ),
          );
        }
        return Scaffold(
          appBar: AppBar(
            title: Text(labelFor(page)),
            actions: const [
              Padding(padding: EdgeInsets.only(right: 12), child: Center(child: DayNightSwitch())),
            ],
          ),
          drawer: Drawer(
            width: 300,
            shape: const RoundedRectangleBorder(borderRadius: BorderRadius.horizontal(right: Radius.circular(32))),
            child: sidebar,
          ),
          body: body(),
        );
      },
    );
  }
}

class SideNav extends StatelessWidget {
  final List<String> nav;
  final String page;
  final ValueChanged<String> onSelect;
  const SideNav({super.key, required this.nav, required this.page, required this.onSelect});

  @override
  Widget build(BuildContext context) {
    final me = store.me!;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return SafeArea(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(20, 20, 20, 8),
          child: Row(
            children: [
              Expanded(
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  alignment: Alignment.centerLeft,
                  child: GoodFoodLogo(size: 32),
                ),
              ),
              SizedBox(width: 8),
              DayNightSwitch(),
            ],
          ),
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
          decoration: BoxDecoration(
            color: isDark ? const Color(0xFF262632) : kCream,
            borderRadius: BorderRadius.circular(24),
          ),
          child: Row(children: [
            AvatarCircle(user: me, radius: 22),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(me.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(store.myRole, style: const TextStyle(fontSize: 12)),
              ]),
            ),
            IconButton(tooltip: 'Log out', icon: const Icon(Icons.logout_rounded), onPressed: store.logout),
          ]),
        ),
      ]),
    );
  }
}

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
    final isDark = Theme.of(context).brightness == Brightness.dark;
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
            color: selected
                ? (isDark ? kEmber : kMatcha)
                : (isDark ? const Color(0xFF262632) : kCream).withValues(alpha: (hot * 0.9).clamp(0.0, 1.0)),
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
                      color: selected ? Colors.white : Theme.of(context).colorScheme.onSurface)),
            ),
          ]),
        ),
      ),
    );
  }
}

// ───────────────────────── shared widgets ─────────────────────────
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
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      constraints: const BoxConstraints(minWidth: 150),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: Theme.of(context).cardColor,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: isDark ? const Color(0xFF2D2D3A) : kLine),
      ),
      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(value, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
        const SizedBox(height: 2),
        Text(label, style: TextStyle(color: isDark ? const Color(0xFFA1A1AA) : const Color(0xFF5D6581))),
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

// ───────────────────────── dashboards ─────────────────────────
class DashboardPage extends StatelessWidget {
  final void Function(String)? onNavigate;
  const DashboardPage({super.key, this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final role = store.myRole;
    if (role == 'Administrator') return AdminDashboard(onNavigate: onNavigate);
    if (role == 'Delivery Rider') return RiderDashboardView(onNavigate: onNavigate);
    if (role == 'Support Staff') return const SupportPage();

    final sales = store.orders.where((o) => o.status != 'Cancelled').fold<double>(0, (s, o) => s + o.total);
    final tiles = role == 'Restaurant'
        ? [
            StatTile('${store.orders.where((o) => o.status == 'Pending').length}', 'New orders'),
            StatTile('${store.orders.where((o) => o.status == 'Preparing').length}', 'Preparing'),
            StatTile('${store.menu.where((m) => m.available).length}', 'Dishes on sale'),
            StatTile(rm(sales), 'Sales'),
          ]
        : [
            StatTile(rm(sales), 'Total sales'),
            StatTile('${store.orders.length}', 'Total orders'),
            StatTile('${store.users.where((u) => u.roleId == 1).length}', 'Customers'),
            StatTile('${store.inventory.where((i) => i.stock <= i.reorderAt).length}', 'Low stock alerts'),
          ];

    return ListView(padding: const EdgeInsets.all(16), children: [
      Text(role == 'Restaurant' ? 'Incoming orders' : 'Business overview',
          style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
      Text('Welcome, ${store.me!.name} ($role)'),
      const SizedBox(height: 12),
      Wrap(spacing: 8, runSpacing: 8, children: tiles),
      const SizedBox(height: 16),
      const Text('Latest orders', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
      for (final o in store.orders.take(5)) OrderCard(order: o),
    ]);
  }
}

class AdminDashboard extends StatelessWidget {
  final void Function(String)? onNavigate;
  const AdminDashboard({super.key, this.onNavigate});

  @override
  Widget build(BuildContext context) {
    final sales = store.orders.where((o) => o.status != 'Cancelled').fold<double>(0, (s, o) => s + o.total);
    return ListView(padding: const EdgeInsets.all(16), children: [
      Text('Hello, ${store.me!.name.split(' ').first}',
          style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
      const SizedBox(height: 14),
      Wrap(spacing: 10, runSpacing: 10, children: [
        StatTile('${store.users.length}', 'Total users'),
        StatTile('${store.orders.length}', 'Total orders'),
        StatTile(rm(sales), 'Total sales'),
        StatTile('${store.tickets.where((t) => t.status == 'Open').length}', 'Open tickets'),
      ]),
      const SizedBox(height: 16),
      Card(
        child: Column(children: [
          SwitchListTile(
            title: const Text('Allow Cash on Delivery'),
            value: store.allowCod,
            onChanged: (v) {
              store.allowCod = v;
              store.changed();
            },
          ),
          SwitchListTile(
            title: const Text('Auto-assign riders on checkout'),
            value: store.autoAssignRider,
            onChanged: (v) {
              store.autoAssignRider = v;
              store.changed();
            },
          ),
        ]),
      ),
      const SizedBox(height: 12),
      Wrap(spacing: 10, children: [
        FilledButton(onPressed: () => onNavigate?.call('users'), child: const Text('Manage Users')),
        OutlinedButton(onPressed: () => onNavigate?.call('db'), child: const Text('Open Database Viewer')),
      ]),
    ]);
  }
}

// ───────────────────────── restaurants & chef recipes ─────────────────────────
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
            leading: const Icon(Icons.storefront_rounded, color: kEmber, size: 30),
            title: Text(r.name),
            subtitle: Text('${r.cuisine} · ${r.address}, ${r.area}\n${r.status}'),
            isThreeLine: true,
            trailing: FilledButton(onPressed: () => widget.onMenu(r.name), child: const Text('Menu')),
          ),
        ),
    ]);
  }
}

class ChefRecipesPage extends StatefulWidget {
  const ChefRecipesPage({super.key});
  @override
  State<ChefRecipesPage> createState() => _ChefRecipesPageState();
}

class _ChefRecipesPageState extends State<ChefRecipesPage> {
  String q = '';

  void openAddDialog() {
    final title = TextEditingController();
    final cat = TextEditingController(text: 'Main');
    final mins = TextEditingController(text: '25');
    final ing = TextEditingController();
    final steps = TextEditingController();
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('New Chef Recipe'),
        content: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            TextField(controller: title, decoration: const InputDecoration(labelText: 'Recipe title')),
            const SizedBox(height: 8),
            TextField(controller: cat, decoration: const InputDecoration(labelText: 'Category')),
            const SizedBox(height: 8),
            TextField(controller: mins, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Prep minutes')),
            const SizedBox(height: 8),
            TextField(controller: ing, maxLines: 2, decoration: const InputDecoration(labelText: 'Ingredients')),
            const SizedBox(height: 8),
            TextField(controller: steps, maxLines: 3, decoration: const InputDecoration(labelText: 'Cooking steps')),
          ]),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (title.text.trim().isEmpty) return;
              store.recipes.insert(
                0,
                Recipe(
                  store.recipes.fold<int>(0, (a, r) => max(a, r.id)) + 1,
                  title.text.trim(),
                  cat.text.trim(),
                  int.tryParse(mins.text.trim()) ?? 20,
                  ing.text.trim(),
                  steps.text.trim(),
                ),
              );
              store.changed();
              Navigator.pop(ctx);
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = store.recipes
        .where((r) => '${r.title} ${r.category} ${r.ingredients}'.toLowerCase().contains(q.toLowerCase()))
        .toList();
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: openAddDialog,
        icon: const Icon(Icons.add),
        label: const Text('Add Recipe'),
      ),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        TextField(
          decoration: const InputDecoration(prefixIcon: Icon(Icons.search), labelText: 'Search chef recipes'),
          onChanged: (v) => setState(() => q = v),
        ),
        const SizedBox(height: 8),
        for (final r in list)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Expanded(child: Text(r.title, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))),
                  Chip(label: Text('${r.category} · ${r.prepMinutes}m')),
                ]),
                const SizedBox(height: 6),
                Text('Ingredients: ${r.ingredients}', style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 6),
                Text(r.steps),
              ]),
            ),
          ),
      ]),
    );
  }
}

// ───────────────────────── menu + orders + deliveries + payments ─────────────────────────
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

  @override
  Widget build(BuildContext context) {
    final items = store.menu
        .where((m) => '${m.name} ${m.category} ${m.description} ${restName(m.restId)}'.toLowerCase().contains(q.toLowerCase()))
        .toList();
    final cartCount = store.cart.values.fold<int>(0, (a, b) => a + b);
    return Scaffold(
      floatingActionButton: canEdit
          ? FloatingActionButton.extended(
              onPressed: () => showDialog<void>(context: context, builder: (_) => const MenuItemDialog()),
              icon: const Icon(Icons.add),
              label: const Text('Add item'),
            )
          : null,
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
                      onPressed: m.available
                          ? () {
                              store.cart[m.id] = (store.cart[m.id] ?? 0) + 1;
                              store.changed();
                            }
                          : null,
                      child: Text('Add (${store.cart[m.id] ?? 0})'),
                    )
                  : canEdit
                      ? Switch(
                          value: m.available,
                          onChanged: (v) {
                            m.available = v;
                            store.changed();
                          },
                        )
                      : null,
            ),
          ),
      ]),
    );
  }
}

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
    final x = await ImagePicker().pickImage(source: ImageSource.gallery, maxWidth: 800, maxHeight: 800, imageQuality: 82);
    if (x == null) return;
    final bytes = await x.readAsBytes();
    setState(() => photo = bytes);
  }

  void save() {
    final p = double.tryParse(price.text.trim());
    if (name.text.trim().isEmpty || p == null || p < 0) {
      return setState(() => error = 'Enter a dish name and valid price.');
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

  @override
  Widget build(BuildContext context) {
    final editing = widget.item != null;
    return AlertDialog(
      title: Text(editing ? 'Edit menu item' : 'Add menu item'),
      content: SingleChildScrollView(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          TextButton.icon(onPressed: pickPhoto, icon: const Icon(Icons.photo), label: const Text('Choose photo')),
          TextField(controller: name, decoration: const InputDecoration(labelText: 'Dish name')),
          const SizedBox(height: 8),
          TextField(controller: cat, decoration: const InputDecoration(labelText: 'Category')),
          const SizedBox(height: 8),
          TextField(controller: desc, maxLines: 2, decoration: const InputDecoration(labelText: 'Description')),
          const SizedBox(height: 8),
          TextField(controller: price, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Price (RM)')),
          if (error.isNotEmpty) Text(error, style: const TextStyle(color: kEmber)),
        ]),
      ),
      actions: [
        if (editing)
          TextButton(
            onPressed: () {
              store.menu.remove(widget.item);
              store.changed();
              Navigator.pop(context);
            },
            child: const Text('Delete', style: TextStyle(color: kEmber)),
          ),
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(onPressed: save, child: const Text('Save')),
      ],
    );
  }
}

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
              canSet
                  ? statusDropdown(order.status, orderStatuses, (s) => store.setOrderStatus(order, s))
                  : Chip(label: Text(order.status)),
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

class DeliveriesPage extends StatelessWidget {
  const DeliveriesPage({super.key});
  @override
  Widget build(BuildContext context) {
    final canEdit = const ['Delivery Rider', 'Manager', 'Administrator'].contains(store.myRole);
    return ListView(padding: const EdgeInsets.all(16), children: [
      for (final d in store.deliveries)
        Card(
          child: ListTile(
            title: Text('Delivery #${d.id} · Order #${d.orderId}'),
            subtitle: Text('Rider: ${store.userById(d.riderUserId)?.name ?? '-'}'),
            trailing: canEdit ? statusDropdown(d.status, deliveryStatuses, (s) => store.setDeliveryStatus(d, s)) : Text(d.status),
          ),
        ),
    ]);
  }
}

class PaymentsPage extends StatelessWidget {
  const PaymentsPage({super.key});
  @override
  Widget build(BuildContext context) {
    final canManage = const ['Manager', 'Administrator'].contains(store.myRole);
    return ListView(padding: const EdgeInsets.all(16), children: [
      if (store.payments.isEmpty) const Text('No payments yet.'),
      for (final p in store.payments)
        Card(
          child: ListTile(
            title: Text('Payment #${p.id} · Order #${p.orderId} · ${rm(p.amount)}'),
            subtitle: Text('${p.method}${p.last4.isEmpty ? '' : ' •••• ${p.last4}'} · ${p.date} · ${p.status}'),
            trailing: canManage
                ? Row(mainAxisSize: MainAxisSize.min, children: [
                    if (p.status == 'Pending')
                      FilledButton(
                        onPressed: () {
                          p.status = 'Paid';
                          store.changed();
                        },
                        child: const Text('Settle'),
                      ),
                    if (p.status == 'Paid')
                      OutlinedButton(
                        onPressed: () {
                          p.status = 'Refunded';
                          store.changed();
                        },
                        child: const Text('Refund'),
                      ),
                  ])
                : Chip(label: Text(p.status)),
          ),
        ),
    ]);
  }
}

// ───────────────────────── manager: staff + inventory ─────────────────────────
class StaffPage extends StatelessWidget {
  const StaffPage({super.key});

  void openHireDialog(BuildContext context) {
    final name = TextEditingController();
    final uname = TextEditingController();
    final phone = TextEditingController();
    final pass = TextEditingController(text: '123456');
    var roleId = 3;
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setS) => AlertDialog(
          title: const Text('Hire Staff Member'),
          content: Column(mainAxisSize: MainAxisSize.min, children: [
            TextField(controller: name, decoration: const InputDecoration(labelText: 'Full name')),
            const SizedBox(height: 8),
            TextField(controller: uname, decoration: const InputDecoration(labelText: 'Username')),
            const SizedBox(height: 8),
            TextField(controller: phone, decoration: const InputDecoration(labelText: 'Phone')),
            const SizedBox(height: 8),
            DropdownButton<int>(
              isExpanded: true,
              value: roleId,
              items: const [
                DropdownMenuItem(value: 2, child: Text('Restaurant')),
                DropdownMenuItem(value: 3, child: Text('Delivery Rider')),
                DropdownMenuItem(value: 6, child: Text('Support Staff')),
              ],
              onChanged: (v) => setS(() => roleId = v ?? 3),
            ),
          ]),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Cancel')),
            FilledButton(
              onPressed: () {
                if (name.text.trim().isEmpty || uname.text.trim().isEmpty) return;
                store.users.add(AppUser(
                  id: store.users.fold<int>(0, (a, u) => max(a, u.id)) + 1,
                  name: name.text.trim(),
                  username: uname.text.trim(),
                  passwordHash: hashPassword(uname.text.trim(), pass.text),
                  roleId: roleId,
                  phone: phone.text.trim(),
                ));
                store.changed();
                Navigator.pop(ctx);
              },
              child: const Text('Hire'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final staff = store.users.where((u) => u.roleId != 1).toList();
    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => openHireDialog(context),
        icon: const Icon(Icons.person_add_rounded),
        label: const Text('Hire Staff'),
      ),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        for (final u in staff)
          Card(
            child: ListTile(
              leading: AvatarCircle(user: u),
              title: Text(u.name),
              subtitle: Text('@${u.username} · ${store.roleOf(u)} · ${u.status}'),
              trailing: u.id == store.me?.id
                  ? const Chip(label: Text('You'))
                  : Row(mainAxisSize: MainAxisSize.min, children: [
                      TextButton(
                        onPressed: () {
                          u.status = u.status == 'Active' ? 'Suspended' : 'Active';
                          store.changed();
                        },
                        child: Text(u.status == 'Active' ? 'Suspend' : 'Activate'),
                      ),
                      if (u.roleId != 4)
                        IconButton(
                          icon: const Icon(Icons.delete_outline, color: kEmber),
                          onPressed: () {
                            store.users.remove(u);
                            store.changed();
                          },
                        ),
                    ]),
            ),
          ),
      ]),
    );
  }
}

class InventoryPage extends StatelessWidget {
  const InventoryPage({super.key});
  @override
  Widget build(BuildContext context) {
    return ListView(padding: const EdgeInsets.all(16), children: [
      for (final item in store.inventory)
        Card(
          child: ListTile(
            title: Text(item.name),
            subtitle: Text('${item.stock} ${item.unit} · Reorder at ${item.reorderAt} ${item.unit}'
                '${item.stock <= item.reorderAt ? ' · LOW STOCK' : ''}'),
            trailing: Row(mainAxisSize: MainAxisSize.min, children: [
              IconButton(
                icon: const Icon(Icons.remove_circle_outline),
                onPressed: () {
                  if (item.stock > 0) item.stock--;
                  store.changed();
                },
              ),
              FilledButton(
                onPressed: () {
                  item.stock += 5;
                  store.changed();
                },
                child: const Text('+5'),
              ),
            ]),
          ),
        ),
    ]);
  }
}

// ───────────────────────── support + AI email triage ─────────────────────────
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
              label: const Text('New ticket'),
            )
          : FloatingActionButton.extended(
              onPressed: () {
                final id = store.tickets.fold<int>(0, (a, t) => max(a, t.id)) + 1;
                store.tickets.insert(
                  0,
                  Ticket(
                    id,
                    6,
                    '[AI Triage] Double charge inquiry',
                    'Customer reported duplicate e-wallet deduction. Priority: High.',
                    today(),
                    status: 'In progress',
                    replies: ['Auto-drafted reply: We verified your receipt and queued a refund review.'],
                  ),
                );
                store.changed();
                snack(context, 'AI Triage converted incoming email into Ticket #$id.');
              },
              icon: const Icon(Icons.auto_awesome_rounded),
              label: const Text('Triage Incoming Email'),
            ),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (list.isEmpty) const Text('No tickets yet.'),
        for (final t in list)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Expanded(child: Text('#${t.id} ${t.subject}', style: const TextStyle(fontWeight: FontWeight.w800))),
                  store.isCustomer
                      ? Chip(label: Text(t.status))
                      : statusDropdown(t.status, ticketStatuses, (s) {
                          t.status = s;
                          store.changed();
                        }),
                ]),
                const SizedBox(height: 4),
                Text('${t.message}\n${t.date}'),
                for (final r in t.replies)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text('Reply: $r', style: const TextStyle(fontSize: 12, color: kEmber)),
                  ),
                if (!store.isCustomer)
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(
                      onPressed: () {
                        t.replies.add('${store.me!.name}: Follow-up sent to customer.');
                        if (t.status == 'Open') t.status = 'In progress';
                        store.changed();
                      },
                      child: const Text('Send Quick Reply'),
                    ),
                  ),
              ]),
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
        const SizedBox(height: 8),
        TextField(controller: message, maxLines: 3, decoration: const InputDecoration(labelText: 'Message')),
      ]),
      actions: [
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
        FilledButton(
          onPressed: () {
            if (subject.text.trim().isEmpty || message.text.trim().isEmpty) return;
            store.tickets.insert(
              0,
              Ticket(store.tickets.fold<int>(0, (a, t) => max(a, t.id)) + 1, store.me!.id,
                  subject.text.trim(), message.text.trim(), today()),
            );
            store.changed();
            Navigator.pop(context);
          },
          child: const Text('Send ticket'),
        ),
      ],
    );
  }
}

// ───────────────────────── users + live database viewer ─────────────────────────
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
          subtitle: Text('@${u.username} · ${u.phone} · ${u.status}'),
          onTap: () => onProfile(u),
          trailing: admin && u.id != store.me?.id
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

class DatabasePage extends StatefulWidget {
  const DatabasePage({super.key});
  @override
  State<DatabasePage> createState() => _DatabasePageState();
}

class _DatabasePageState extends State<DatabasePage> {
  String table = 'Orders';

  @override
  Widget build(BuildContext context) {
    final tables = ['Users', 'Restaurants', 'Menu', 'Orders', 'Payments', 'Deliveries', 'Tickets'];
    final rows = switch (table) {
      'Users' => [for (final u in store.users) '#${u.id} ${u.name} (@${u.username}) · ${store.roleOf(u)} · ${u.status}'],
      'Restaurants' => [for (final r in store.restaurants) '#${r.id} ${r.name} · ${r.cuisine} · ${r.status}'],
      'Menu' => [for (final m in store.menu) '#${m.id} ${m.name} · ${rm(m.price)} · ${m.available ? 'Available' : 'Sold out'}'],
      'Payments' => [for (final p in store.payments) '#${p.id} Order #${p.orderId} · ${p.method} · ${rm(p.amount)} · ${p.status}'],
      'Deliveries' => [for (final d in store.deliveries) '#${d.id} Order #${d.orderId} · Rider #${d.riderUserId} · ${d.status}'],
      'Tickets' => [for (final t in store.tickets) '#${t.id} ${t.subject} · ${t.status}'],
      _ => [for (final o in store.orders) '#${o.id} Customer #${o.customerId} · ${rm(o.total)} · ${o.status}'],
    };

    return ListView(padding: const EdgeInsets.all(16), children: [
      Wrap(spacing: 8, runSpacing: 8, children: [
        for (final t in tables)
          ChoiceChip(label: Text(t), selected: table == t, onSelected: (_) => setState(() => table = t)),
        OutlinedButton.icon(
          onPressed: () {
            store.seedDemoData();
            snack(context, 'Demo data reset.');
          },
          icon: const Icon(Icons.restart_alt_rounded),
          label: const Text('Reset Demo Data'),
        ),
      ]),
      const SizedBox(height: 12),
      for (final row in rows) Card(child: ListTile(title: Text(row))),
    ]);
  }
}

// ───────────────────────── profile ─────────────────────────
class ProfilePage extends StatelessWidget {
  final AppUser user;
  const ProfilePage({super.key, required this.user});
  @override
  Widget build(BuildContext context) {
    final isSelf = user.id == store.me?.id;
    return ListView(padding: const EdgeInsets.all(16), children: [
      Card(
        child: ListTile(
          leading: AvatarCircle(user: user, radius: 28),
          title: Text(user.name, style: const TextStyle(fontWeight: FontWeight.w800)),
          subtitle: Text('@${user.username} · ${store.roleOf(user)}\n${user.email} · ${user.phone}'),
          isThreeLine: true,
        ),
      ),
      if (isSelf) ...[
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: store.logout,
          icon: const Icon(Icons.logout_rounded),
          label: const Text('Log out'),
        ),
      ],
    ]);
  }
}
