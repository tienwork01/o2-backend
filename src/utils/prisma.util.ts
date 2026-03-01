import { Prisma, PrismaClient } from '@prisma/client';
import { DefaultArgs } from '@prisma/client/runtime/library';

type ConvertTupleTypes<T extends unknown[], ConvertTo> = T extends [
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  infer _, // eslint-disable-line no-unused-vars
  ...infer Rest,
]
  ? [ConvertTo, ...ConvertTupleTypes<Rest, ConvertTo>]
  : [];

// eslint-disable-next-line @typescript-eslint/no-unused-vars
type FieldsType<T extends unknown[]> = T extends [infer _, ...infer Rest] // eslint-disable-line no-unused-vars
  ? ConvertTupleTypes<Rest, string>
  : [];

export function updateMultiLineQuantity<T extends unknown[]>(
  prisma: Omit<PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>, '$transaction' | '$connect' | '$disconnect' | '$on' | '$use' | '$extends'>,
  tableName: string,
  field: string,
  conditionFields: FieldsType<T>,
  operation: '+' | '-',
  values: T[], // start value 'field', end value 'conditionFields'
) {
  const setSql = `"${field}" = "tb"."${field}" ${operation} "t"."${field}"`;
  const fieldsSql = [...conditionFields, field].map((f) => `"${f}"`).join(', ');

  let paramIndex = 0;
  const valuesSql = values
    .map((row) => `(${row.map(() => {
      paramIndex += 1;
      return `$${paramIndex}`;
    })})`)
    .join(',');

  const whereSql = conditionFields
    .map((f) => `"tb"."${f}" = "t"."${f}"`)
    .join(' AND ');

  const sql = `UPDATE "${tableName}" as tb SET ${setSql} FROM (VALUES ${valuesSql}) AS t(${fieldsSql}) WHERE ${whereSql}`;

  return prisma.$executeRawUnsafe(sql, ...values.flat());
}

export function updateMultiLineValue<T extends unknown[]>(
  prisma: Omit<PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>, '$transaction' | '$connect' | '$disconnect' | '$on' | '$use' | '$extends'>,
  tableName: string,
  field: string,
  conditionFields: FieldsType<T>,
  values: T[],
  enumFields?: string[],
) {
  const setSql = `"${field}" = "t"."${field}"`;
  const fieldsSql = [...conditionFields, field]
    .map((f) => `"${f}"`)
    .join(', ');

  let paramIndex = 0;
  const valuesSql = values
    .map((row) => `(${row.map(() => {
      paramIndex += 1;
      return `$${paramIndex}`;
    })})`)
    .join(',');

  const whereSql = conditionFields
    .map((f) => (
      enumFields?.includes(f)
        ? `"tb"."${f}"::text = "t"."${f}"::text`
        : `"tb"."${f}" = "t"."${f}"`
    ))
    .join(' AND ');

  const sql = `UPDATE "${tableName}" as tb SET ${setSql} FROM (VALUES ${valuesSql}) AS t(${fieldsSql}) WHERE ${whereSql}`;

  return prisma.$executeRawUnsafe(sql, ...values.flat());
}

export function updateMultiLineValues<T extends unknown[]>(
  prisma: Omit<PrismaClient<Prisma.PrismaClientOptions, never, DefaultArgs>, '$transaction' | '$connect' | '$disconnect' | '$on' | '$use' | '$extends'>,
  tableName: string,
  fields: string[],
  conditionFields: string[],
  values: T[],
  enumFields?: string[],
) {
  const setSql = fields
    .map((field) => `"${field}" = "t"."${field}"`)
    .join(', ');

  const fieldsSql = [...conditionFields, ...fields]
    .map((f) => `"${f}"`)
    .join(', ');

  let paramIndex = 0;
  const valuesSql = values
    .map((row) => `(${row.map(() => {
      paramIndex += 1;
      return `$${paramIndex}`;
    })})`)
    .join(',');

  const whereSql = conditionFields
    .map((f) => (
      enumFields?.includes(f)
        ? `"tb"."${f}"::text = "t"."${f}"::text`
        : `"tb"."${f}" = "t"."${f}"`
    ))
    .join(' AND ');

  const sql = `UPDATE "${tableName}" as tb SET ${setSql} FROM (VALUES ${valuesSql}) AS t(${fieldsSql}) WHERE ${whereSql}`;

  return prisma.$executeRawUnsafe(sql, ...values.flat());
}

// exposes a function to exclude keys from an object
export function exclude<T, Key extends keyof T>(
  entity: T | null | undefined,
  keys: Key[],
): Omit<T, Key> {
  if (!entity) {
    return {} as Omit<T, Key>;
  }

  return Object.fromEntries(
    Object.entries(entity).filter(([key]) => !keys.includes(key as Key)),
  ) as Omit<T, Key>;
}
