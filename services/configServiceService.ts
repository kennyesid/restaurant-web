// services/configServiceService.ts
import { supabase } from '@/lib/dataBase/supabaseClient';
import { ConfigDataType, ConfigService, ParsedConfig } from '@/types';

const TABLE = 'config_service';

// ========================================================
// HELPERS
// ========================================================

/**
 * Convierte el string `value` al tipo correcto según `dataType`.
 */
function parseValue(value: string | null, dataType?: ConfigDataType): any {
    if (value === null) return null;

    switch (dataType) {
        case 'number':
            return Number(value);
        case 'boolean':
            return value === 'true';
        case 'json':
            try {
                return JSON.parse(value);
            } catch {
                return null;
            }
        case 'string':
        default:
            return value;
    }
}

/**
 * Serializa cualquier valor a string para almacenarlo en la BD.
 */
function serializeValue(value: any, dataType: ConfigDataType): string | null {
    if (value === null || value === undefined) return null;

    switch (dataType) {
        case 'json':
            return JSON.stringify(value);
        case 'boolean':
            return String(Boolean(value));
        case 'number':
            return String(Number(value));
        case 'string':
        default:
            return String(value);
    }
}

// ========================================================
// CONFIG SERVICE - LECTURA
// ========================================================

/**
 * Obtiene TODOS los settings activos de un usuario.
 * Si `includeGlobal = true`, también trae los globales (userId = 0)
 * para usar como fallback.
 */
export async function getUserConfig(
    userId: number,
    includeGlobal: boolean = true
): Promise<ConfigService[]> {
    const userIds = includeGlobal ? [userId, 0] : [userId];

    const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .in('userId', userIds)
        .eq('state', true)
        .order('key', { ascending: true });

    if (error) {
        console.error('Error al obtener la configuración del usuario:', error.message);
        throw error;
    }

    return (data || []) as ConfigService[];
}

/**
 * Obtiene TODOS los settings de un usuario y los devuelve
 * ya parseados en un objeto plano `{ key: value }`.
 *
 * Lógica de merge: si existe la key para el usuario, prevalece sobre
 * el valor global (userId = 0).
 */
export async function getUserConfigParsed(
    userId: number
): Promise<ParsedConfig> {
    const rows = await getUserConfig(userId, true);

    // Primero cargar los globales, luego sobreescribir con los del usuario
    const result: ParsedConfig = {};

    // 1) Globales primero
    rows
        .filter((r) => r.userId === 0)
        .forEach((r) => {
            result[r.key] = parseValue(r.value, r.dataType);
        });

    // 2) Del usuario (sobrescriben)
    rows
        .filter((r) => r.userId === userId)
        .forEach((r) => {
            result[r.key] = parseValue(r.value, r.dataType);
        });

    return result;
}

/**
 * Obtiene UN setting específico de un usuario.
 * Si no existe para el usuario, intenta con el global (userId = 0).
 */
export async function getConfigByKey(
    userId: number,
    key: string
): Promise<ConfigService | null> {
    // 1. Buscar del usuario
    const { data: userConfig, error: userError } = await supabase
        .from(TABLE)
        .select('*')
        .eq('userId', userId)
        .eq('key', key)
        .eq('state', true)
        .maybeSingle();

    if (userError) {
        console.error(`Error al obtener config [${key}]:`, userError.message);
        throw userError;
    }

    if (userConfig) return userConfig as ConfigService;

    // 2. Fallback al global
    const { data: globalConfig, error: globalError } = await supabase
        .from(TABLE)
        .select('*')
        .eq('userId', 0)
        .eq('key', key)
        .eq('state', true)
        .maybeSingle();

    if (globalError) {
        console.error(`Error al obtener config global [${key}]:`, globalError.message);
        throw globalError;
    }

    return (globalConfig as ConfigService) || null;
}

/**
 * Devuelve SOLO el valor parseado de una key.
 */
export async function getConfigValue<T = any>(
    userId: number,
    key: string
): Promise<T | null> {
    const config = await getConfigByKey(userId, key);
    if (!config) return null;
    return parseValue(config.value, config.dataType) as T;
}

// ========================================================
// CONFIG SERVICE - ESCRITURA
// ========================================================

/**
 * Crea o actualiza un setting del usuario.
 * Si ya existe la key, la actualiza. Si no, la crea.
 * Este es el método principal para guardar configuración.
 */
export async function setConfig(
    userId: number,
    key: string,
    value: any,
    dataType: ConfigDataType = 'string',
    description?: string
): Promise<ConfigService> {
    const serialized = serializeValue(value, dataType);

    const { data, error } = await supabase
        .from(TABLE)
        .upsert(
            {
                userId,
                key,
                value: serialized,
                dataType,
                description,
                state: true,
            },
            {
                onConflict: 'userId,key', // 👈 requiere el UNIQUE(userId, key)
            }
        )
        .select()
        .single();

    if (error) {
        console.error(`Error al guardar config [${key}]:`, error.message);
        throw error;
    }

    return data as ConfigService;
}

/**
 * Crea o actualiza VARIOS settings de una sola vez (bulk upsert).
 * Útil cuando el usuario guarda toda su configuración de golpe.
 */
export async function setMultipleConfig(
    userId: number,
    settings: Array<{
        key: string;
        value: any;
        dataType?: ConfigDataType;
        description?: string;
    }>
): Promise<ConfigService[]> {
    const rows = settings.map((s) => ({
        userId,
        key: s.key,
        value: serializeValue(s.value, s.dataType ?? 'string'),
        dataType: s.dataType ?? 'string',
        description: s.description,
        state: true,
    }));

    const { data, error } = await supabase
        .from(TABLE)
        .upsert(rows, { onConflict: 'userId,key' })
        .select();

    if (error) {
        console.error('Error al guardar la configuración múltiple:', error.message);
        throw error;
    }

    return (data || []) as ConfigService[];
}

/**
 * Actualiza SOLO el valor de un setting existente.
 * Si no existe, lo crea (llama a setConfig).
 */
export async function updateConfigValue(
    userId: number,
    key: string,
    value: any,
    dataType?: ConfigDataType
): Promise<ConfigService | null> {
    // Obtener el registro actual para saber el dataType si no se pasa
    const existing = await getConfigByKey(userId, key);
    const finalDataType = dataType ?? existing?.dataType ?? 'string';

    return setConfig(userId, key, value, finalDataType, existing?.description ?? undefined);
}

/**
 * Elimina lógicamente un setting (state = false).
 */
export async function deleteConfig(
    userId: number,
    key: string
): Promise<boolean> {
    const { error } = await supabase
        .from(TABLE)
        .update({ state: false })
        .eq('userId', userId)
        .eq('key', key);

    if (error) {
        console.error(`Error al eliminar config [${key}]:`, error.message);
        return false;
    }
    return true;
}

/**
 * Elimina TODOS los settings de un usuario (borrado lógico).
 */
export async function deleteAllUserConfig(userId: number): Promise<boolean> {
    const { error } = await supabase
        .from(TABLE)
        .update({ state: false })
        .eq('userId', userId);

    if (error) {
        console.error('Error al eliminar toda la configuración:', error.message);
        return false;
    }
    return true;
}