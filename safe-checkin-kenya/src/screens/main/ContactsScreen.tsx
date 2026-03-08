import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import type { EmergencyContact } from '../../types';
import { useEmergencyContactsStore, useAuthStore } from '../../store';
import { emergencyContactsService } from '../../services/api';
import { formatPhoneNumber, isValidKenyanPhone } from '../../utils/helpers';

const ACCENT = '#0D9488';
const ACCENT_LIGHT = '#CCFBF1';
const CARD_BG = '#FFFFFF';
const SURFACE = '#F0FDFA';
const TEXT_PRIMARY = '#134E4A';
const TEXT_MUTED = '#64748B';

function getInitial(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '?';
  return trimmed.charAt(0).toUpperCase();
}

function displayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('254') && digits.length >= 12) return `0${digits.slice(3, 12)}`;
  return phone;
}

export default function ContactsScreen() {
  const user = useAuthStore((state) => state.user);
  const { contacts, setContacts, addContact, removeContact, updateContact } = useEmergencyContactsStore();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await emergencyContactsService.getContacts(user.id);

      if (error) throw error;

      if (data) {
        setContacts(data);
      }
    } catch (err) {
      console.error('Error loading contacts:', err);
      Alert.alert('Error', 'Failed to load contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleAddContact = async () => {
    if (!user) return;

    if (!newName.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }

    if (!isValidKenyanPhone(newPhone)) {
      Alert.alert('Error', 'Please enter a valid Kenyan phone number');
      return;
    }

    const maxContacts = user.subscription_tier === 'free' ? 3 : 10;
    if (contacts.length >= maxContacts) {
      Alert.alert(
        'Limit Reached',
        'Free users can add up to 3 contacts. Upgrade to Premium to add more.'
      );
      return;
    }

    setLoading(true);

    try {
      const formattedPhone = formatPhoneNumber(newPhone);
      const { data, error } = await emergencyContactsService.addContact(
        user.id,
        newName,
        formattedPhone,
        contacts.length + 1
      );

      if (error) throw error;

      if (data) {
        addContact(data);
        setNewName('');
        setNewPhone('');
        setIsAdding(false);
        Alert.alert('Success', 'Emergency contact added successfully');
      }
    } catch (err) {
      console.error('Error adding contact:', err);
      Alert.alert('Error', 'Failed to add contact');
    } finally {
      setLoading(false);
    }
  };

  const handleEditContact = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setEditName(contact.name);
    setEditPhone(displayPhone(contact.phone));
  };

  const handleSaveEdit = async () => {
    if (!editingContact) return;
    if (!editName.trim()) {
      Alert.alert('Error', 'Please enter a name');
      return;
    }
    if (!isValidKenyanPhone(editPhone)) {
      Alert.alert('Error', 'Please enter a valid Kenyan phone number');
      return;
    }
    setSavingEdit(true);
    try {
      const formatted = formatPhoneNumber(editPhone);
      const { data, error } = await emergencyContactsService.updateContact(editingContact.id, {
        name: editName.trim(),
        phone: formatted,
      });
      if (error) throw error;
      if (data) {
        updateContact(editingContact.id, { name: editName.trim(), phone: formatted });
        setEditingContact(null);
        setEditName('');
        setEditPhone('');
        Alert.alert('Success', 'Contact updated');
      }
    } catch (err) {
      console.error(err);
      Alert.alert('Error', 'Failed to update contact');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteContact = (contact: EmergencyContact) => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to remove ${contact.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await emergencyContactsService.deleteContact(contact.id);

              if (error) throw error;

              removeContact(contact.id);
              Alert.alert('Success', 'Contact removed');
            } catch (err) {
              Alert.alert('Error', 'Failed to delete contact');
            }
          },
        },
      ]
    );
  };

  const renderContact = ({ item, index }: { item: EmergencyContact; index: number }) => (
    <View style={styles.contactCard}>
      <View style={[styles.avatar, index === 0 && styles.avatarPrimary]}>
        <Text style={styles.avatarText}>{getInitial(item.name)}</Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactPhone}>{item.phone}</Text>
        {index === 0 && (
          <View style={styles.primaryBadge}>
            <Text style={styles.primaryBadgeText}>Primary</Text>
          </View>
        )}
      </View>
      <View style={styles.contactActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => handleEditContact(item)}
          accessibilityLabel={`Edit ${item.name}`}
        >
          <Text style={styles.editButtonText}>✎</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDeleteContact(item)}
          accessibilityLabel={`Remove ${item.name}`}
        >
          <Text style={styles.deleteButtonText}>✕</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (!user) {
    return (
      <ScreenContainer style={styles.safeArea} topOnly>
        <View style={styles.centerContainer}>
          <Text style={styles.loginPrompt}>Please log in to manage contacts</Text>
        </View>
      </ScreenContainer>
    );
  }

  const maxContacts = user.subscription_tier === 'free' ? 3 : 10;
  const atLimit = contacts.length >= maxContacts;

  return (
    <ScreenContainer style={styles.safeArea} topOnly>
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerIconWrap}>
            <Text style={styles.headerEmoji}>🛟</Text>
          </View>
          <Text style={styles.title}>Emergency Contacts</Text>
          <Text style={styles.subtitle}>
            {contacts.length} of {maxContacts} · {user.subscription_tier === 'free' ? 'Free' : 'Premium'}
          </Text>
        </View>

        {loading && !isAdding ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={ACCENT} />
            <Text style={styles.loadingText}>Loading contacts…</Text>
          </View>
        ) : isAdding ? (
          <ScrollView
            style={styles.addFormScroll}
            contentContainerStyle={styles.addFormContainer}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.addForm}>
              <Text style={styles.formLabel}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Jane Mwangi"
                value={newName}
                onChangeText={setNewName}
                autoCapitalize="words"
                placeholderTextColor="#94A3B8"
                accessibilityLabel="Contact name"
              />
              <Text style={styles.formLabel}>Phone</Text>
              <TextInput
                style={styles.input}
                placeholder="0712 345 678"
                value={newPhone}
                onChangeText={setNewPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#94A3B8"
                accessibilityLabel="Contact phone number"
              />
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => setIsAdding(false)}
                  accessibilityLabel="Cancel adding contact"
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.saveButton]}
                  onPress={handleAddContact}
                  disabled={loading}
                  accessibilityLabel="Save contact"
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        ) : (
          <>
            <FlatList
              data={contacts}
              renderItem={renderContact}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.listContainer}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconWrap}>
                    <Text style={styles.emptyEmoji}>👋</Text>
                  </View>
                  <Text style={styles.emptyTitle}>No contacts yet</Text>
                  <Text style={styles.emptySubtext}>
                    Add people we can alert if you miss check-ins. Tap the button below to add your first contact.
                  </Text>
                </View>
              }
            />

            <View style={styles.footer}>
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>
                  These contacts receive an SMS if you miss 2 check-ins in a row.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.addButton, atLimit && styles.addButtonDisabled]}
                onPress={() => setIsAdding(true)}
                disabled={atLimit}
                accessibilityLabel={atLimit ? 'Contact limit reached' : 'Add emergency contact'}
              >
                <Text style={styles.addButtonIcon}>+</Text>
                <Text style={styles.addButtonText}>Add contact</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <Modal
        visible={!!editingContact}
        transparent
        animationType="fade"
        onRequestClose={() => { setEditingContact(null); setEditName(''); setEditPhone(''); }}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => { if (!savingEdit) { setEditingContact(null); setEditName(''); setEditPhone(''); } }}
        >
          <View style={styles.editModalContent}>
            <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}>
              <Text style={styles.editModalTitle}>Edit contact</Text>
              <Text style={styles.formLabel}>Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Jane Mwangi"
                value={editName}
                onChangeText={setEditName}
                autoCapitalize="words"
                placeholderTextColor="#94A3B8"
                editable={!savingEdit}
                accessibilityLabel="Contact name"
              />
              <Text style={styles.formLabel}>Phone</Text>
              <TextInput
                style={styles.input}
                placeholder="0712 345 678"
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
                placeholderTextColor="#94A3B8"
                editable={!savingEdit}
                accessibilityLabel="Contact phone number"
              />
              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => { setEditingContact(null); setEditName(''); setEditPhone(''); }}
                  disabled={savingEdit}
                  accessibilityLabel="Cancel"
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.button, styles.saveButton]}
                  onPress={handleSaveEdit}
                  disabled={savingEdit}
                  accessibilityLabel="Save changes"
                >
                  {savingEdit ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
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
    backgroundColor: SURFACE,
  },
  container: {
    flex: 1,
    backgroundColor: SURFACE,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginPrompt: {
    fontSize: 16,
    color: TEXT_PRIMARY,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: TEXT_MUTED,
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 24,
    backgroundColor: CARD_BG,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  headerIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ACCENT_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerEmoji: {
    fontSize: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '600',
  },
  listContainer: {
    padding: 20,
    paddingBottom: 180,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CARD_BG,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderLeftWidth: 4,
    borderLeftColor: ACCENT,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarPrimary: {
    backgroundColor: ACCENT_LIGHT,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_PRIMARY,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 17,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 2,
  },
  contactPhone: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  primaryBadge: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: ACCENT_LIGHT,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  primaryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: ACCENT,
  },
  contactActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ACCENT_LIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 16,
    color: ACCENT,
    fontWeight: '600',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteButtonText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  editModalContent: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  editModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 16,
  },
  addFormScroll: {
    flex: 1,
  },
  addFormContainer: {
    padding: 20,
    paddingBottom: 40,
  },
  addForm: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: TEXT_PRIMARY,
    marginBottom: 8,
    marginTop: 4,
  },
  input: {
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    backgroundColor: '#F8FAFC',
    marginBottom: 4,
    color: TEXT_PRIMARY,
    fontWeight: '500',
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F1F5F9',
  },
  cancelButtonText: {
    color: '#64748B',
    fontSize: 16,
    fontWeight: '700',
  },
  saveButton: {
    backgroundColor: ACCENT,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyEmoji: {
    fontSize: 36,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: TEXT_PRIMARY,
    marginBottom: 10,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 15,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    paddingBottom: 32,
    backgroundColor: SURFACE,
  },
  infoBox: {
    backgroundColor: '#F0FDFA',
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: ACCENT,
  },
  infoText: {
    fontSize: 13,
    color: '#0F766E',
    lineHeight: 18,
    fontWeight: '500',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCENT,
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  addButtonDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
  },
  addButtonIcon: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
});
