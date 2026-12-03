// lib/customer_ui.dart — customer experience after login (light & dark mode aware)
import 'package:flutter/material.dart';

import 'auth_page.dart' show posterPath;
import 'checkout_page.dart';
import 'main.dart';
import 'theme_switch.dart';

const _muted = Color(0xFF5D6581);
const _shadow = [BoxShadow(color: Color(0x14071C46), blurRadius: 14, offset: Offset(0, 5))];

final _favourites = <int, Set<int>>{};
final dishRatings = <int, ({double average, int count})>{};

Map<int, int> _unitsSold() {
  final sold = <int, int>{};
  for (final o in store.orders.where((o) => o.status != 'Cancelled')) {
    for (final l in o.lines) {
      sold[l.itemId] = (sold[l.itemId] ?? 0) + l.qty;
    }
  }
  return sold;
}

int _cartCount() => store.cart.values.fold<int>(0, (a, b) => a + b);

String _promoTitle(Promo p) => p.pct > 0 ? 'Up to ${p.pct.toStringAsFixed(0)}% OFF' : 'Free delivery';

class CustomerShell extends StatefulWidget {
  const CustomerShell({super.key});
  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  final scaffoldKey = GlobalKey<ScaffoldState>();
  String page = 'dash';

  void go(String id) => setState(() => page = id);

  Future<void> openCart() async {
    if (store.cart.isEmpty) {
      snack(context, 'Your cart is empty. Tap + on a dish to add it.');
      return;
    }
    final placed = await Navigator.push<bool>(context, MaterialPageRoute(builder: (_) => const CheckoutPage()));
    if (placed == true && mounted) {
      snack(context, 'Order placed. Thank you!');
      go('orders');
    }
  }

  Widget body() {
    switch (page) {
      case 'menu':
        return MenuPage(onOrdered: () => go('orders'));
      case 'orders':
        return const OrdersPage();
      case 'offers':
        return _OffersView(onOrder: () => go('menu'));
      case 'support':
        return const SupportPage();
      case 'profile':
        return ProfilePage(user: store.me!);
      default:
        return _CustomerHomeView(
          onOpenDrawer: () => scaffoldKey.currentState?.openDrawer(),
          onCart: openCart,
          onViewAll: () => go('menu'),
          onOrders: () => go('orders'),
          onSupport: () => go('support'),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) {
        if (store.me == null) return const SizedBox.shrink();
        return Scaffold(
          key: scaffoldKey,
          appBar: page == 'dash'
              ? null
              : AppBar(
                  title: Text(page == 'offers' ? 'Offers' : labelFor(page)),
                  actions: const [
                    Padding(
                      padding: EdgeInsets.only(right: 12),
                      child: Center(child: DayNightSwitch()),
                    ),
                  ],
                ),
          drawer: Drawer(
            width: 300,
            child: SideNav(
              nav: navByRole['Customer']!,
              page: page,
              onSelect: (id) {
                scaffoldKey.currentState?.closeDrawer();
                go(id);
              },
            ),
          ),
          body: SafeArea(
            bottom: false,
            child: Center(
              child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 900), child: body()),
            ),
          ),
          bottomNavigationBar: _BottomNav(page: page, onSelect: go),
        );
      },
    );
  }
}

class _BottomNav extends StatelessWidget {
  final String page;
  final ValueChanged<String> onSelect;
  const _BottomNav({required this.page, required this.onSelect});

