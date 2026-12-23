/**
 * Normalizes phone numbers to a standard 10-digit format
 * Handles various Indian phone number formats:
 * - 10-digit numbers (e.g., 9876543210)
 * - Numbers with 0 prefix (e.g., 09876543210)
 * - Numbers with +91 prefix (e.g., +919876543210)
 * 
 * @param phoneNumber - The phone number to normalize
 * @returns Normalized 10-digit phone number or null if invalid
 */
export function normalizePhoneNumber(phoneNumber: string): string | null {
  if (!phoneNumber) return null;
  
  // Remove all non-digit characters
  const digitsOnly = phoneNumber.replace(/\D/g, '');
  
  // Handle different formats
  if (digitsOnly.length === 10) {
    // Already in 10-digit format
    return digitsOnly;
  } else if (digitsOnly.length === 11 && digitsOnly.startsWith('0')) {
    // Remove leading 0
    return digitsOnly.substring(1);
  } else if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
    // Remove 91 prefix
    return digitsOnly.substring(2);
  } else if (digitsOnly.length === 13 && digitsOnly.startsWith('091')) {
    // Remove 091 prefix
    return digitsOnly.substring(3);
  } else if (digitsOnly.length === 14 && digitsOnly.startsWith('0091')) {
    // Remove 0091 prefix
    return digitsOnly.substring(4);
  }
  
  // If none of the above patterns match, return null (invalid format)
  return null;
}