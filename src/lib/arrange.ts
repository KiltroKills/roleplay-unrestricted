/** Puts what is listed in its order. What is not listed yet comes first, in the order it had. */
export function arrangeBy<T extends { id: string }>(items: T[], order: string[] | undefined): T[] {
  if (!order) return items;
  const at = new Map(order.map((id, i) => [id, i]));
  return [...items].sort((a, b) => (at.get(a.id) ?? -1) - (at.get(b.id) ?? -1));
}

/** Puts some of a list in a new order. They share out the places they had, so the rest stays where it is. */
export function mergeOrder<T>(all: T[], some: T[]): T[] {
  const moving = new Set(some);
  let at = 0;
  return all.map((id) => (moving.has(id) ? some[at++] : id));
}

/** The same for the items themselves, by their ids. An id that is not among them is left out. */
export function arrangeSome<T extends { id: string }>(all: T[], order: string[]): T[] {
  const byId = new Map(all.map((item) => [item.id, item]));
  return mergeOrder(all, order.flatMap((id) => byId.get(id) ?? []));
}

export const pinnedFirst = <T extends { pinned?: boolean }>(items: T[]): T[] => [
  ...items.filter((item) => item.pinned),
  ...items.filter((item) => !item.pinned),
];

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
