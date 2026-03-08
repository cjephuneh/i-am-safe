import { format, isToday, isYesterday, subHours, differenceInSeconds } from 'date-fns';

/**
 * Format a date for display
 */
export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (isToday(d)) {
    return `Today at ${format(d, 'h:mm a')}`;
  }
  
  if (isYesterday(d)) {
    return `Yesterday at ${format(d, 'h:mm a')}`;
  }
  
  return format(d, 'MMM dd, yyyy h:mm a');
};

/**
 * Format phone number to Kenyan format (+254...)
 */
export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-numeric characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Handle different formats
  if (cleaned.startsWith('254')) {
    return `+${cleaned}`;
  }
  
  if (cleaned.startsWith('0')) {
    return `+254${cleaned.substring(1)}`;
  }
  
  if (cleaned.length === 9) {
    return `+254${cleaned}`;
  }
  
  return `+${cleaned}`;
};

/**
 * Validate Kenyan phone number
 */
export const isValidKenyanPhone = (phone: string): boolean => {
  const cleaned = phone.replace(/\D/g, '');
  
  // Check for valid Kenyan phone formats
  // Starting with 254 or 0 followed by 9 digits
  const regex = /^(254|0)?[17]\d{8}$/;
  return regex.test(cleaned);
};

/**
 * Calculate time remaining until next check-in
 */
export const getTimeRemaining = (nextCheckIn: Date): string => {
  const now = new Date();
  const diff = differenceInSeconds(nextCheckIn, now);
  
  if (diff <= 0) {
    return 'Due now!';
  }
  
  const hours = Math.floor(diff / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;
  
  if (hours > 0) {
    return `${hours}h ${minutes}m ${seconds}s`;
  }
  
  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  
  return `${seconds}s`;
};

/**
 * Get check-in status based on last check-in time and frequency
 */
export const getCheckInStatus = (
  lastCheckIn: Date | null,
  frequencyHours: number
): 'checked_in' | 'due_soon' | 'overdue' => {
  if (!lastCheckIn) {
    return 'overdue';
  }
  
  const now = new Date();
  const nextCheckInDue = subHours(lastCheckIn, -frequencyHours);
  const warningThreshold = subHours(nextCheckInDue, -2); // 2 hours before due
  
  if (now >= nextCheckInDue) {
    return 'overdue';
  }
  
  if (now >= warningThreshold) {
    return 'due_soon';
  }
  
  return 'checked_in';
};

/**
 * Calculate next check-in due date
 */
export const calculateNextCheckIn = (
  lastCheckIn: Date,
  frequencyHours: number
): Date => {
  return new Date(lastCheckIn.getTime() + (frequencyHours * 60 * 60 * 1000));
};

/**
 * Group check-ins by date for history view
 */
export const groupCheckInsByDate = (checkIns: any[]) => {
  const grouped: { [key: string]: any[] } = {};
  
  checkIns.forEach((checkIn) => {
    const dateKey = format(new Date(checkIn.timestamp), 'yyyy-MM-dd');
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(checkIn);
  });
  
  return Object.entries(grouped).map(([date, checkIns]) => ({
    date,
    check_ins: checkIns,
    status: checkIns.every(c => c.status === 'completed') 
      ? 'success' as const
      : checkIns.some(c => c.status === 'missed')
        ? 'danger' as const
        : 'warning' as const,
  }));
};

/**
 * Format distance in kilometers
 */
export const formatDistance = (lat1: number, lng1: number, lat2: number, lng2: number): string => {
  const R = 6371; // Earth's radius in km
  const dLat = deg2rad(lat2 - lat1);
  const dLng = deg2rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  }
  
  return `${distance.toFixed(1)}km`;
};

const deg2rad = (deg: number): number => {
  return deg * (Math.PI / 180);
};

/**
 * Generate Google Maps link
 */
export const getGoogleMapsLink = (lat: number, lng: number): string => {
  return `https://www.google.com/maps?q=${lat},${lng}`;
};

/**
 * Format currency in KES
 */
export const formatCurrency = (amount: number): string => {
  return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2 })}`;
};

/**
 * Truncate text with ellipsis
 */
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};
