export function mapKeys(obj: object, mapping: object) {
  const newObj = {};

  Object.entries(mapping).forEach(([key, value]) => {
    newObj[value] = obj?.[key] ?? '';
  });

  return newObj;
}

export function populateKeys(obj: object, listKeys: string[]) {
  const newObj = {};

  listKeys.forEach((key) => {
    newObj[key] = obj?.[key] ?? '';
  });

  return newObj;
}
