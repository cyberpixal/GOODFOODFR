// lib/rider_dashboard.dart — Delivery Rider workflow: stats, online toggle, task cards, Google Maps directions
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import 'main.dart';

/// Opens Google Maps driving directions to [destination].
Future<bool> openGoogleMapsDirections(String destination) async {
  final q = destination.trim();
  if (q.isEmpty) return false;
  final uri = Uri.https('www.google.com', '/maps/dir/', {
    'api': '1',
    'destination': q,
    'travelmode': 'driving',
  });
  try {
    if (await launchUrl(uri, mode: LaunchMode.externalApplication)) return true;
    return await launchUrl(uri);
  } catch (_) {
    return false;
  }
}

class RiderDashboardView extends StatelessWidget {
  final void Function(String)? onNavigate;
  const RiderDashboardView({super.key, this.onNavigate});

  Restaurant? _restaurant(int id) {
    for (final r in store.restaurants) {
      if (r.id == id) return r;
    }
    return null;
  }

  Payment? _payment(int orderId) {
    for (final p in store.payments) {
      if (p.orderId == orderId) return p;
    }
    return null;
  }

  bool _cashDue(Payment? p) => p != null && p.method == 'Cash on delivery' && p.status != 'Paid';

  Future<void> _map(BuildContext context, String address) async {
    final ok = await openGoogleMapsDirections(address);
    if (!ok && context.mounted) snack(context, 'Could not open Google Maps. Address: $address');
  }

