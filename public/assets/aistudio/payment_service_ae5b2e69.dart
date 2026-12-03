// lib/payment_service.dart — real, server-verified online payments (Stripe: cards, FPX, GrabPay)
import 'package:cloud_functions/cloud_functions.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_stripe/flutter_stripe.dart';

class PayResult {
  final bool paid;
  final String message, last4, methodLabel;
  const PayResult(this.paid, {this.message = '', this.last4 = '', this.methodLabel = 'Online payment'});
}

class PaymentService {
  // PUBLISHABLE key only (pk_test_… / pk_live_…). Run with: --dart-define=STRIPE_PK=pk_test_xxx
  // The secret key lives only in Firebase Functions, never in the app.
  static const publishableKey = String.fromEnvironment('STRIPE_PK');
  static bool get supported => !kIsWeb && publishableKey.isNotEmpty;

  static FirebaseFunctions get _fn => FirebaseFunctions.instanceFor(region: 'asia-southeast1');

  static Future<void> init() async {
    if (!supported) return;
    Stripe.publishableKey = publishableKey;
    Stripe.urlScheme = 'goodfood'; // needed for FPX / GrabPay bank redirects
    await Stripe.instance.applySettings();
  }

  static Future<PayResult> pay({required double amountRm, String description = 'GOODFOOD order'}) async {
    try {
      final created = await _fn.httpsCallable('createPaymentIntent').call({
        'amountSen': (amountRm * 100).round(),
        'description': description,
      });
      final data = Map<String, dynamic>.from(created.data as Map);

      await Stripe.instance.initPaymentSheet(
        paymentSheetParameters: SetupPaymentSheetParameters(
          paymentIntentClientSecret: data['clientSecret'] as String,
          merchantDisplayName: 'GOODFOOD',
          returnURL: 'goodfood://stripe-redirect',
          appearance: const PaymentSheetAppearance(
            colors: PaymentSheetAppearanceColors(primary: Color(0xFFF5297F)),
          ),
        ),
      );
      await Stripe.instance.presentPaymentSheet();

      // The app never trusts the sheet alone: the server asks Stripe if the money really arrived.
      final v = await _fn.httpsCallable('verifyPayment').call({'paymentIntentId': data['paymentIntentId']});
      final r = Map<String, dynamic>.from(v.data as Map);
      if (r['paid'] == true) {
        return PayResult(true, last4: (r['last4'] ?? '') as String, methodLabel: 'Online · ${r['method'] ?? 'Stripe'}');
      }
      return const PayResult(false, message: 'Payment was not confirmed by the server. You were not charged.');
    } on StripeException catch (e) {
      if (e.error.code == FailureCode.Canceled) return const PayResult(false, message: 'Payment cancelled.');
      return PayResult(false, message: e.error.localizedMessage ?? 'Payment failed.');
    } catch (_) {
      return const PayResult(false, message: 'Could not start payment. Check your connection and try again.');
    }
  }
}
