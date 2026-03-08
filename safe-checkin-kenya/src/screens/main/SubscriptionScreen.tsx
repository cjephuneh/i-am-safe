import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import { useAuthStore } from '../../store';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../../config/constants';
import { formatPhoneNumber, isValidKenyanPhone } from '../../utils/helpers';
import { userService } from '../../services/api';

const MONTHLY_PRICE_KES = 100;
const MPESA_STK_FUNCTION = `${SUPABASE_URL}/functions/v1/mpesa-stk`;
const PAYMENT_BANNER_VISIBLE_MS = 2 * 60 * 60 * 1000; // 2 hours
const ACCENT = '#0D9488';
const ACCENT_LIGHT = '#CCFBF1';
const TEXT_PRIMARY = '#134E4A';
const MUTED = '#64748B';
const COFFEE_AMOUNTS = [50, 100, 200, 500];
const COFFEE_MIN_KES = 10;
const COFFEE_MAX_KES = 500000;
const PAYBILL_NUMBER = '4187043';   // Same paybill you use for Premium (MPESA_SHORTCODE)
const PAYBILL_ACCOUNT = 'Coffee';   // Account name for "buy me a coffee" tips

function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  return phone;
}

export default function SubscriptionScreen() {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const lastMpesaRequestSentAt = useAuthStore((state) => state.lastMpesaRequestSentAt);
  const setLastMpesaRequestSentAt = useAuthStore((state) => state.setLastMpesaRequestSentAt);
  const clearLastMpesaRequestSentAt = useAuthStore((state) => state.clearLastMpesaRequestSentAt);
  const [isProcessing, setIsProcessing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showOtherNumberModal, setShowOtherNumberModal] = useState(false);
  const [otherPhone, setOtherPhone] = useState('');
  const [showCoffeeModal, setShowCoffeeModal] = useState(false);
  const [showCustomCoffeeModal, setShowCustomCoffeeModal] = useState(false);
  const [customCoffeeInput, setCustomCoffeeInput] = useState('');
  const [coffeeAmount, setCoffeeAmount] = useState<number | null>(null);
  const [coffeeSending, setCoffeeSending] = useState(false);

  const showPaymentBanner =
    lastMpesaRequestSentAt != null &&
    Date.now() - lastMpesaRequestSentAt < PAYMENT_BANNER_VISIBLE_MS;

  const sendStkPush = async (phone: string) => {
    setIsProcessing(true);
    try {
      const res = await fetch(MPESA_STK_FUNCTION, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ phone, amount: MONTHLY_PRICE_KES }),
      });
      const data = await res.json();

      if (!res.ok) {
        Alert.alert('Payment failed', data?.message || data?.error || 'Could not send M-Pesa prompt. Try again.');
        return;
      }

      setLastMpesaRequestSentAt(Date.now());
      setShowOtherNumberModal(false);
      setOtherPhone('');
      Alert.alert(
        'STK Push Sent',
        `We’ve sent a KES ${MONTHLY_PRICE_KES} STK push to ${phone}. Approve it in M-Pesa to upgrade to Still Alive? Premium.`
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to start M-Pesa payment. Please try again.');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMpesaSubscribe = () => {
    if (!user) {
      Alert.alert('Log in required', 'Please log in to manage your plan.');
      return;
    }
    Alert.alert(
      'M-Pesa number',
      'Send the payment request to your registered number or enter another number?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: `Use my number (${displayPhone(user.phone)})`,
          onPress: () => sendStkPush(user.phone),
        },
        {
          text: 'Use another number',
          onPress: () => setShowOtherNumberModal(true),
        },
      ]
    );
  };

  const handleOtherNumberSubmit = () => {
    if (!isValidKenyanPhone(otherPhone)) {
      Alert.alert('Invalid number', 'Please enter a valid Kenyan phone number (e.g. 0712345678).');
      return;
    }
    sendStkPush(formatPhoneNumber(otherPhone));
  };

  const handleRefresh = async () => {
    if (!user) return;
    setRefreshing(true);
    try {
      const { data, error } = await userService.getProfile(user.id);
      if (!error && data) {
        setUser({ ...user, ...data });
        clearLastMpesaRequestSentAt();
        Alert.alert('Refreshed', 'If you\'ve completed payment on your phone, your plan may update shortly.');
      } else {
        clearLastMpesaRequestSentAt();
        Alert.alert('Refreshed', 'If you\'ve completed payment, your plan will update when confirmed.');
      }
    } catch (_) {
      clearLastMpesaRequestSentAt();
      Alert.alert('Refreshed', 'If you\'ve completed payment, your plan will update when confirmed.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleCoffeeAmount = (amount: number) => {
    setCoffeeAmount(amount);
    setShowCoffeeModal(true);
  };

  const handleCustomCoffee = () => {
    setCustomCoffeeInput('');
    setShowCustomCoffeeModal(true);
  };

  const handleCustomCoffeeSubmit = () => {
    const parsed = parseInt(customCoffeeInput.replace(/\D/g, ''), 10);
    if (isNaN(parsed) || parsed < COFFEE_MIN_KES) {
      Alert.alert('Invalid amount', `Enter at least KES ${COFFEE_MIN_KES}.`);
      return;
    }
    if (parsed > COFFEE_MAX_KES) {
      Alert.alert('Invalid amount', `Maximum is KES ${COFFEE_MAX_KES.toLocaleString()}.`);
      return;
    }
    setShowCustomCoffeeModal(false);
    setCustomCoffeeInput('');
    setCoffeeAmount(parsed);
    setShowCoffeeModal(true);
  };

  const handleSendCoffeeStk = async () => {
    if (!user || coffeeAmount == null || coffeeAmount < 1) return;
    setCoffeeSending(true);
    try {
      const res = await fetch(MPESA_STK_FUNCTION, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          phone: user.phone,
          amount: coffeeAmount,
          account_reference: 'Coffee',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        Alert.alert('Payment failed', data?.message || data?.error || 'Could not send M-Pesa prompt.');
        return;
      }
      Alert.alert(
        'Request sent',
        `We've sent a KES ${coffeeAmount} payment request to ${displayPhone(user.phone)}. Complete it in M-Pesa.`
      );
      setShowCoffeeModal(false);
      setCoffeeAmount(null);
    } catch (e) {
      Alert.alert('Error', 'Failed to send payment request. Try again.');
      console.error(e);
    } finally {
      setCoffeeSending(false);
    }
  };

  const isPremium = user?.subscription_tier === 'premium';

  return (
    <ScreenContainer style={styles.safeArea} topOnly>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.container}>
        {showPaymentBanner && (
          <View style={styles.paymentBanner}>
            <View style={styles.paymentBannerIconWrap}>
              <Text style={styles.paymentBannerEmoji}>📱</Text>
            </View>
            <View style={styles.paymentBannerContent}>
              <Text style={styles.paymentBannerTitle}>Payment request sent</Text>
              <Text style={styles.paymentBannerText}>
                Check your phone and enter your M-Pesa PIN to complete. You'll be upgraded to Premium once it's done.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.paymentBannerDismiss}
              onPress={clearLastMpesaRequestSentAt}
              accessibilityLabel="Dismiss payment message"
            >
              <Text style={styles.paymentBannerDismissText}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.header}>
          <Text style={styles.title}>Still Alive? Premium</Text>
          <Text style={styles.subtitle}>
            Unlock more contacts, flexible check-ins, and priority alerts.
          </Text>
        </View>

        <View style={styles.planCard}>
          <Text style={styles.price}>KES {MONTHLY_PRICE_KES}/month</Text>
          <Text style={styles.planLabel}>
            {isPremium ? 'You are currently on Premium.' : 'Upgrade from Free to Premium.'}
          </Text>

          <View style={styles.features}>
            <Text style={styles.feature}>✓ Up to 10 emergency contacts</Text>
            <Text style={styles.feature}>✓ Custom check-in frequency</Text>
            <Text style={styles.feature}>✓ Priority “Still alive?” alerts to your contacts</Text>
          </View>
        </View>

        <View style={styles.paymentSection}>
          <View style={styles.paymentSectionHeader}>
            <Text style={styles.paymentTitle}>Choose payment method</Text>
            <TouchableOpacity
              style={[styles.refreshButton, (isProcessing || refreshing) && styles.refreshButtonDisabled]}
              onPress={handleRefresh}
              disabled={isProcessing || refreshing}
              accessibilityLabel="Refresh to confirm payment"
            >
              <Text style={styles.refreshIcon}>↻</Text>
              <Text style={styles.refreshButtonText}>{refreshing ? '…' : 'Refresh'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.paymentButton,
              isProcessing && styles.paymentButtonDisabled,
            ]}
            onPress={handleMpesaSubscribe}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#fff" style={styles.paymentSpinner} />
            ) : (
              <Text style={styles.paymentEmoji}>📱</Text>
            )}
            <View>
              <Text style={styles.paymentButtonText}>
                {isProcessing ? 'Sending request…' : 'Pay with M-Pesa (STK Push)'}
              </Text>
              <Text style={styles.paymentSubtext}>
                {isProcessing
                  ? 'Check your phone and approve the prompt'
                  : `We'll send a KES ${MONTHLY_PRICE_KES} STK push to your phone`}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.paymentButton, styles.paymentButtonCard]}
            onPress={() => Alert.alert('Coming soon', 'Card payment is coming soon.')}
          >
            <Text style={styles.paymentEmoji}>💳</Text>
            <View>
              <Text style={styles.paymentButtonText}>Pay with card</Text>
              <Text style={styles.paymentSubtext}>Visa, Mastercard — coming soon</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            You can cancel anytime. Your plan renews monthly at KES {MONTHLY_PRICE_KES}.
          </Text>
        </View>

        <View style={styles.coffeeSection}>
          <Text style={styles.coffeeTitle}>☕ Buy me a coffee</Text>
          <Text style={styles.coffeeSubtitle}>Support the app with a one-time tip (same paybill as Premium)</Text>
          <View style={styles.coffeeAmountRow}>
            {COFFEE_AMOUNTS.map((amount) => (
              <TouchableOpacity
                key={amount}
                style={styles.coffeeAmountBtn}
                onPress={() => handleCoffeeAmount(amount)}
                accessibilityLabel={`Support KES ${amount}`}
              >
                <Text style={styles.coffeeAmountText}>KES {amount}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={styles.coffeeAmountBtn}
              onPress={handleCustomCoffee}
              accessibilityLabel="Custom amount"
            >
              <Text style={styles.coffeeAmountText}>Custom</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </ScrollView>

    <Modal
      visible={showCustomCoffeeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCustomCoffeeModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowCustomCoffeeModal(false)}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>☕ Custom amount</Text>
              <Text style={styles.coffeeModalHint}>Enter amount in KES (min {COFFEE_MIN_KES})</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. 250"
                value={customCoffeeInput}
                onChangeText={setCustomCoffeeInput}
                keyboardType="number-pad"
                placeholderTextColor="#94A3B8"
                accessibilityLabel="Amount in KES"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setShowCustomCoffeeModal(false)}
                  accessibilityLabel="Cancel"
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSubmitBtn}
                  onPress={handleCustomCoffeeSubmit}
                  accessibilityLabel="Continue"
                >
                  <Text style={styles.modalSubmitText}>Continue</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showCoffeeModal}
        transparent
        animationType="fade"
        onRequestClose={() => { setShowCoffeeModal(false); setCoffeeAmount(null); }}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => { setShowCoffeeModal(false); setCoffeeAmount(null); }}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>☕ Thank you!</Text>
              <Text style={styles.coffeeModalText}>Paybill (same as Premium):</Text>
              <Text style={styles.coffeeModalLabel}>Paybill number</Text>
              <Text style={styles.coffeeModalNumber} selectable>{PAYBILL_NUMBER}</Text>
              <Text style={styles.coffeeModalLabel}>Account</Text>
              <Text style={styles.coffeeModalNumber} selectable>{PAYBILL_ACCOUNT}</Text>
              <Text style={styles.coffeeModalLabel}>Amount</Text>
              <Text style={styles.coffeeModalNumber}>KES {(coffeeAmount ?? 0).toLocaleString()}</Text>
              <Text style={styles.coffeeModalHint}>
                Send an M-Pesa prompt to your phone, or pay manually via Paybill.
              </Text>
              <TouchableOpacity
                style={[styles.modalSubmitBtn, coffeeSending && styles.paymentButtonDisabled]}
                onPress={handleSendCoffeeStk}
                disabled={coffeeSending || !user}
                accessibilityLabel="Send M-Pesa prompt"
              >
                {coffeeSending ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.modalSubmitText}>Send M-Pesa prompt to my phone</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.coffeeDoneBtn}
                onPress={() => { setShowCoffeeModal(false); setCoffeeAmount(null); }}
                accessibilityLabel="Close"
              >
                <Text style={styles.coffeeDoneBtnText}>Done</Text>
              </TouchableOpacity>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={showOtherNumberModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowOtherNumberModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowOtherNumberModal(false)}
        >
          <View style={styles.modalContent}>
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.modalTitle}>Enter M-Pesa number</Text>
              <Text style={styles.modalSubtitle}>
                We'll send the STK push to this number
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="0712 345 678"
                value={otherPhone}
                onChangeText={setOtherPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#94A3B8"
                editable={!isProcessing}
                accessibilityLabel="M-Pesa phone number"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => { setShowOtherNumberModal(false); setOtherPhone(''); }}
                  disabled={isProcessing}
                  accessibilityLabel="Cancel"
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSubmitBtn, isProcessing && styles.paymentButtonDisabled]}
                  onPress={handleOtherNumberSubmit}
                  disabled={isProcessing}
                  accessibilityLabel="Send STK push"
                >
                  {isProcessing ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.modalSubmitText}>Send STK push</Text>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F0FDFA',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 32,
  },
  container: {
    padding: 24,
  },
  paymentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ACCENT_LIGHT,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#99F6E4',
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  paymentBannerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#99F6E4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  paymentBannerEmoji: {
    fontSize: 22,
  },
  paymentBannerContent: {
    flex: 1,
  },
  paymentBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  paymentBannerText: {
    fontSize: 13,
    color: '#0F766E',
    lineHeight: 18,
    fontWeight: '500',
  },
  paymentBannerDismiss: {
    padding: 8,
    marginLeft: 4,
  },
  paymentBannerDismissText: {
    fontSize: 16,
    color: ACCENT,
    fontWeight: '600',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: MUTED,
    lineHeight: 22,
  },
  planCard: {
    backgroundColor: ACCENT_LIGHT,
    borderRadius: 20,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  price: {
    fontSize: 24,
    fontWeight: '800',
    color: ACCENT,
    marginBottom: 8,
  },
  planLabel: {
    fontSize: 14,
    color: TEXT_PRIMARY,
    marginBottom: 16,
  },
  features: {
    gap: 8,
  },
  feature: {
    fontSize: 14,
    color: TEXT_PRIMARY,
  },
  paymentSection: {
    marginBottom: 24,
  },
  paymentSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  paymentTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: TEXT_PRIMARY,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: ACCENT_LIGHT,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  refreshButtonDisabled: {
    opacity: 0.6,
  },
  refreshIcon: {
    fontSize: 18,
    color: ACCENT,
    fontWeight: '700',
  },
  refreshButtonText: {
    fontSize: 14,
    color: ACCENT,
    fontWeight: '700',
  },
  paymentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ACCENT,
    padding: 16,
    borderRadius: 16,
    gap: 12,
    marginBottom: 12,
  },
  paymentButtonCard: {
    backgroundColor: '#5c5c5c',
  },
  paymentButtonDisabled: {
    opacity: 0.7,
  },
  paymentEmoji: {
    fontSize: 28,
  },
  paymentSpinner: {
    marginRight: 4,
  },
  paymentButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  paymentSubtext: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
  },
  footer: {
    marginTop: 'auto',
  },
  footerText: {
    fontSize: 12,
    color: '#777',
    textAlign: 'center',
  },
  coffeeSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
  },
  coffeeTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 4,
  },
  coffeeSubtitle: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 12,
  },
  coffeeAmountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  coffeeAmountBtn: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: ACCENT_LIGHT,
    borderWidth: 1,
    borderColor: '#99F6E4',
  },
  coffeeAmountText: {
    fontSize: 15,
    fontWeight: '700',
    color: ACCENT,
  },
  coffeeModalText: {
    fontSize: 14,
    color: MUTED,
    marginBottom: 10,
  },
  coffeeModalLabel: {
    fontSize: 12,
    color: MUTED,
    marginTop: 10,
    marginBottom: 4,
    fontWeight: '600',
  },
  coffeeModalNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 4,
    letterSpacing: 1,
  },
  coffeeModalHint: {
    fontSize: 13,
    color: MUTED,
    marginBottom: 16,
    lineHeight: 18,
  },
  coffeeDoneBtn: {
    marginTop: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  coffeeDoneBtnText: {
    fontSize: 15,
    color: MUTED,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#555',
    marginBottom: 16,
  },
  modalInput: {
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
    marginBottom: 20,
    color: '#1a1a1a',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
  },
  modalCancelText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '700',
  },
  modalSubmitBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    minHeight: 48,
  },
  modalSubmitText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});

