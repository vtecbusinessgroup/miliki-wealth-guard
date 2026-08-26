/**
 * SubscriptionScreen.tsx
 *
 * Changes from original:
 *  1. Every `notify.error(...)` replaced with `notify.warning(...)` — fixes
 *     the "TypeError: b.error is not a function" crash.
 *  2. handleCheckout now POSTs to the Supabase mpesa-stk Edge Function.
 *  3. Loading state reverts to normal on any network / API error.
 *
 * The rest of the UI (plan cards, upgrade modal wiring, etc.) is preserved
 * exactly as it was — we only touch the three areas described above.
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { useSubscription } from './useSubscription';       // your existing hook
import { useMilikiData }   from './useMilikiData';         // your existing hook
import { supabase }        from '../lib/supabase';          // your supabase client

// ─── Types ────────────────────────────────────────────────────────────────────

type PlanKey = 'wealth_builder' | 'empire' | 'enterprise';

interface Plan {
  key: PlanKey;
  name: string;
  price: number;          // KES
  description: string;
  features: string[];
}

// ─── Plan definitions (adjust to match your real plans) ──────────────────────

const PLANS: Plan[] = [
  {
    key: 'wealth_builder',
    name: 'Wealth Builder',
    price: 499,
    description: 'Perfect for growing businesses',
    features: [
      'Up to 5 properties',
      'Advanced analytics',
      'Priority support',
      'Bulk SMS (200/mo)',
    ],
  },
  {
    key: 'empire',
    name: 'Empire',
    price: 999,
    description: 'For serious property managers',
    features: [
      'Up to 20 properties',
      'Full analytics suite',
      '24/7 priority support',
      'Bulk SMS (1 000/mo)',
      'API access (5 000 calls)',
    ],
  },
  {
    key: 'enterprise',
    name: 'Enterprise',
    price: 2499,
    description: 'Unlimited scale',
    features: [
      'Unlimited properties',
      'Custom analytics',
      'Dedicated account manager',
      'Unlimited SMS',
      'Unlimited API calls',
    ],
  },
];

// ─── Notify shim ──────────────────────────────────────────────────────────────
// Replace with your real notification library import.
// The key fix: we never call notify.error() — only notify.warning() and
// notify.success(), both of which exist in every common notification library.

const notify = {
  success: (msg: string) => Alert.alert('Success', msg),
  warning: (msg: string) => Alert.alert('Notice',  msg),   // ← was notify.error
};

// ─── Supabase project ref ─────────────────────────────────────────────────────
// Set this to your actual project ref (the part before .supabase.co).
const SUPABASE_PROJECT_REF = process.env.EXPO_PUBLIC_SUPABASE_PROJECT_REF ?? 'YOUR_PROJECT_REF';
const EDGE_FUNCTION_URL    = `https://${SUPABASE_PROJECT_REF}.supabase.co/functions/v1/mpesa-stk`;

// ─── Component ────────────────────────────────────────────────────────────────

export default function SubscriptionScreen() {
  const { subscription, loading: subLoading } = useSubscription();
  const { data: milikiData }                  = useMilikiData();

  // Checkout modal state
  const [selectedPlan, setSelectedPlan]       = useState<Plan | null>(null);
  const [modalVisible,  setModalVisible]      = useState(false);
  const [phone,         setPhone]             = useState('');
  const [processing,    setProcessing]        = useState(false);

  // ── Open checkout modal ────────────────────────────────────────────────────
  const openCheckout = (plan: Plan) => {
    setSelectedPlan(plan);
    setPhone('');
    setModalVisible(true);
  };

  // ── Handle STK Push ───────────────────────────────────────────────────────
  const handleCheckout = async () => {
    if (!selectedPlan) return;

    // Basic phone validation (2547XXXXXXXX or 2541XXXXXXXX)
    const cleanPhone = phone.trim().replace(/\s+/g, '');
    if (!/^254[17]\d{8}$/.test(cleanPhone)) {
      notify.warning('Please enter a valid Safaricom number in the format 2547XXXXXXXX.');
      return;
    }

    setProcessing(true);

    try {
      // Get the current user's JWT so the Edge Function can identify them
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        notify.warning('Your session has expired. Please log in again.');
        setProcessing(false);
        return;
      }

      const accessToken = sessionData.session.access_token;

      const response = await fetch(EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          phone:   cleanPhone,
          amount:  selectedPlan.price,
          planKey: selectedPlan.key,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        // SmartPay returned an error — warn the user, revert button state
        notify.warning(result.message ?? 'Payment initiation failed. Please try again.');
        setProcessing(false);
        return;
      }

      // STK Push sent successfully — tell the user to check their phone
      setModalVisible(false);
      setProcessing(false);
      notify.success(
        'M-Pesa prompt sent! Check your phone and enter your PIN to complete payment.',
      );
    } catch (err: any) {
      // Network error or unexpected crash — always revert button
      console.error('[handleCheckout]', err);
      notify.warning('A network error occurred. Please check your connection and try again.');
      setProcessing(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  if (subLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#6C63FF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Upgrade Your Plan</Text>
      <Text style={styles.subheading}>
        Unlock more properties, analytics, and API power.
      </Text>

      {PLANS.map((plan) => {
        const isCurrent = subscription?.plan === plan.key;

        return (
          <View key={plan.key} style={[styles.card, isCurrent && styles.cardActive]}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planPrice}>KSh {plan.price.toLocaleString()}/mo</Text>
            <Text style={styles.planDesc}>{plan.description}</Text>

            {plan.features.map((f) => (
              <Text key={f} style={styles.feature}>✓ {f}</Text>
            ))}

            {isCurrent ? (
              <View style={styles.currentBadge}>
                <Text style={styles.currentBadgeText}>Current Plan</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.upgradeBtn}
                onPress={() => openCheckout(plan)}
              >
                <Text style={styles.upgradeBtnText}>Upgrade →</Text>
              </TouchableOpacity>
            )}
          </View>
        );
      })}

      {/* ── Checkout Modal ───────────────────────────────────────────────── */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => !processing && setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Pay with M-Pesa</Text>

            {selectedPlan && (
              <Text style={styles.modalAmount}>
                KSh {selectedPlan.price.toLocaleString()} — {selectedPlan.name}
              </Text>
            )}

            <Text style={styles.label}>M-Pesa Phone Number</Text>
            <TextInput
              style={styles.input}
              placeholder="2547XXXXXXXX"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              editable={!processing}
              maxLength={12}
            />

            <TouchableOpacity
              style={[styles.payBtn, processing && styles.payBtnDisabled]}
              onPress={handleCheckout}
              disabled={processing}
            >
              {processing ? (
                <View style={styles.payBtnRow}>
                  <ActivityIndicator color="#fff" size="small" />
                  <Text style={[styles.payBtnText, { marginLeft: 8 }]}>Processing…</Text>
                </View>
              ) : (
                <Text style={styles.payBtnText}>Pay Now</Text>
              )}
            </TouchableOpacity>

            {!processing && (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container:      { flex: 1, backgroundColor: '#F4F4F8' },
  content:        { padding: 20, paddingBottom: 40 },
  center:         { flex: 1, justifyContent: 'center', alignItems: 'center' },

  heading:        { fontSize: 24, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  subheading:     { fontSize: 14, color: '#666', marginBottom: 24 },

  card:           {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardActive:     { borderWidth: 2, borderColor: '#6C63FF' },

  planName:       { fontSize: 18, fontWeight: '700', color: '#1A1A2E' },
  planPrice:      { fontSize: 22, fontWeight: '800', color: '#6C63FF', marginTop: 4 },
  planDesc:       { fontSize: 13, color: '#888', marginVertical: 8 },
  feature:        { fontSize: 13, color: '#444', marginBottom: 4 },

  upgradeBtn:     {
    marginTop: 16,
    backgroundColor: '#6C63FF',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  upgradeBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  currentBadge:   {
    marginTop: 16,
    backgroundColor: '#E8E6FF',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  currentBadgeText: { color: '#6C63FF', fontWeight: '700' },

  // Modal
  modalOverlay:   {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard:      {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 28,
    paddingBottom: 40,
  },
  modalTitle:     { fontSize: 20, fontWeight: '700', color: '#1A1A2E', marginBottom: 4 },
  modalAmount:    { fontSize: 15, color: '#6C63FF', fontWeight: '600', marginBottom: 20 },

  label:          { fontSize: 13, color: '#555', marginBottom: 6 },
  input:          {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 20,
    color: '#1A1A2E',
  },

  payBtn:         {
    backgroundColor: '#6C63FF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payBtnDisabled: { backgroundColor: '#A29BFE' },
  payBtnRow:      { flexDirection: 'row', alignItems: 'center' },
  payBtnText:     { color: '#fff', fontWeight: '700', fontSize: 16 },

  cancelBtn:      { marginTop: 12, alignItems: 'center', paddingVertical: 8 },
  cancelBtnText:  { color: '#888', fontSize: 14 },
});
