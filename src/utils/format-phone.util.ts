export const formatPhoneNumberToSendSMS = (phoneNumber: string): string | null => {
  if (typeof phoneNumber !== 'string') {
    return null;
  }

  const cleanedNumber = phoneNumber.trim().replace(/\s+/g, '');

  if (!/^\d+$/.test(cleanedNumber)) {
    return null;
  }

  const normalizedNumber = cleanedNumber.replace(/^0+/, '');

  return `84${normalizedNumber}`;
};