  Widget _item(BuildContext context, String id, String label, IconData icon) {
    final selected = page == id;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final color = selected ? kEmber : (isDark ? const Color(0xFFA1A1AA) : _muted);
    return Expanded(
      child: Semantics(
        button: true,
        selected: selected,
        child: InkWell(
          borderRadius: BorderRadius.circular(24),
          onTap: () => onSelect(id),
          child: Column(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
            Icon(icon, color: color),
            Text(label, style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w700)),
          ]),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
        child: Center(
          heightFactor: 1,
          child: Container(
            height: 70,
            constraints: const BoxConstraints(maxWidth: 560),
            decoration: BoxDecoration(
              color: isDark ? const Color(0xFF1C1C24) : Colors.white,
              borderRadius: BorderRadius.circular(36),
              border: Border.all(color: isDark ? const Color(0xFF2D2D3A) : kLine),
              boxShadow: _shadow,
            ),
            child: Material(
              type: MaterialType.transparency,
              child: Row(children: [
                _item(context, 'dash', 'Home', Icons.home_rounded),
                _item(context, 'menu', 'Menu', Icons.grid_view_rounded),
                Expanded(
                  child: Center(
                    child: Material(
                      color: kEmber,
                      shape: const CircleBorder(),
                      elevation: page == 'orders' ? 6 : 2,
                      child: InkWell(
                        customBorder: const CircleBorder(),
                        onTap: () => onSelect('orders'),
                        child: const SizedBox(
                          width: 62,
                          height: 62,
                          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            Icon(Icons.receipt_long_rounded, color: Colors.white),
                            Text('Orders', style: TextStyle(fontSize: 11, color: Colors.white, fontWeight: FontWeight.w700)),
                          ]),
                        ),
                      ),
                    ),
                  ),
                ),
                _item(context, 'offers', 'Offers', Icons.local_offer_outlined),
                _item(context, 'profile', 'Profile', Icons.person_outline_rounded),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}

class _CustomerHomeView extends StatefulWidget {
  final VoidCallback onOpenDrawer, onCart, onViewAll, onOrders, onSupport;
  const _CustomerHomeView({
    required this.onOpenDrawer,
    required this.onCart,
    required this.onViewAll,
    required this.onOrders,
    required this.onSupport,
  });
  @override
  State<_CustomerHomeView> createState() => _CustomerHomeViewState();
}

class _CustomerHomeViewState extends State<_CustomerHomeView> {
  final search = TextEditingController();
  final banners = PageController();
  final dishesKey = GlobalKey();
  int slide = 0;
  String category = 'All Items';
  String sort = 'popular';
  bool availableOnly = true;
  int? restId;

  @override
  void dispose() {
    search.dispose();
    banners.dispose();
    super.dispose();
  }

  void showDishes() {
    final target = dishesKey.currentContext;
    if (target != null) {
      Scrollable.ensureVisible(target, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
    }
  }

  void applyPromo(Promo p) {
    store.promoPrefill = p.code;
    snack(context, 'Code ${p.code} will be applied at checkout.');
    showDishes();
  }

  List<MenuItem> filtered(Map<int, int> sold) {
    final q = search.text.trim().toLowerCase();
    final list = store.menu.where((m) {
      final rest = store.restaurants.where((r) => r.id == m.restId).map((r) => r.name).join();
      return (category == 'All Items' || m.category == category) &&
          (!availableOnly || m.available) &&
          (restId == null || m.restId == restId) &&
          '${m.name} ${m.category} ${m.description} $rest'.toLowerCase().contains(q);
    }).toList();
    list.sort((a, b) {
      if (sort == 'low') return a.price.compareTo(b.price);
      if (sort == 'high') return b.price.compareTo(a.price);
      final bySales = (sold[b.id] ?? 0).compareTo(sold[a.id] ?? 0);
      return bySales != 0 ? bySales : a.id.compareTo(b.id);
    });
    return list;
  }

  void openFilters() {
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => StatefulBuilder(
        builder: (sheetContext, setSheet) {
          void update(VoidCallback change) {
            setState(change);
            setSheet(() {});
          }

          Widget choice(String label, bool selected, VoidCallback onTap) => ChoiceChip(
                label: Text(label),
                selected: selected,
                selectedColor: kYolk,
                onSelected: (_) => update(onTap),
              );

          return SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                const Text('Sort by', style: TextStyle(fontWeight: FontWeight.w800)),
                Wrap(spacing: 8, children: [
                  choice('Popular', sort == 'popular', () => sort = 'popular'),
                  choice('Price: low to high', sort == 'low', () => sort = 'low'),
                  choice('Price: high to low', sort == 'high', () => sort = 'high'),
                ]),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Available now only'),
                  value: availableOnly,
                  onChanged: (v) => update(() => availableOnly = v),
                ),
                const Text('Restaurant', style: TextStyle(fontWeight: FontWeight.w800)),
                Wrap(spacing: 8, children: [
                  choice('All', restId == null, () => restId = null),
                  for (final r in store.restaurants) choice(r.name, restId == r.id, () => restId = r.id),
                ]),
                const SizedBox(height: 12),
                Row(children: [
                  TextButton(
                    onPressed: () => update(() {
                      sort = 'popular';
                      availableOnly = true;
                      restId = null;
                    }),
                    child: const Text('Reset'),
                  ),
                  const Spacer(),
                  FilledButton(onPressed: () => Navigator.pop(sheetContext), child: const Text('Done')),
                ]),
              ]),
            ),
          );
        },
      ),
    );
  }

