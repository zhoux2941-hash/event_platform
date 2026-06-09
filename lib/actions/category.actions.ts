"use server"

import { CreateCategoryParams } from "@/types"
import { handleError } from "../utils"
import { connectToDatabase } from "../database"
import Category from "../database/models/category.model"

export const createCategory = async ({ categoryName }: CreateCategoryParams) => {
  try {
    await connectToDatabase();

    const trimmed = categoryName.trim();
    if (!trimmed) throw new Error('Category name is required');

    // Case-insensitive exact match to prevent duplicates like "Art" vs "art"
    const existing = await Category.findOne({
      name: { $regex: `^${trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });

    if (existing) return JSON.parse(JSON.stringify(existing));

    const newCategory = await Category.create({ name: trimmed });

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