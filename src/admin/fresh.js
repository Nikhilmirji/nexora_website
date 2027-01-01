import { newId } from './api';

/** New ids for a copied event or post, so the two never share a section. */
export function fresh(node) {
  if (Array.isArray(node)) return node.map(fresh);
  if (!node || typeof node !== 'object') return node;
  const copy = Object.fromEntries(Object.entries(node).map(([key, value]) => [key, fresh(value)]));
  // Uploaded files keep their id: it is the address of the file.
  if (copy.id && !copy.ext) copy.id = newId();
  return copy;
}

export const toSlug = (name) => name.trim().toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 80);

/** The same while typing: a dash at the end may still get a letter after it. */
export const typedSlug = (value) => value.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');

/** An address nobody uses yet: "name", then "name-2", "name-3". */
export function freeSlug(wanted, taken) {
  let slug = wanted;
  for (let n = 2; taken.includes(slug); n++) slug = `${wanted}-${n}`;
  return slug;
}
