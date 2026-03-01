export const formatShiftTime = (shiftTime: Date) => `${shiftTime.getHours().toString().padStart(2, '0')}:${shiftTime.getMinutes().toString().padStart(2, '0')}`;
