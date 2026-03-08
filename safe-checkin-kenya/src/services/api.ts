import { supabase } from './supabase';
import type { User, CheckIn, EmergencyContact, Alert, Feedback } from '../types';

/**
 * User Profile Service
 */
export const userService = {
  // Get user profile
  async getProfile(userId: string) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update user profile
  async updateProfile(userId: string, updates: Partial<User>) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update check-in frequency (premium feature)
  async updateCheckInFrequency(userId: string, hours: number) {
    return this.updateProfile(userId, { check_in_frequency_hours: hours });
  },

  // Upsert profile (e.g. at registration) so name/phone are stored in DB.
  async upsertProfile(userId: string, profile: Partial<User>) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .upsert({ id: userId, ...profile }, { onConflict: 'id' })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};

/**
 * Check-in Service
 */
export const checkInService = {
  // Create a new check-in
  async createCheckIn(
    userId: string,
    status: 'completed' | 'late' = 'completed',
    location?: { latitude: number; longitude: number }
  ) {
    try {
      const { data, error } = await supabase
        .from('check_ins')
        .insert({
          user_id: userId,
          status,
          location_lat: location?.latitude,
          location_lng: location?.longitude,
        })
        .select()
        .single();

      if (error) throw error;

      // Update user's last check-in time
      await userService.updateProfile(userId, {
        last_check_in: new Date().toISOString(),
        missed_checkins_count: 0,
      });

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get user's check-ins
  async getCheckIns(userId: string, limit: number = 30) {
    try {
      const { data, error } = await supabase
        .from('check_ins')
        .select('*')
        .eq('user_id', userId)
        .order('timestamp', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get check-ins by date range
  async getCheckInsByDateRange(
    userId: string,
    startDate: Date,
    endDate: Date
  ) {
    try {
      const { data, error } = await supabase
        .from('check_ins')
        .select('*')
        .eq('user_id', userId)
        .gte('timestamp', startDate.toISOString())
        .lte('timestamp', endDate.toISOString())
        .order('timestamp', { ascending: false });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};

/**
 * Emergency Contacts Service
 */
export const emergencyContactsService = {
  // Get all emergency contacts for a user
  async getContacts(userId: string) {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', userId)
        .order('contact_order', { ascending: true });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Add a new emergency contact
  async addContact(
    userId: string,
    name: string,
    phone: string,
    order?: number
  ) {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .insert({
          user_id: userId,
          name,
          phone,
          contact_order: order || 1,
        })
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Update an emergency contact
  async updateContact(
    contactId: string,
    updates: Partial<EmergencyContact>
  ) {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .update(updates)
        .eq('id', contactId)
        .select()
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Delete an emergency contact
  async deleteContact(contactId: string) {
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', contactId);

      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  },

  // Get contact count (for free vs premium limits)
  async getContactCount(userId: string) {
    const { data } = await this.getContacts(userId);
    return data?.length || 0;
  },
};

/**
 * Alert Service
 */
export const alertService = {
  // Send panic alert
  async sendPanicAlert(
    userId: string,
    message: string,
    recipients: EmergencyContact[],
    location?: { latitude: number; longitude: number }
  ) {
    try {
      const { data, error } = await supabase
        .from('alerts')
        .insert({
          user_id: userId,
          alert_type: 'panic',
          message,
          recipients: recipients.map((c) => ({ name: c.name, phone: c.phone })),
          location_lat: location?.latitude,
          location_lng: location?.longitude,
          delivery_status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;

      // In production, this would trigger an Edge Function to send SMS
      // For now, we'll just log it
      console.log('Panic alert created:', data);

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Get user's alerts
  async getAlerts(userId: string, limit: number = 50) {
    try {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .eq('user_id', userId)
        .order('sent_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};

/**
 * Feedback Service — store user feedback in DB
 */
export const feedbackService = {
  async submitFeedback(userId: string, message: string): Promise<{ data: Feedback | null; error: unknown }> {
    try {
      const trimmed = message.trim();
      if (!trimmed) {
        return { data: null, error: new Error('Message is required') };
      }
      // Insert without .select() so anon does not need SELECT permission (RLS can block reads)
      const { error } = await supabase
        .from('feedback')
        .insert({ user_id: userId, message: trimmed });

      if (error) throw error;
      return { data: { id: '', user_id: userId, message: trimmed, created_at: new Date().toISOString() }, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};
