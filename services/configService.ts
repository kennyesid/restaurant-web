// lib/configService.ts
import { supabase } from '@/lib/dataBase/supabaseClient';
import { ParameterEntity } from './parameterService';
import { ConfigDataType } from '@/types';
// import { ConfigDataType } from '@/types/configService/configService';

const TABLE = 'config_service';
const DEFAULT_LOGO = './images/my_own_company/point_dev_solution.png';

interface ConfigField {
  key: string;
  value: any;
  dataType: ConfigDataType;
}

class ConfigService {
  private static instance: ConfigService;

  private _userId: number = 0;
  private _groupId: number = 0;
  private _logoUrl: string = DEFAULT_LOGO;
  private _nameCompany: string = "Nombre de la Empresa";
  private _parameters: ParameterEntity[] = [];
  private _parametersMap: Map<string, ParameterEntity> = new Map();

  private _initialized: boolean = false;
  private _initializing: Promise<void> | null = null;

  // private constructor() { }
  private constructor() {
    if (typeof window !== 'undefined') {
      const savedGroupId = sessionStorage.getItem('groupId');
      if (savedGroupId) {
        this._groupId = Number(savedGroupId);
      }
    }
  }

  public async login(user: {
    id: number;
    groupId: number;
    logoUrl?: string;
    nameCompany?: string;
  }): Promise<void> {
    // 1) Setear el userId ANTES de persistir
    this._userId = user.id;
    this._initialized = true;

    // 2) Setear los valores en memoria
    this._groupId = user.groupId ?? 0;
    this._logoUrl = user.logoUrl ?? DEFAULT_LOGO;
    this._nameCompany = user.nameCompany ?? "Nombre de la Empresa";

    // 3) Persistir todo de una sola vez
    await this.persist(this.getCurrentFields());
  }

  public static getInstance(): ConfigService {
    if (!ConfigService.instance) {
      ConfigService.instance = new ConfigService();
    }
    return ConfigService.instance;
  }

  // =========================================================
  // INITIALIZATION
  // =========================================================

  /**
   * Carga la configuración del usuario desde Supabase.
   * Se llama al arrancar la app (después del login).
   */
  public async initialize(userId: number): Promise<void> {
    console.log('🔵 initialize llamado con userId:', userId);
    // Si ya está inicializado con el mismo userId, no hacer nada
    // if (this._initialized && this._userId === userId) return;
    if (this._initialized && this._userId === userId) {
      console.log('🔵 Ya inicializado, saltando');
      return;
    }
    // Si ya hay una inicialización en curso, esperarla
    // if (this._initializing) return this._initializing;
    if (this._initializing) {
      console.log('🔵 Inicialización en curso, esperando');
      return this._initializing;
    }

    this._userId = userId;
    console.log('🔵 _userId asignado:', this._userId);

    this._initializing = (async () => {
      try {
        const { data, error } = await supabase
          .from(TABLE)
          .select('*')
          .eq('userId', userId)
          .eq('state', true);

        if (error) throw error;

        // Resetear a defaults antes de cargar
        this._groupId = 0;
        this._logoUrl = DEFAULT_LOGO;

        (data || []).forEach((row) => {
          const parsed = this.parseValue(row.value, row.dataType);
          switch (row.key) {
            case 'groupId':
              this._groupId = Number(parsed) || 0;
              break;
            case 'logoUrl':
              this._logoUrl = String(parsed) || DEFAULT_LOGO;
              break;
            default:
              // Si quieres guardar otras keys dinámicas, podrías tener un Map aquí
              break;
          }
        });

        this._initialized = true;
      } catch (error) {
        console.error('❌ Error inicializando ConfigService:', error);
        throw error;
      } finally {
        this._initializing = null;
      }
    })();

    return this._initializing;
  }

  // =========================================================
  // PERSISTENCE (lógica solicitada)
  // =========================================================

