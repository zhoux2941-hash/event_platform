'use server'

import { CreateCategoryParams } from "@/types"
import { handleError } from "../utils"
import { connectToDatabase } from "../database"
import Category from "../database/models/category.model"

/**
 * Derive a URL-safe, lowercase slug from a category display name.
 * Example: "AI & ML Conference" → "ai-ml-conference"
 */
export function toSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    // Replace any non-alphanumeric / non-hyphen character with a hyphen
    .replace(/[^a-z0-9-]+/g, '-')
    // Collapse consecutive hyphens
    .replace(/-+/g, '-')
    // Strip leading / trailing hyphens
    .replace(/^-|-$/g, '')
}

export const createCategory = async ({ categoryName }: CreateCategoryParams) => {
  try {
    await connectToDatabase();

    const trimmedName = categoryName.trim();
    if (!trimmedName) {
      throw new Error('Category name cannot be empty');
    }

    // Case-insensitive duplicate check — return the existing category instead of throwing.
    const existing = await Category.findOne({
      name: { $regex: `^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (existing) {
      return JSON.parse(JSON.stringify(existing));
    }

    // Generate a stable slug; handle collisions by appending a numeric suffix.
    let slug = toSlug(trimmedName);
    let suffix = 1;
    while (await Category.findOne({ slug })) {
      slug = `${toSlug(trimmedName)}-${suffix}`;
      suffix++;
    }

    const newCategory = await Category.create({ name: trimmedName, slug });

    return JSON.parse(JSON.stringify(newCategory));
  } catch (error) {
    handleError(error)
  }
}

export const getAllCategories = async () => {
  try {
    await connectToDatabase();

    const categories = await Category.find().sort({ name: 1 });

    return JSON.parse(JSON.stringify(categories));
  } catch (error) {
    handleError(error)
  }
}
