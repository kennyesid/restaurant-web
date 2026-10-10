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
  private _companyName: string = "Nombre de la Empresa";
  private _companyNit: string = "";
  private _companyAddress: string = "";
  private _companyPhone: string = "";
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
    companyName?: string;
    companyNit?: string;
    companyAddress?: string;
    companyPhone?: string;
  }): Promise<void> {
    // 1) Setear el userId ANTES de persistir
    this._userId = user.id;
    this._initialized = true;

    // 2) Setear los valores en memoria
    this._groupId = user.groupId ?? 0;
    this._logoUrl = user.logoUrl ?? DEFAULT_LOGO;
    this._companyName = user.companyName ?? "Nombre de la Empresa";
    this._companyNit = user.companyNit ?? "";
    this._companyAddress = user.companyAddress ?? "";
    this._companyPhone = user.companyPhone ?? "";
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
    if (this._initialized && this._userId === userId) {
      return;
    }
    if (this._initializing) {
      return this._initializing;
    }

    this._userId = userId;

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
        this._companyName = "Nombre de la Empresa";
        this._companyNit = "";
        this._companyAddress = "";
        this._companyPhone = "";

        (data || []).forEach((row) => {
          const parsed = this.parseValue(row.value, row.dataType);
          switch (row.key) {
            case 'groupId':
              this._groupId = Number(parsed) || 0;
              break;
            case 'logoUrl':
              this._logoUrl = String(parsed) || DEFAULT_LOGO;
              break;
            case 'companyName':
              this._companyName = String(parsed) || "Nombre de la Empresa";
              break;
            case 'companyNit':
              this._companyNit = String(parsed) || "";
              break;
            case 'companyAddress':
              this._companyAddress = String(parsed) || "";
              break;
            case 'companyPhone':
              this._companyPhone = String(parsed) || "";
              break;
            default:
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
      { key: 'companyName', value: this._companyName, dataType: 'string' },
      { key: 'companyNit', value: this._companyNit, dataType: 'string' },
      { key: 'companyAddress', value: this._companyAddress, dataType: 'string' },
      { key: 'companyPhone', value: this._companyPhone, dataType: 'string' },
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

  public getCompanyName(): string {
    return this._companyName;
  }

  public async setCompanyName(companyName: string): Promise<void> {
    this._companyName = companyName;
    await this.persist(this.getCurrentFields());
  }

  public async clearCompanyName(): Promise<void> {
    this._companyName = "";
    await this.persist(this.getCurrentFields());
  }

  public getCompanyNit(): string {
    return this._companyNit;
  }

  public getCompanyAddress(): string {
    return this._companyAddress;
  }

  public getCompanyPhone(): string {
    return this._companyPhone;
  }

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