  /**
   * Persiste los campos actuales en Supabase.
   * 
   * Lógica:
   *  1) Marca TODOS los registros del usuario como state = false
   *  2) Hace upsert por (userId, key):
   *     - Si existe → actualiza `value` y `state = true`
   *     - Si no existe → lo inserta con `state = true`
   */
  private async persist(fields: ConfigField[]): Promise<void> {
    if (!this._userId) {
      console.warn('ConfigService: no hay userId asignado, no se persiste');
      return;
    }

    // 1) Invalidar todos los registros del usuario
    const { error: invalidateError } = await supabase
      .from(TABLE)
      .update({
        state: false,
        updatedAt: new Date().toISOString(),
      })
      .eq('userId', this._userId);

    if (invalidateError) {
      console.error('Error al invalidar configuración previa:', invalidateError);
      throw invalidateError;
    }

    // 2) Upsert de los campos nuevos (o existentes con state=true)
    const rows = fields.map((f) => ({
      userId: this._userId,
      key: f.key,
      value: this.serializeValue(f.value, f.dataType),
      dataType: f.dataType,
      state: true,
      updatedAt: new Date().toISOString(),
    }));

    const { error: upsertError } = await supabase
      .from(TABLE)
      .upsert(rows, { onConflict: 'userId,key' });

    if (upsertError) {
      console.error('Error al persistir configuración:', upsertError);
      throw upsertError;
    }
  }

  /**
   * Devuelve los campos que se persisten actualmente.
   * Si agregas más campos al ConfigService, agrégalos aquí.
   */
  private getCurrentFields(): ConfigField[] {
    return [
      { key: 'groupId', value: this._groupId, dataType: 'number' },
      { key: 'logoUrl', value: this._logoUrl, dataType: 'string' },
    ];
  }

  // =========================================================
  // HELPERS DE PARSEO
  // =========================================================

  private parseValue(value: string | null, dataType?: ConfigDataType): any {
    if (value === null) return null;
    switch (dataType) {
      case 'number':
        return Number(value);
      case 'boolean':
        return value === 'true';
      case 'json':
        try { return JSON.parse(value); } catch { return null; }
      case 'string':
      default:
        return value;
    }
  }

  private serializeValue(value: any, dataType: ConfigDataType): string | null {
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

  // =========================================================
  // GROUP ID
  // =========================================================

  // public async setGroupId(groupId: number): Promise<void> {
  //   this._groupId = groupId;
  //   await this.persist(this.getCurrentFields());
  // }
  public async setGroupId(groupId: number): Promise<void> {
    this._groupId = groupId;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('groupId', String(groupId));
    }
    await this.persist(this.getCurrentFields());
  }

  public getGroupId(): number {
    return this._groupId;
  }

  public async clearGroupId(): Promise<void> {
    this._groupId = 0;
    await this.persist(this.getCurrentFields());
  }

  // =========================================================
  // LOGO
  // =========================================================

  public async setLogoUrl(logoUrl: string): Promise<void> {
    this._logoUrl = logoUrl;
    await this.persist(this.getCurrentFields());
  }

  public getLogoUrl(): string {
    return this._logoUrl;
  }

  public async clearLogoUrl(): Promise<void> {
    this._logoUrl = DEFAULT_LOGO;
    await this.persist(this.getCurrentFields());
  }

  // =========================================================
  // PARAMETERS (en memoria, no persistidos aquí)
  // =========================================================

  public loadParameters(parameters: ParameterEntity[]): void {
    this._parameters = parameters;
    this._parametersMap.clear();
    for (const param of parameters) {
      this._parametersMap.set(param.code.toLowerCase(), param);
    }
  }

  public getParameters(): ParameterEntity[] {
    return this._parameters;
  }

  public getParameterByCode(code: string): ParameterEntity | undefined {
    return this._parametersMap.get(code.toLowerCase());
  }

  public getParameterValue(code: string): string | null {
    return this._parametersMap.get(code.toLowerCase())?.value ?? null;
  }

  public getParametersByGroupKey(groupKey: string): ParameterEntity[] {
    return this._parameters.filter((p) => p.groupKey === groupKey && p.state);
  }

  public getParametersByGroupId(groupId?: number): ParameterEntity[] {
    const target = groupId ?? this._groupId;
    return this._parameters.filter((p) => p.groupId === target && p.state);
  }

