import moment, { MomentInput } from 'moment-timezone';
import { COMMON_CONSTANT, Errors, ListNeededMaskFields } from '@n-constants';
import { BaseException } from '../filter-exceptions';

export function isNotEmptyStr(s: string) {
  return s && s !== '';
}

export const isValidTimeFormat = (time: string): boolean => moment(time, ['HH:mm', 'HH:mm:ss'], true).isValid();

export function parseToISODate(dateString: string, type?: 'from' | 'to'): Date | null {
  if (!dateString) {
    return null;
  }

  // Check if dateString is a valid time format
  if (isValidTimeFormat(dateString)) {
    return moment(dateString, ['HH:mm', 'HH:mm:ss']).toDate();
  }

  // Check if dateString contains time zone
  if (dateString.includes('+') || dateString.includes('-')) {
    const localMoment = moment.parseZone(dateString);
    if (localMoment.isValid()) {
      return adjustDateByType(localMoment, type);
    }
  }

  // Check if dateString is of the form DD-MM-YYYY or DD/MM/YYYY
  const dateFormats = ['DD-MM-YYYY', 'DD/MM/YYYY'];
  // eslint-disable-next-line no-restricted-syntax
  for (const format of dateFormats) {
    const parsedDate = moment(dateString, format, true);
    if (parsedDate.isValid()) {
      return adjustDateByType(parsedDate, type);
    }
  }

  // If it doesn't match any format, try parsing as an ISO date
  const isoDate = moment(dateString);
  if (isoDate.isValid()) {
    return adjustDateByType(isoDate, type);
  }

  // If all of the above cases do not match, throw an exception
  throw new BaseException(Errors.INVALID_INPUT);
}

function adjustDateByType(date: moment.Moment, type?: 'from' | 'to'): Date {
  if (type === 'from') {
    return date.startOf('day').toDate();
  }
  if (type === 'to') {
    return date.endOf('day').toDate();
  }
  return date.toDate();
}

export function makePaginationResponse(
  data: any,
  page: number,
  pageSize: number,
  total: number,
) {
  if (pageSize) {
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;

    return {
      page: page || COMMON_CONSTANT.DEFAULT_PAGE,
      pageSize: limit,
      totalPage: Math.ceil(total / limit),
      total,
      data,
    };
  }
  return {
    page: COMMON_CONSTANT.DEFAULT_PAGE,
    pageSize: 0,
    totalPage: 1,
    total,
    data,
  };
}

export const allRecordsCondition = {
  OR: [
    { isActive: true },
    { isActive: false },
  ],
};

export function isDateRangeOverlapping(startDate1: MomentInput, endDate1: MomentInput, startDate2: MomentInput, endDate2: MomentInput): boolean {
  return !(
    moment(endDate1).isBefore(startDate2) ||
    moment(startDate1).isAfter(endDate2)
  );
}

export function maskString(
  hashCharacter: string,
  endingWith: number,
  originString: string,
  startWith?: number,
) {
  return startWith
    ? originString.slice(0, startWith) +
    originString
      .slice(startWith, -endingWith)
      .replace(/./g, hashCharacter) +
    originString.slice(-endingWith)
    : originString.slice(0, -endingWith).replace(/./g, hashCharacter) +
    originString.slice(-endingWith);
}

export function transformBoolean(value: string) {
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return value;
}

export function transformObject(obj: any, type: 'request' | 'response') {
  try {
    if (!obj || typeof obj !== 'object') {
      return obj;
    }
    Object.keys(obj).forEach((key) => {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        if (ListNeededMaskFields.COMPLETE.includes(key)) {
          if (type === 'request') {
            obj[key] = '********';
          } else {
            delete obj[key];
          }
        } else if (ListNeededMaskFields.SEMI.includes(key) && obj[key]) {
          const { length } = obj[key].toString();
          if (length > 8) {
            obj[key] = maskString('*', 3, obj[key], 3);
          } else if (length > 3) {
            obj[key] = maskString('*', 0, obj[key], 0);
          } else {
            obj[key] = '*'.repeat(length);
          }
        } else {
          obj[key] = transformObject(obj[key], type);
        }
      }
    });
    return obj;
  } catch (error) {
    return obj;
  }
}

export const convertIsoToSKU = (prefix: string, isoTimestamp: string): string => {
  // Remove non-numeric characters and dot
  const cleanedTimestamp: string = isoTimestamp.replace(/[^0-9]/g, '');
  // Extract year, month, day, hour, minute, second, and millisecond
  const year: string = cleanedTimestamp.substring(2, 4);
  const month: string = cleanedTimestamp.substring(4, 6);
  const day: string = cleanedTimestamp.substring(6, 8);
  const hour: string = cleanedTimestamp.substring(8, 10);
  const minute: string = cleanedTimestamp.substring(10, 12);
  const second: string = cleanedTimestamp.substring(12, 14);
  const milliseconds: string = cleanedTimestamp.substring(14);

  // Create a new timestamp string in the desired format
  const customTimestamp: string = `${prefix}${year}${month}${day}${hour}${minute}${second}${milliseconds}`;

  return customTimestamp;
};

export const generateCode = (prefix: string): string => {
  const code = prefix + moment().format('YYMMDDHHmmssSSS');

  return code;
};

export function getDatesBetween(startDate: Date, endDate: Date) {
  const vietnamTimeZone = 'Asia/Ho_Chi_Minh';
  const dates: string[] = [];
  let currentDate = moment(startDate);
  const endMoment = moment(endDate);

  while (currentDate.isSameOrBefore(endMoment)) {
    const formattedDate = moment.tz(currentDate, vietnamTimeZone).format('DD/MM/YYYY');
    dates.push(formattedDate);
    currentDate = currentDate.add(1, 'day');
  }
  // return array of date strings formatted in DD/MM/YYYY
  return dates;
}

export function formatDate(date: Date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are zero-based
  const year = date.getFullYear();

  return `${day}/${month}/${year}`;
}

export function humanizeNumber(
  num?: number,
  notation: 'standard' | 'compact' = 'standard',
  options?: Intl.NumberFormatOptions,
) {
  return !Number.isNaN(num) && num !== undefined
    ? Intl.NumberFormat(undefined, {
      notation,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
      ...options,
    }).format(num)
    : undefined;
}

// Hàm helper để giới hạn kích thước đối tượng
export const safeStringify = (obj, maxLength = 10000) => {
  try {
    const str = JSON.stringify(obj);
    return str.length > maxLength ? `${str.substring(0, maxLength)}...[truncated]` : str;
  } catch (error) {
    return '[Cannot stringify object]';
  }
};

export const chunkArray = <T>(array: T[], size: number): T[][] => {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
};

export const isJsonString = (str: string) => {
  try {
    JSON.parse(str);
    return true;
  } catch (error) {
    return false;
  }
};

export const formatUuid = (uuid: string): string => {
  if (!uuid) return '';
  if (uuid.includes('-')) return uuid; // Đã có gạch ngang rồi thì trả về luôn

  return uuid.replace(
    /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,
    '$1-$2-$3-$4-$5'
  );
}

export const hashString = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Convert text to HTML entities for searching in HTML content
 * Converts: &, <, >, ", '
 */
export const convertToHtmlEntities = (text: string): string => {
  if (!text) return text;
  return text
    .replace(/&/g, '&amp;') // & → &amp;
    .replace(/</g, '&lt;') // < → &lt;
    .replace(/>/g, '&gt;') // > → &gt;
    .replace(/"/g, '&quot;') // " → &quot;
    .replace(/'/g, '&#39;'); // ' → &#39;
};
