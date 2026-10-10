import { supabase } from '@/lib/dataBase/supabaseClient';

interface BaseEntity {
  id: number;
}

export class DatabaseService<T> {
  private tableName: string;
  private groupId: number;
  private hasGroupId: boolean; // 👈 Nuevo

  constructor(tableName: string, groupId: number = 1, hasGroupId: boolean = false) { // valor por defecto 1
    this.tableName = tableName;
    this.groupId = groupId;
    this.hasGroupId = hasGroupId;
  }

  // Obtener todos los registros con orden opcional
  async getAll(orderBy: keyof T & string = 'id' as keyof T & string, ascending = true): Promise<T[]> {
    let query = supabase
      .from(this.tableName)
      .select('*')
      .eq('state', true);

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    const { data, error } = await query.order(orderBy, { ascending });

    if (error) {
      console.error(`Error en getAll de la tabla ${this.tableName}:`, error.message);
      throw error;
    }
    return data as T[];
  }

  async getByDateRange(
    startDate: string,
    endDate: string,
    dateColumn: keyof T & string,
    orderBy: keyof T & string = 'id' as keyof T & string,
    ascending = false
  ): Promise<T[]> {

    let query = supabase
      .from(this.tableName)
      .select('*')
      .eq('state', true);

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    query = query.gte(
      dateColumn,
      `${startDate}T00:00:00`
    );

    const nextDay = new Date(`${endDate}T00:00:00`);
    nextDay.setDate(nextDay.getDate() + 1);

    query = query.lt(
      dateColumn,
      nextDay.toISOString()
    );

    const { data, error } = await query.order(
      orderBy,
      { ascending }
    );

    if (error) {
      console.error(
        `Error en getByDateRange de la tabla ${this.tableName}:`,
        error.message
      );

      throw error;
    }

    return (data ?? []) as T[];
  }

  async getByField(column: keyof T, value: any): Promise<T | null> {
    let query = supabase
      .from(this.tableName)
      .select('*')
      .eq(column as string, value);

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    const { data, error } = await query.single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      console.error(`Error en getByField en ${this.tableName}:`, error.message);
      throw error;
    }
    return data as T;
  }

  async create(item: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T> {
    const itemToInsert = this.hasGroupId ? { ...item, groupId: this.groupId } : item;

    const { data, error } = await supabase
      .from(this.tableName)
      .insert([itemToInsert] as any)
      .select()
      .single();

    if (error) {
      console.error(`Error en create de la tabla ${this.tableName}:`, error.message);
      throw error;
    }
    return data as T;
  }

  async update(column: keyof T, value: any, updates: Partial<Omit<T, 'id'>>): Promise<T | null> {
    let query = supabase
      .from(this.tableName)
      .update(updates as any)
      .eq(column as string, value);

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    const { data, error } = await query.select().single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      console.error(`Error en update de la tabla ${this.tableName}:`, error.message);
      throw error;
    }
    return data as T;
  }

  // Eliminar un registro buscando por una columna
  async delete(column: keyof T, value: any): Promise<boolean> {
    let query = supabase
      .from(this.tableName)
      .delete()
      .eq(column as string, value);

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    const { error } = await query;

    if (error) {
      console.error(`Error en delete de la tabla ${this.tableName}:`, error.message);
      return false;
    }
    return true;
  }

  /**
 * Busca registros que contengan el texto indicado en una columna específica.
 * Usa ILIKE (case-insensitive) y retorna múltiples filas.
 */
  async searchByField(
    column: keyof T & string,
    searchTerm: string,
    orderBy: keyof T & string = 'id' as keyof T & string,
    ascending = true
  ): Promise<T[]> {
    let query = supabase
      .from(this.tableName)
      .select('*')
      .eq('state', true)
      .ilike(column, `%${searchTerm}%`);  // 👈 ILIKE case-insensitive

    if (this.hasGroupId) {
      query = query.eq('groupId', this.groupId);
    }

    const { data, error } = await query.order(orderBy, { ascending });

    if (error) {
      console.error(`Error en searchByField en ${this.tableName}:`, error.message);
      throw error;
    }

    return (data ?? []) as T[];
  }
}

export async function uploadProductImage(file: File): Promise<string | null> {
  try {
    // 1. Generamos un nombre único para el archivo para evitar que un usuario pise la foto de otro
    // Ejemplo: "1718234912345-mi-almuerzo.jpg"
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
    const filePath = `products/${fileName}`; // Se guardará dentro de una carpeta 'products' en el bucket

    // 2. Subimos el archivo binario directamente al Storage de Supabase
    const { data, error } = await supabase.storage
      .from('product-images') // El nombre del bucket que creaste
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false // false evita que se sobreescriban archivos existentes
      });

    if (error) throw error;

    // 3. Obtenemos la URL pública para poder visualizarla en las etiquetas <img src="..." />
    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    // Retorna la URL completa: https://hvpizqrjxpjhrywkdwjk.supabase.co/storage/v1/object/public/product-images/products/1718234912345-abc.jpg
    return publicUrlData.publicUrl;

  } catch (error) {
    console.error('Error al subir la imagen:', error);
    return null;
  }
}

export async function uploadImageToSupabase(
  base64String: string,
  folder: string = 'products',
  fileName?: string
): Promise<string> {
  // Convertir base64 a Blob
  const base64Data = base64String.split(',')[1];
  const mimeType = base64String.match(/data:(image\/\w+);/)?.[1] || 'image/jpeg';
  const blob = Buffer.from(base64Data, 'base64');

  // Generar nombre único si no se proporciona
  const finalFileName = fileName || `${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${mimeType.split('/')[1]}`;
  const filePath = `${folder}/${finalFileName}`;

  const { data, error } = await supabase.storage
    .from('product-images') // Reemplaza con el nombre de tu bucket
    .upload(filePath, blob, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: true,
    });

  if (error) {
    throw new Error(`Error al subir imagen: ${error.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from('product-images')
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}

