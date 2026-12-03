// lib/checkout_page.dart — replaces CheckoutPage in main.dart (cash or server-verified Stripe payment)
import 'package:flutter/material.dart';

import 'main.dart';
import 'payment_service.dart';
import 'store_extras.dart';

const kPayCash = 'Cash on delivery';
const kPayOnline = 'Pay online (Card · FPX · GrabPay)';

class CheckoutPage extends StatefulWidget {
  const CheckoutPage({super.key});
  @override
  State<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends State<CheckoutPage> {
  late final addr = TextEditingController(text: store.me?.address ?? '');
  late final promo = TextEditingController(text: store.promoPrefill);
  String method = kPayCash;
  String error = '';
  bool busy = false;

  @override
  void dispose() {
    addr.dispose();
    promo.dispose();
    super.dispose();
  }

  Future<void> place() async {
    if (busy) return;
    if (addr.text.trim().isEmpty) return setState(() => error = 'Please enter a delivery address.');
    if (promo.text.trim().isNotEmpty && store.findPromo(promo.text) == null) {
      return setState(() => error = 'That promo code is not valid or has expired.');
    }
    var last4 = '';
    var label = method;
    if (method == kPayOnline) {
      if (!PaymentService.supported) {
        return setState(() =>
            error = 'Online payment needs the mobile app with Stripe set up. Choose cash on delivery for now.');
      }
      final total = store.quote(promo.text);
      if (total < 2) return setState(() => error = 'Online payment needs a total of at least RM 2.00.');
      setState(() {
        busy = true;
        error = '';
      });
      final res = await PaymentService.pay(amountRm: total);
      if (!mounted) return;
      setState(() => busy = false);
      if (!res.paid) return setState(() => error = res.message);
      last4 = res.last4;
      label = res.methodLabel;
    }
    final o = store.placeOrder(address: addr.text.trim(), promoCode: promo.text, method: label, last4: last4);
    if (o != null) {
      store.promoPrefill = '';
      if (mounted) Navigator.pop(context, true);
    }
  }

  Widget payOption(String m, IconData icon, String sub) {
    final on = method == m;
    return Card(
      color: on ? kCream : Colors.white,
      child: ListTile(
        leading: Icon(icon, color: kMatcha),
        title: Text(m, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(sub, style: const TextStyle(fontSize: 12)),
        trailing: Icon(on ? Icons.check_circle : Icons.radio_button_unchecked, color: on ? kEmber : kLine),
        onTap: () => setState(() => method = m),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => Scaffold(
        appBar: AppBar(title: const Text('Your cart')),
        body: ListView(padding: const EdgeInsets.all(16), children: [
          for (final e in store.cart.entries)
            ListTile(
              title: Text('${store.itemById(e.key)?.name} × ${e.value}'),
              subtitle: Text(rm((store.itemById(e.key)?.price ?? 0) * e.value)),
              trailing: IconButton(
                icon: const Icon(Icons.delete_outline),
                onPressed: () {
                  store.cart.remove(e.key);
                  store.changed();
                  if (store.cart.isEmpty) Navigator.pop(context, false);
                },
              ),
            ),
          const SizedBox(height: 8),
          Text('Subtotal ${rm(store.subtotal)}', style: const TextStyle(fontWeight: FontWeight.bold)),
          Text('Total to pay ${rm(store.quote(promo.text))}',
              style: const TextStyle(fontWeight: FontWeight.w800, color: kEmber, fontSize: 18)),
          const SizedBox(height: 12),
          TextField(controller: addr, decoration: const InputDecoration(labelText: 'Delivery address')),
          const SizedBox(height: 10),
          TextField(
            controller: promo,
            onChanged: (_) => setState(() {}),
            decoration: const InputDecoration(labelText: 'Promo code (optional)', hintText: 'WELCOME10 or FOOD15'),
          ),
          const SizedBox(height: 12),
          const Text('Payment method', style: TextStyle(fontWeight: FontWeight.w800, color: kMatcha)),
          payOption(kPayCash, Icons.payments_outlined, 'Pay the rider when your food arrives'),
          payOption(kPayOnline, Icons.credit_score_rounded,
              'Secure checkout by Stripe. Our server confirms the payment before your order is placed.'),
          if (error.isNotEmpty)
            Padding(padding: const EdgeInsets.only(top: 8), child: Text(error, style: const TextStyle(color: kEmber))),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: busy ? null : place,
            child: Text(busy ? 'Processing payment…' : (method == kPayOnline ? 'Pay & place order' : 'Place order')),
          ),
        ]),
      ),
    );
  }
}
