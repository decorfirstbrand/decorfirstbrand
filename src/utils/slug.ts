/**
 * Generate a SEO-friendly slug from a string
 * @param text - The text to convert to a slug
 * @returns A SEO-friendly slug
 */
export function generateSlug(text: string): string {
  return text
    .toLowerCase() // Convert to lowercase
    .trim() // Remove whitespace from both ends
    .replace(/[^a-z0-9\s-]/g, '') // Remove non-alphanumeric characters except spaces and hyphens
    .replace(/[\s-]+/g, '-') // Replace spaces and multiple hyphens with a single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading and trailing hyphens
}

/**
 * Generate a slug with ID appended for uniqueness
 * @param text - The text to convert to a slug
 * @param id - The ID to append to the slug (MongoDB ObjectId)
 * @returns A unique SEO-friendly slug
 */
export function generateUniqueSlug(text: string, id: string): string {
  const baseSlug = generateSlug(text);
  // For MongoDB ObjectIds, we use the full 24-character ID
  // If for some reason the ID is not 24 characters, we use it as is
  return `${baseSlug}-${id}`;
}