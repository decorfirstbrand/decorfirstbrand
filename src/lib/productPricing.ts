export function getLowestPriceSize<T extends { price: number }>(sizes?: T[] | null): T | undefined {
  if (!sizes?.length) return undefined;
  return sizes.reduce((lowest, size) => (size.price < lowest.price ? size : lowest));
}
