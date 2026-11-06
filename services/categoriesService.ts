import { DatabaseService } from '@/lib/dataBase/databaseService';
import { Category } from '@/types';
import { configService } from './configService';

const groupId = configService.getGroupId();
const categoryService = new DatabaseService<Category>('categories', groupId, true);

export async function getCategories(): Promise<Category[]> {
  // console.log("hola: " + (await categoryService.getAll('id', true)));
  return categoryService.getAll('id', true);
}

// Get category by ID
export async function getCategoryById(id: number): Promise<Category | null> {
  return categoryService.getByField('id', id);
}

// Create a new category
export async function createCategory(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<Category> {
  return categoryService.create(category);
}

// Update a category
export async function updateCategory(id: number, updates: Partial<Omit<Category, 'id'>>): Promise<Category | null> {
  return categoryService.update('id', id, updates);
}

// Delete a category
export async function deleteCategory(id: number): Promise<boolean> {
  return categoryService.delete('id', id);
}

