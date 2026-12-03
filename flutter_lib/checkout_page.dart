// lib/checkout_page.dart — 100% functional local checkout: Card (Luhn + last4), E-Wallet, Cash on Delivery
import 'package:flutter/material.dart';

import 'main.dart';
import 'store_extras.dart';

const kPayCash = 'Cash on delivery';
const kPayCard = 'Credit / Debit Card';
const kPayEwallet = 'E-Wallet (TnG / GrabPay)';

class CheckoutPage extends StatefulWidget {
  const CheckoutPage({super.key});
  @override
  State<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends State<CheckoutPage> {
  late final addr = TextEditingController(text: store.me?.address ?? '12 Jalan Ampang, Kuala Lumpur');
  late final promo = TextEditingController(text: store.promoPrefill);
  final holderCtrl = TextEditingController(text: store.me?.name ?? '');
  final cardCtrl = TextEditingController();
  final expiryCtrl = TextEditingController();
  final cvvCtrl = TextEditingController();
  late final walletPhoneCtrl = TextEditingController(text: store.me?.phone ?? '01150006131');

  String method = kPayCard;
  String walletProvider = "Touch 'n Go eWallet";
  String error = '';
  Order? placedOrder;

  @override
  void dispose() {
    for (final c in [addr, promo, holderCtrl, cardCtrl, expiryCtrl, cvvCtrl, walletPhoneCtrl]) {
      c.dispose();
    }
    super.dispose();
  }

  bool _validExpiry(String raw) {
    final m = RegExp(r'^(\d{2})/(\d{2})$').firstMatch(raw.trim());
    if (m == null) return false;
    final month = int.parse(m.group(1)!);
    final year = 2000 + int.parse(m.group(2)!);
    if (month < 1 || month > 12) return false;
    final now = DateTime.now();
    return year * 100 + month >= now.year * 100 + now.month;
  }

  void place() {
    if (store.orderMode == 'Delivery' && addr.text.trim().isEmpty) {
      return setState(() => error = 'Please enter a delivery address.');
    }
    if (promo.text.trim().isNotEmpty && store.findPromo(promo.text) == null) {
      return setState(() => error = 'That promo code is not valid or has expired.');
    }

    var last4 = '';
    var label = method;

    if (method == kPayCard) {
      final digits = cardCtrl.text.replaceAll(RegExp(r'\D'), '');
      if (holderCtrl.text.trim().length < 2) {
        return setState(() => error = 'Enter the cardholder name.');
      }
      if (digits.length < 13 || digits.length > 19 || !luhn(digits)) {
        return setState(() => error = 'Invalid card number (failed Luhn check).');
      }
      if (!_validExpiry(expiryCtrl.text)) {
        return setState(() => error = 'Enter a valid future expiry in MM/YY format.');
      }
      final cvvDigits = cvvCtrl.text.replaceAll(RegExp(r'\D'), '');
      if (cvvDigits.length < 3 || cvvDigits.length > 4) {
        return setState(() => error = 'Enter a valid 3 or 4 digit CVV.');
      }
      last4 = digits.substring(digits.length - 4);
      label = 'Card';
    } else if (method == kPayEwallet) {
      final phoneDigits = walletPhoneCtrl.text.replaceAll(RegExp(r'\D'), '');
      if (phoneDigits.length < 8) {
        return setState(() => error = 'Enter your registered E-Wallet mobile number.');
      }
      last4 = phoneDigits.substring(phoneDigits.length - 4);
      label = walletProvider;
    }

    final o = store.placeOrder(
      address: store.orderMode == 'Delivery' ? addr.text.trim() : '${store.orderMode} · Pelita Restaurant',
      promoCode: promo.text,
      method: label,
      last4: last4,
    );
    if (o != null) {
      store.promoPrefill = '';
      setState(() {
        error = '';
        placedOrder = o;
      });
    }
  }

  Widget payOption(String m, IconData icon, String sub) {
    final on = method == m;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Card(
      color: on ? (isDark ? kEmber.withValues(alpha: 0.16) : kCream) : Theme.of(context).cardColor,
      child: ListTile(
        leading: Icon(icon, color: kEmber),
        title: Text(m, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(sub, style: const TextStyle(fontSize: 12)),
        trailing: Icon(on ? Icons.check_circle : Icons.radio_button_unchecked, color: on ? kEmber : kLine),
        onTap: () => setState(() {
          method = m;
          error = '';
        }),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (placedOrder != null) {
      final o = placedOrder!;
      return Scaffold(
        appBar: AppBar(title: const Text('Order Confirmed')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                    const CircleAvatar(
                      radius: 36,
                      backgroundColor: Color(0x2216A34A),
                      child: Icon(Icons.check_circle_rounded, color: Color(0xFF16A34A), size: 46),
                    ),
                    const SizedBox(height: 14),
                    Text('Order #${o.id} Confirmed!',
                        style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                    const SizedBox(height: 6),
                    Text('${o.mode} · ${o.address}', textAlign: TextAlign.center),
                    const SizedBox(height: 14),
                    Text('Total: ${rm(o.total)}',
                        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: kEmber)),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton(
                        onPressed: () => Navigator.pop(context, true),
                        child: const Text('Track Your Order'),
                      ),
                    ),
                  ]),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return ListenableBuilder(
      listenable: store,
      builder: (context, _) => Scaffold(
        appBar: AppBar(title: const Text('Your cart & checkout')),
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
          const Text('Payment method', style: TextStyle(fontWeight: FontWeight.w800)),
          payOption(kPayCard, Icons.credit_card_rounded, 'Luhn-verified Card (stores last 4 digits)'),
          if (method == kPayCard)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(children: [
                  Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                    const Text('Card details', style: TextStyle(fontWeight: FontWeight.w700)),
                    TextButton(
                      onPressed: () => setState(() {
                        holderCtrl.text = store.me?.name ?? 'Omar';
                        cardCtrl.text = '4242 4242 4242 4242';
                        expiryCtrl.text = '12/29';
                        cvvCtrl.text = '842';
                        error = '';
                      }),
                      child: const Text('Use test card'),
                    ),
                  ]),
                  TextField(controller: holderCtrl, decoration: const InputDecoration(labelText: 'Cardholder name')),
                  const SizedBox(height: 8),
                  TextField(
                    controller: cardCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Card number (16 digits)'),
                  ),
                  const SizedBox(height: 8),
                  Row(children: [
                    Expanded(
                      child: TextField(controller: expiryCtrl, decoration: const InputDecoration(labelText: 'MM/YY')),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: cvvCtrl,
                        keyboardType: TextInputType.number,
                        decoration: const InputDecoration(labelText: 'CVV'),
                      ),
                    ),
                  ]),
                ]),
              ),
            ),
          payOption(kPayEwallet, Icons.account_balance_wallet_rounded, "Touch 'n Go eWallet / GrabPay"),
          if (method == kPayEwallet)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(children: [
                  SegmentedButton<String>(
                    segments: const [
                      ButtonSegment(value: "Touch 'n Go eWallet", label: Text("Touch 'n Go")),
                      ButtonSegment(value: 'GrabPay', label: Text('GrabPay')),
                    ],
                    selected: {walletProvider},
                    onSelectionChanged: (s) => setState(() => walletProvider = s.first),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: walletPhoneCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: const InputDecoration(labelText: 'Registered E-Wallet phone number'),
                  ),
                ]),
              ),
            ),
          payOption(kPayCash, Icons.payments_outlined, 'Pay the rider cash on arrival (Pending until delivered)'),
          if (error.isNotEmpty)
            Padding(padding: const EdgeInsets.only(top: 8), child: Text(error, style: const TextStyle(color: kEmber))),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: place,
            child: Text(method == kPayCash ? 'Place order' : 'Pay & place order'),
          ),
        ]),
      ),
    );
  }
}