  public clearParameters(): void {
    this._parameters = [];
    this._parametersMap.clear();
  }

  public isParameterActive(code: string): boolean {
    return this._parametersMap.get(code.toLowerCase())?.state ?? false;
  }

  // =========================================================
  // CLEANUP / INFO
  // =========================================================

  public clearAll(): void {
    this._userId = 0;
    this._groupId = 0;
    this._logoUrl = DEFAULT_LOGO;
    this._parameters = [];
    this._parametersMap.clear();
    this._initialized = false;
  }

  public getUserId(): number {
    return this._userId;
  }

  public isInitialized(): boolean {
    return this._initialized;
  }
}

export const configService = ConfigService.getInstance();


// import { ParameterEntity } from "./parameterService";

// // lib/configService.ts
// class ConfigService {
//   private static instance: ConfigService;
//   private _groupId: number = 0;
//   private _logoUrl: string = "./images/my_own_company/point_dev_solution.png";
//   private _parameters: ParameterEntity[] = []; // ← Nuevo: almacena la lista completa
//   private _parametersMap: Map<string, ParameterEntity> = new Map();

//   private constructor() { }

//   public static getInstance(): ConfigService {
//     if (!ConfigService.instance) {
//       ConfigService.instance = new ConfigService();
//     }
//     return ConfigService.instance;
//   }

//   public setGroupId(groupId: number) {
//     this._groupId = groupId;
//   }

//   public getGroupId(): number {
//     return this._groupId;
//   }

//   public clearGroupId() {
//     this._groupId = 0;
//   }

//   public setLogoUrl(logoUrl: string) {
//     this._logoUrl = logoUrl;
//   }

//   public getLogoUrl(): string {
//     return this._logoUrl;
//   }

//   public clearLogoUrl() {
//     this._logoUrl = "";
//   }

//   /**
//    * Carga la lista de parámetros y la guarda en memoria.
//    * Llama a este método al inicio de la aplicación o después de cambiar de grupo.
//    */
//   public loadParameters(parameters: ParameterEntity[]): void {
//     this._parameters = parameters;
//     // Construir mapa para búsqueda rápida por código (case-insensitive)
//     this._parametersMap.clear();
//     for (const param of parameters) {
//       this._parametersMap.set(param.code.toLowerCase(), param);
//     }
//   }

//   /**
//    * Obtiene todos los parámetros del grupo actual.
//    */
//   public getParameters(): ParameterEntity[] {
//     return this._parameters;
//   }

//   /**
//    * Obtiene un parámetro por su código (case-insensitive).
//    * Retorna undefined si no existe.
//    */
//   public getParameterByCode(code: string): ParameterEntity | undefined {
//     return this._parametersMap.get(code.toLowerCase());
//   }

//   /**
//    * Obtiene el valor de un parámetro por su código.
//    * Retorna el valor o null si no existe.
//    */
//   public getParameterValue(code: string): string | null {
//     return this._parametersMap.get(code.toLowerCase())?.value ?? null;
//   }

//   /**
//    * Obtiene los parámetros filtrados por groupKey.
//    */
//   public getParametersByGroupKey(groupKey: string): ParameterEntity[] {
//     return this._parameters.filter(
//       (p) => p.groupKey === groupKey && p.state
//     );
//   }

//   /**
//    * Obtiene los parámetros del grupo actual (groupId).
//    */
//   public getParametersByGroupId(groupId?: number): ParameterEntity[] {
//     const targetGroupId = groupId ?? this._groupId;
//     return this._parameters.filter(
//       (p) => p.groupId === targetGroupId && p.state
//     );
//   }

//   /**
//    * Limpia los parámetros en memoria (útil al cerrar sesión o cambiar de entorno).
//    */
//   public clearParameters(): void {
//     this._parameters = [];
//     this._parametersMap.clear();
//   }

//   /**
//    * Verifica si un parámetro está activo.
//    */
//   public isParameterActive(code: string): boolean {
//     return this._parametersMap.get(code.toLowerCase())?.state ?? false;
//   }
// }

// export const configService = ConfigService.getInstance();