  List<({String title, String detail, VoidCallback open})> notices() => [
        for (final o in store.visibleOrders)
          if (o.status != 'Delivered' && o.status != 'Cancelled')
            (title: 'Order #${o.id}: ${o.status}', detail: rm(o.total), open: widget.onOrders),
        for (final t in store.tickets)
          if (t.userId == store.me?.id && t.status != 'Open')
            (title: 'Ticket #${t.id}: ${t.status}', detail: t.subject, open: widget.onSupport),
      ];

  void openNotices() {
    final list = notices();
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (sheetContext) => SafeArea(
        child: ListView(shrinkWrap: true, children: [
          if (list.isEmpty) const ListTile(title: Text('You are all caught up.')),
          for (final n in list)
            ListTile(
              leading: const Icon(Icons.notifications_active_outlined, color: kEmber),
              title: Text(n.title),
              subtitle: Text(n.detail),
              onTap: () {
                Navigator.pop(sheetContext);
                n.open();
              },
            ),
        ]),
      ),
    );
  }

  Widget squareButton(BuildContext context, IconData icon, String tooltip, VoidCallback onTap, [int count = 0]) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1C1C24) : Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: _shadow,
      ),
      child: IconButton(
        tooltip: tooltip,
        color: isDark ? Colors.white : kInk,
        onPressed: onTap,
        icon: Badge(isLabelVisible: count > 0, backgroundColor: kEmber, label: Text('$count'), child: Icon(icon)),
      ),
    );
  }

  Widget header(BuildContext context) {
    final onSurface = Theme.of(context).colorScheme.onSurface;
    return Row(children: [
      squareButton(context, Icons.menu_rounded, 'Menu', widget.onOpenDrawer),
      const SizedBox(width: 12),
      Expanded(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Hi, ${store.me?.name ?? 'Food Lover'}!',
              maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: onSurface)),
          Text('Crispy. Juicy.\nAlways Delicious.',
              style: TextStyle(color: onSurface, fontSize: 20, height: 1.15, fontWeight: FontWeight.w900)),
        ]),
      ),
      const SizedBox(width: 6),
      const DayNightSwitch(),
      const SizedBox(width: 6),
      squareButton(context, Icons.notifications_none_rounded, 'Notifications', openNotices, notices().length),
      const SizedBox(width: 6),
      squareButton(context, Icons.shopping_bag_outlined, 'Cart', widget.onCart, _cartCount()),
    ]);
  }

  Widget searchRow(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final line = isDark ? const Color(0xFF2D2D3A) : kLine;
    OutlineInputBorder pill(Color c) =>
        OutlineInputBorder(borderRadius: BorderRadius.circular(32), borderSide: BorderSide(color: c));
    return Row(children: [
      Expanded(
        child: TextField(
          controller: search,
          onChanged: (_) => setState(() {}),
          textInputAction: TextInputAction.search,
          onSubmitted: (_) => showDishes(),
          decoration: InputDecoration(
            hintText: 'Search for your favorite dishes...',
            prefixIcon: const Icon(Icons.search_rounded),
            suffixIcon: search.text.isEmpty
                ? null
                : IconButton(
                    tooltip: 'Clear search',
                    icon: const Icon(Icons.close_rounded),
                    onPressed: () => setState(search.clear),
                  ),
            border: pill(line),
            enabledBorder: pill(line),
            focusedBorder: pill(kEmber),
          ),
        ),
      ),
      const SizedBox(width: 10),
      squareButton(context, Icons.tune_rounded, 'Sort and filter', openFilters),
    ]);
  }

  Widget heroCarousel() {
    const slides = [
      ('HOT & FRESH', 'Crave the\nGOODFOOD taste!', 'Freshly cooked, every time.'),
      ('LOCAL FAVOURITES', 'Your next meal\nstarts here', 'Browse dishes and add them in one tap.'),
      ('YOUR WAY', 'Delivery, dine in\nor self collect', 'Pick what suits you today.'),
    ];
    return SizedBox(
      height: 230,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(28),
        child: Stack(children: [
          PageView.builder(
            controller: banners,
            itemCount: slides.length,
            onPageChanged: (i) => setState(() => slide = i),
            itemBuilder: (_, i) {
              final (tag, headline, copy) = slides[i];
              return Stack(fit: StackFit.expand, children: [
                const ColoredBox(color: kMatcha),
                Align(
                  alignment: Alignment.centerRight,
                  child: FractionallySizedBox(
                    widthFactor: 0.5,
                    heightFactor: 1,
                    child: Image.asset(posterPath(i), fit: BoxFit.cover, errorBuilder: (_, __, ___) {
                      return const Center(child: Icon(Icons.restaurant_rounded, color: kCream, size: 64));
                    }),
                  ),
                ),
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(colors: [kMatcha, kMatcha, Color(0x00071C46)], stops: [0, 0.5, 0.85]),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 14, 20, 20),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      _Pill(tag),
                      const SizedBox(height: 8),
                      Text(headline,
                          style: const TextStyle(color: Colors.white, fontSize: 25, height: 1.1, fontWeight: FontWeight.w900)),
                      const SizedBox(height: 6),
                      Text(copy, style: const TextStyle(color: kCream, fontSize: 13)),
                      const SizedBox(height: 10),
                      FilledButton.icon(
                        onPressed: showDishes,
                        iconAlignment: IconAlignment.end,
                        icon: const Icon(Icons.arrow_forward_rounded),
                        label: const Text('Order Now'),
                      ),
                    ]),
                  ),
                ),
              ]);
            },
          ),
          Positioned(
            bottom: 6,
            left: 0,
            right: 0,
            child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
              for (var i = 0; i < slides.length; i++)
                GestureDetector(
                  behavior: HitTestBehavior.opaque,
                  onTap: () => banners.animateToPage(i,
                      duration: const Duration(milliseconds: 300), curve: Curves.easeOut),
                  child: Padding(
                    padding: const EdgeInsets.all(3),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      width: slide == i ? 18 : 7,
                      height: 7,
                      decoration: BoxDecoration(
                        color: slide == i ? kEmber : Colors.white,
                        borderRadius: BorderRadius.circular(8),
                      ),
                    ),
                  ),
                ),
            ]),
          ),
        ]),
      ),
    );
  }

  Widget categoryRow(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final names = [
      'All Items',
      ...{for (final m in store.menu) m.category}.where((c) => c.isNotEmpty && c != 'All Items'),
    ];
    return SizedBox(
      height: 106,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: names.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (_, i) {
          final name = names[i];
          final selected = category == name;
          final sample = store.menu.where((m) => m.category == name);
          return Semantics(
            button: true,
            selected: selected,
            child: InkWell(
              borderRadius: BorderRadius.circular(20),
              onTap: () => setState(() => category = name),
              child: SizedBox(
                width: 74,
                child: Column(children: [
                  Container(
                    width: 70,
                    height: 70,
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: selected ? kYolk : (isDark ? const Color(0xFF1C1C24) : Colors.white),
                      border: Border.all(
                        color: selected ? kEmber : (isDark ? const Color(0xFF2D2D3A) : kLine),
                        width: selected ? 2 : 1,
                      ),
                    ),
                    child: ClipOval(
                      child: sample.isEmpty
                          ? Icon(Icons.restaurant_menu_rounded, color: isDark ? Colors.white : kInk, size: 30)
                          : _DishImage(sample.first),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                ]),
              ),
            ),
          );
        },
      ),
    );
  }

  Widget dishGrid(List<MenuItem> items, Map<int, int> sold) {
    if (items.isEmpty) {
      return _EmptyState(
        message: 'No dishes match your search or filters.',
        action: 'Clear filters',
        onAction: () => setState(() {
          search.clear();
          category = 'All Items';
          sort = 'popular';
          availableOnly = true;
          restId = null;
        }),
      );
    }
    final top = sold.values.fold<int>(0, (a, b) => b > a ? b : a);
    return LayoutBuilder(builder: (context, c) {
      final columns = (c.maxWidth / 175).floor().clamp(2, 4);
      return GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: items.length,
        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: columns,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          mainAxisExtent: 270,
        ),
        itemBuilder: (_, i) {
          final m = items[i];
          final n = sold[m.id] ?? 0;
          final pill = !m.available
              ? 'SOLD OUT'
              : n == 0
                  ? 'FRESH'
                  : n == top
                      ? 'BESTSELLER'
                      : 'POPULAR';
          return _DishCard(item: m, pill: pill);
        },
      );
    });
  }

  Widget promoBanner(BuildContext context, Promo p) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1C1C24) : kCream,
        borderRadius: BorderRadius.circular(28),
        border: Border.all(color: isDark ? const Color(0xFF2D2D3A) : kLine),
      ),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('Hot Deals', style: TextStyle(color: kEmber, fontWeight: FontWeight.w800)),
            Text(_promoTitle(p), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
            Text('Use code ${p.code} by ${p.end}'),
            const SizedBox(height: 10),
            FilledButton.icon(
              onPressed: () => applyPromo(p),
              iconAlignment: IconAlignment.end,
              icon: const Icon(Icons.arrow_forward_rounded),
              label: const Text('Order Now'),
            ),
          ]),
        ),
        const SizedBox(width: 12),
        CircleAvatar(
          radius: 40,
          backgroundColor: kEmber,
          child: Text(p.pct > 0 ? '${p.pct.toStringAsFixed(0)}%\nOFF' : 'FREE\nDEL.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Colors.white, fontSize: 18, height: 1.1, fontWeight: FontWeight.w900)),
        ),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) {
    final sold = _unitsSold();
    final promos = store.promos.where((p) => p.valid).toList()..sort((a, b) => b.pct.compareTo(a.pct));
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        header(context),
        const SizedBox(height: 16),
        searchRow(context),
        const SizedBox(height: 12),
        const OrderModePicker(),
        if (store.restaurants.isNotEmpty) ...[
          const SizedBox(height: 8),
          Text('${store.restaurants.first.name} · ${store.restaurants.first.address}',
              style: const TextStyle(color: _muted, fontSize: 12)),
        ],
        const SizedBox(height: 14),
        heroCarousel(),
        const SizedBox(height: 16),
        categoryRow(context),
        Row(key: dishesKey, children: [
          const Expanded(
            child: Text('Popular Dishes', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900)),
          ),
          TextButton.icon(
            onPressed: widget.onViewAll,
            iconAlignment: IconAlignment.end,
            icon: const Icon(Icons.arrow_forward_rounded, size: 18),
            label: const Text('View All'),
          ),
        ]),
        const SizedBox(height: 4),
        dishGrid(filtered(sold), sold),
        if (promos.isNotEmpty) ...[const SizedBox(height: 16), promoBanner(context, promos.first)],
      ]),
    );
  }
}

