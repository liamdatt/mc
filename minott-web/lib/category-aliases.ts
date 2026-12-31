/**
 * Category slugs that no longer exist, mapped to the category that took over
 * their products (the old twelve-category catalog, plus the pre-June names).
 * Only consulted when no category has the slug, so an admin can reuse one.
 */
export const CATEGORY_ALIASES: Record<string, string> = {
  "floor-maintenance": "cleaning-tools",
  "facility-care": "cleaning-tools",
  "food-service-supplies": "paper",
  "industrial-and-household-chemicals": "chemicals",
  "janitorial-equipment-and-supplies": "cleaning-tools",
  "personal-protection-equipment-ppe": "safety",
  "paper-products": "paper",
};