  Future<void> _advance(BuildContext context, Delivery d) async {
    final pay = _payment(d.orderId);
    if (d.status == 'Assigned') {
      store.setDeliveryStatus(d, 'Picked up');
      snack(context, 'Order #${d.orderId} picked up. Head to the customer.');
      return;
    }
    final cash = _cashDue(pay);
    if (cash) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (ctx) => AlertDialog(
          title: const Text('Collect cash'),
          content: Text('Collect ${rm(pay!.amount)} in cash from the customer before marking this delivered.'),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Not yet')),
            FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Cash collected')),
          ],
        ),
      );
      if (ok != true) return;
    }
    store.setDeliveryStatus(d, 'Delivered');
    if (context.mounted) {
      snack(context, cash ? 'Delivered. ${rm(pay!.amount)} cash settled.' : 'Delivery completed.');
    }
  }

  Widget _line(BuildContext context, IconData icon, String text, {Color? color, FontWeight? weight}) {
    final fallback = Theme.of(context).colorScheme.onSurface;
    return Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 16, color: color ?? kEmber),
        const SizedBox(width: 8),
        Expanded(child: Text(text, style: TextStyle(fontSize: 13, color: color ?? fallback, fontWeight: weight))),
      ]),
    );
  }

  Widget _taskCard(BuildContext context, Delivery d) {
    Order? o;
    for (final x in store.orders) {
      if (x.id == d.orderId) o = x;
    }
    final r = o == null ? null : _restaurant(o.restId);
    final cust = o == null ? null : store.userById(o.customerId);
    final pay = _payment(d.orderId);
    final items = o == null ? 0 : o.lines.fold<int>(0, (s, l) => s + l.qty);
    final pickupAddr = r == null ? '' : '${r.address}, ${r.area}';
    final dropAddr = o?.address ?? '';
    final cash = _cashDue(pay);
    final done = d.status == 'Delivered';
    final heading = d.status == 'Assigned'
        ? 'GO TO RESTAURANT'
        : (d.status == 'Picked up' ? 'ON THE WAY TO CUSTOMER' : 'DELIVERED');

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Text('Order #${d.orderId}',
                  style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: Theme.of(context).colorScheme.onSurface)),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(color: done ? kCream : kEmber, borderRadius: BorderRadius.circular(20)),
              child: Text(heading,
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: done ? kMatcha : Colors.white)),
            ),
          ]),
          const SizedBox(height: 6),
          _line(context, Icons.storefront_rounded, 'Pickup · ${r?.name ?? 'Restaurant'}\n$pickupAddr',
              weight: FontWeight.w600),
          _line(context, Icons.home_rounded, 'Drop-off · ${cust?.name ?? 'Customer'}\n$dropAddr',
              weight: FontWeight.w600),
          _line(context, Icons.two_wheeler_rounded,
              '${o?.mode ?? 'Delivery'} · $items item${items == 1 ? '' : 's'} · ${rm(o?.total ?? 0)}'),
          _line(
            context,
            cash ? Icons.payments_rounded : Icons.verified_rounded,
            pay == null
                ? 'Payment not recorded'
                : cash
                    ? 'CASH ON DELIVERY · collect ${rm(pay.amount)}'
                    : '${pay.method} · ${pay.status}${pay.last4.isEmpty ? '' : ' •••• ${pay.last4}'}',
            color: cash ? kEmber : null,
            weight: cash ? FontWeight.w800 : null,
          ),
          if (done)
            _line(context, Icons.check_circle_rounded, 'Delivered${d.done.isEmpty ? '' : ' · ${d.done}'}')
          else ...[
            const SizedBox(height: 12),
            Row(children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: pickupAddr.isEmpty ? null : () => _map(context, pickupAddr),
                  icon: const Icon(Icons.store_mall_directory_rounded, size: 18),
                  label: const Text('Pickup Map'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: dropAddr.isEmpty ? null : () => _map(context, dropAddr),
                  icon: const Icon(Icons.location_on_rounded, size: 18),
                  label: const Text('Drop-off Map'),
                ),
              ),
            ]),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: (d.status == 'Assigned' && !store.riderOnline) ? null : () => _advance(context, d),
                icon: Icon(d.status == 'Assigned' ? Icons.shopping_bag_rounded : Icons.check_circle_rounded),
                label: Text(d.status == 'Assigned' ? 'Start Pickup / Picked up' : 'Mark Delivered'),
              ),
            ),
          ],
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final me = store.me!;
    final mine = store.deliveries.where((d) => d.riderUserId == me.id).toList();
    final testing = mine.isEmpty && store.deliveries.any((d) => d.status != 'Delivered');
    final list = testing ? store.deliveries.toList() : mine;
    final active = list.where((d) => d.status != 'Delivered').toList();
    int count(String s) => list.where((d) => d.status == s).length;
    final recent = list.reversed.take(5).toList();
    final online = store.riderOnline;

    return ListView(padding: const EdgeInsets.all(16), children: [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: kMatcha, borderRadius: BorderRadius.circular(24)),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(online ? 'ONLINE · AVAILABLE' : 'OFFLINE · PAUSED',
                  style: TextStyle(
                      color: online ? kYolk : kCream.withValues(alpha: 0.7),
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.1)),
              const SizedBox(height: 4),
              Text('Hi, ${me.name.split(' ').first}',
                  style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
            ]),
          ),
          Switch(
            value: online,
            onChanged: (v) {
              store.riderOnline = v;
              store.changed();
            },
          ),
        ]),
      ),
      const SizedBox(height: 12),
      Wrap(spacing: 8, runSpacing: 8, children: [
        StatTile('${count('Assigned')}', 'Assigned'),
        StatTile('${count('Picked up')}', 'On the way'),
        StatTile('${count('Delivered')}', 'Delivered'),
      ]),
      if (testing)
        const Padding(
          padding: EdgeInsets.only(top: 10),
          child: Text('Test view: nothing is assigned to you, so all active deliveries are shown.',
              style: TextStyle(fontSize: 12)),
        ),
      if (!online)
        const Padding(
          padding: EdgeInsets.only(top: 10),
          child: Text('You are offline. Go online to start new pickups; you can still finish deliveries in progress.',
              style: TextStyle(fontSize: 12, color: kEmber)),
        ),
      const SizedBox(height: 16),
      const Text('Active tasks', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
      if (active.isEmpty)
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(children: [
              const Icon(Icons.inbox_rounded, size: 40, color: kEmber),
              const SizedBox(height: 8),
              Text(list.isEmpty ? 'No deliveries assigned to you yet.' : 'All caught up. No active deliveries.',
                  style: const TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              const Text('New orders from customers will show up here.', textAlign: TextAlign.center),
              const SizedBox(height: 12),
              FilledButton.icon(
                onPressed: () => onNavigate?.call('dels'),
                icon: const Icon(Icons.delivery_dining_rounded),
                label: const Text('Open Deliveries'),
              ),
            ]),
          ),
        )
      else
        for (final d in active) _taskCard(context, d),
      const SizedBox(height: 16),
      const Text('Recent delivery activity', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
      if (recent.isEmpty)
        const Padding(padding: EdgeInsets.only(top: 8), child: Text('No activity yet. Your deliveries will appear here.')),
      for (final d in recent)
        Card(
          child: ListTile(
            leading: Icon(d.status == 'Delivered' ? Icons.check_circle_rounded : Icons.two_wheeler_rounded, color: kEmber),
            title: Text('Delivery #${d.id} · Order #${d.orderId}'),
            subtitle: Text('Pickup ${d.pickup.isEmpty ? '-' : d.pickup} · Delivered ${d.done.isEmpty ? '-' : d.done}'),
            trailing: Chip(label: Text(d.status)),
          ),
        ),
    ]);
  }
}