class _Pill extends StatelessWidget {
  final String text;
  const _Pill(this.text);
  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
      decoration: BoxDecoration(color: kEmber, borderRadius: BorderRadius.circular(20)),
      child: Text(text, style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
    );
  }
}

class _DishImage extends StatelessWidget {
  final MenuItem item;
  const _DishImage(this.item);

  @override
  Widget build(BuildContext context) {
    final photo = item.photo;
    if (photo != null) {
      return Image.memory(photo, width: double.infinity, height: double.infinity, fit: BoxFit.cover);
    }
    return Image.asset(
      posterPath(item.id - 1),
      width: double.infinity,
      height: double.infinity,
      fit: BoxFit.cover,
      errorBuilder: (_, __, ___) => ColoredBox(
        color: kCream,
        child: Center(child: Text(emojiFor(item.name), style: const TextStyle(fontSize: 34))),
      ),
    );
  }
}

class _DishCard extends StatelessWidget {
  final MenuItem item;
  final String pill;
  const _DishCard({required this.item, required this.pill});

  void toggleFavourite() {
    final mine = _favourites.putIfAbsent(store.me!.id, () => <int>{});
    if (!mine.remove(item.id)) mine.add(item.id);
    store.changed();
  }

  void add(BuildContext context) {
    store.cart[item.id] = (store.cart[item.id] ?? 0) + 1;
    store.changed();
    ScaffoldMessenger.of(context).hideCurrentSnackBar();
    snack(context, '${item.name} added to cart.');
  }

