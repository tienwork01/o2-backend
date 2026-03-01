import { faker } from '@faker-js/faker';
import { CategoryType, Prisma } from "@prisma/client";

export async function getCategoryIds(
  prisma: any,
  categoryType: CategoryType): Promise<number[]> {
  return (await prisma.findMany({
    select: {
      id: true,
    },
    where: {
      categoryType,
    }
  })).map((item: { id: number }) => item.id);
}

export async function getCategories(
  prisma: any,
  categoryType: CategoryType) {
  return (await prisma.findMany({
    where: {
      categoryType,
    }
  }));
}

export function randomValidId(ids: number[]) {
  if (ids.length === 0) {
    throw new Error("Array 'ids' must not be empty");
  }
  return ids[faker.number.int({ min: 0, max: ids.length - 1 })];
}

export function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}