  void openDetail(BuildContext context) {
    var qty = 1;
    showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheet) => SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: SizedBox(height: 180, child: _DishImage(item)),
              ),
              const SizedBox(height: 12),
              Text(item.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900)),
              const SizedBox(height: 4),
              Text(item.description),
              const SizedBox(height: 14),
              Row(children: [
                Text(rm(item.price * qty), style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: kEmber)),
                const Spacer(),
                IconButton(
                  onPressed: qty > 1 ? () => setSheet(() => qty--) : null,
                  icon: const Icon(Icons.remove_circle_outline_rounded),
                ),
                Text('$qty', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                IconButton(
                  onPressed: () => setSheet(() => qty++),
                  icon: const Icon(Icons.add_circle_outline_rounded),
                ),
              ]),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: item.available
                    ? () {
                        store.cart[item.id] = (store.cart[item.id] ?? 0) + qty;
                        store.changed();
                        Navigator.pop(ctx);
                        snack(context, '${item.name} × $qty added to cart.');
                      }
                    : null,
                child: Text(item.available ? 'Add to cart' : 'Sold out'),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final favourite = _favourites[store.me?.id]?.contains(item.id) ?? false;
    final rating = dishRatings[item.id];
    final inCart = store.cart[item.id] ?? 0;
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: isDark ? const Color(0xFF1C1C24) : Colors.white,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: isDark ? const Color(0xFF2D2D3A) : kLine),
        boxShadow: _shadow,
      ),
      child: InkWell(
        onTap: () => openDetail(context),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(
            child: Stack(fit: StackFit.expand, children: [
              _DishImage(item),
              Positioned(top: 8, left: 8, child: _Pill(pill)),
              Positioned(
                top: 0,
                right: 0,
                child: IconButton(
                  tooltip: favourite ? 'Remove from favourites' : 'Add to favourites',
                  onPressed: toggleFavourite,
                  icon: CircleAvatar(
                    radius: 15,
                    backgroundColor: isDark ? const Color(0xFF1C1C24) : Colors.white,
                    child: Icon(favourite ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                        size: 18, color: favourite ? kEmber : (isDark ? Colors.white : kInk)),
                  ),
                ),
              ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(item.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800)),
              Text(item.description,
                  maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: _muted, fontSize: 12)),
              const SizedBox(height: 4),
              Row(children: [
                Icon(rating == null ? Icons.star_border_rounded : Icons.star_rounded, size: 16, color: kEmber),
                const SizedBox(width: 3),
                Expanded(
                  child: Text(
                    rating == null ? 'Freshly prepared' : '${rating.average.toStringAsFixed(1)} (${rating.count})',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: _muted, fontSize: 12),
                  ),
                ),
              ]),
              Row(children: [
                Expanded(
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(rm(item.price), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                  ),
                ),
                IconButton.filled(
                  tooltip: 'Add to cart',
                  style: IconButton.styleFrom(backgroundColor: kEmber, foregroundColor: Colors.white),
                  onPressed: item.available ? () => add(context) : null,
                  icon: Badge(
                    isLabelVisible: inCart > 0,
                    backgroundColor: kMatcha,
                    label: Text('$inCart'),
                    child: const Icon(Icons.add_rounded),
                  ),
                ),
              ]),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final String message, action;
  final VoidCallback onAction;
  const _EmptyState({required this.message, required this.action, required this.onAction});
  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(mainAxisSize: MainAxisSize.min, children: [
        const Icon(Icons.search_off_rounded, size: 44, color: kEmber),
        const SizedBox(height: 8),
        Text(message, textAlign: TextAlign.center),
        const SizedBox(height: 12),
        OutlinedButton(onPressed: onAction, child: Text(action)),
      ]),
    );
  }
}

class _OffersView extends StatelessWidget {
  final VoidCallback onOrder;
  const _OffersView({required this.onOrder});
  @override
  Widget build(BuildContext context) {
    final promos = store.promos.where((p) => p.valid).toList();
    if (promos.isEmpty) {
      return Center(
        child: _EmptyState(message: 'No offers right now.', action: 'Browse the menu', onAction: onOrder),
      );
    }
    return ListView(padding: const EdgeInsets.all(16), children: [
      for (final p in promos)
        Card(
          child: ListTile(
            leading: const Icon(Icons.local_offer_rounded, color: kEmber),
            title: Text(_promoTitle(p), style: const TextStyle(fontWeight: FontWeight.w800)),
            subtitle: Text('Code ${p.code} · valid until ${p.end}'),
            trailing: FilledButton(
              onPressed: () {
                store.promoPrefill = p.code;
                snack(context, 'Code ${p.code} will be applied at checkout.');
                onOrder();
              },
              child: const Text('Use'),
            ),
          ),
        ),
    ]);
  }
}
