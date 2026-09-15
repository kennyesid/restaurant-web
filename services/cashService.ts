// services/cashService.ts
import { supabase } from "@/lib/dataBase/supabaseClient";
import {
  CashDenomination,
  CashSession,
  CashSessionDetail,
  RespuestaGenericaDto,
} from "@/types";
import { configService } from "./configService";

// Helper genérico para respuestas exitosas
const responderExito = <T>(
  contenido: T,
  mensaje = "Operación exitosa"
): RespuestaGenericaDto<T> => ({
  codigo: 200,
  mensaje,
  contenido,
});

// Helper genérico para fallas
const responderFalla = <T>(
  mensaje: string,
  codigo = 400
): RespuestaGenericaDto<T> => ({
  codigo,
  mensaje,
  contenido: null,
});

// Denominaciones oficiales de moneda en Bolivia (Fallback y siembra)
export const DEFAULT_BOLIVIAN_DENOMINATIONS = [
  // Billetes
  { id: 1, type: "BILLETE" as const, value: 200, name: "Billete 200 Bs", sort_order: 1 },
  { id: 2, type: "BILLETE" as const, value: 100, name: "Billete 100 Bs", sort_order: 2 },
  { id: 3, type: "BILLETE" as const, value: 50, name: "Billete 50 Bs", sort_order: 3 },
  { id: 4, type: "BILLETE" as const, value: 20, name: "Billete 20 Bs", sort_order: 4 },
  { id: 5, type: "BILLETE" as const, value: 10, name: "Billete 10 Bs", sort_order: 5 },
  // Monedas
  { id: 6, type: "MONEDA" as const, value: 5, name: "Moneda 5 Bs", sort_order: 6 },
  { id: 7, type: "MONEDA" as const, value: 2, name: "Moneda 2 Bs", sort_order: 7 },
  { id: 8, type: "MONEDA" as const, value: 1, name: "Moneda 1 Bs", sort_order: 8 },
  { id: 9, type: "MONEDA" as const, value: 0.5, name: "Moneda 50 ctvs", sort_order: 9 },
  { id: 10, type: "MONEDA" as const, value: 0.2, name: "Moneda 20 ctvs", sort_order: 10 },
  { id: 11, type: "MONEDA" as const, value: 0.1, name: "Moneda 10 ctvs", sort_order: 11 },
];

/**
 * Mapea una fila de Supabase (snake_case) al objeto de dominio CashSession (camelCase)
 */
function mapSessionFromDb(row: any): CashSession {
  return {
    id: row.id,
    groupId: row.groupId,
    userId: row.userId,
    userName: row.userName,
    openingDate: row.opening_date,
    openingAmount: Number(row.opening_amount || 0),
    openingNotes: row.opening_notes,
    closingDate: row.closing_date,
    closingAmount: row.closing_amount !== null && row.closing_amount !== undefined ? Number(row.closing_amount) : null,
    expectedAmount: row.expected_amount !== null && row.expected_amount !== undefined ? Number(row.expected_amount) : null,
    difference: row.difference !== null && row.difference !== undefined ? Number(row.difference) : null,
    closingNotes: row.closing_notes,
    totalSales: Number(row.total_sales || 0),
    totalCash: Number(row.total_cash || 0),
    totalQr: Number(row.total_qr || 0),
    totalMixed: Number(row.total_mixed || 0),
    totalOrders: Number(row.total_orders || 0),
    status: row.status,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    state: row.state,
    details: Array.isArray(row.details)
      ? row.details.map((d: any): CashSessionDetail => ({
          id: d.id,
          cashSessionId: d.cashSessionId,
          cashDenominationId: d.cashDenominationId,
          phase: d.phase,
          quantity: Number(d.quantity || 0),
          subtotal: Number(d.subtotal || 0),
          state: d.state,
          createdAt: d.createdAt,
          updatedAt: d.updatedAt,
          denomination: d.denomination
            ? {
                id: d.denomination.id,
                groupId: d.denomination.groupId,
                type: d.denomination.type,
                value: Number(d.denomination.value),
                name: d.denomination.name,
                sortOrder: d.denomination.sort_order,
                createdAt: d.denomination.createdAt,
                updatedAt: d.denomination.updatedAt,
                state: d.denomination.state,
              }
            : undefined,
        }))
      : [],
  };
}

// ========================================================
// 1. OBTENER DENOMINACIONES (CONSULTA GENERAL + FALLBACK)
// ========================================================
export async function getCashDenominations(): Promise<RespuestaGenericaDto<CashDenomination[]>> {
  try {
    const groupId = configService.getGroupId();

    // Consultamos todas las denominaciones activas de la tabla (sin restringir groupId ya que son cortes oficiales)
    let { data, error } = await supabase
      .from("cash_denominations")
      .select("*")
      .eq("state", true)
      .order("sort_order", { ascending: true });

    if (error) {
      console.warn("Aviso al consultar cash_denominations:", error.message);
    }

    // Si la base de datos está vacía o hubo restricción RLS, proveer los cortes oficiales de Bolivia
    if (!data || data.length === 0) {
      data = DEFAULT_BOLIVIAN_DENOMINATIONS.map((d) => ({
        id: d.id,
        groupId,
        type: d.type,
        value: d.value,
        name: d.name,
        sort_order: d.sort_order,
        state: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    const mapped: CashDenomination[] = (data || []).map((row: any) => ({
      id: row.id,
      groupId: row.groupId,
      type: row.type,
      value: Number(row.value),
      name: row.name,
      sortOrder: row.sort_order,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      state: row.state,
    }));

    return responderExito(mapped, "Denominaciones obtenidas con éxito");
  } catch (error: any) {
    console.error("Error en getCashDenominations:", error);
    return responderFalla(error?.message || "Error al obtener denominaciones");
  }
}

// ========================================================
// 2. OBTENER SESIONES DE CAJA CHICA (CON FILTROS Y DETALLE)
// ========================================================
export interface CashSessionFilters {
  startDate?: string;
  endDate?: string;
  status?: string;
}

export async function getCashSessions(
  filters?: CashSessionFilters
): Promise<RespuestaGenericaDto<CashSession[]>> {
  try {
    const groupId = configService.getGroupId();

    let query = supabase
      .from("cash_sessions")
      .select(`
        *,
        details:cash_session_details(
          *,
          denomination:cash_denominations(*)
        )
      `)
      .eq("state", true)
      .order("opening_date", { ascending: false });

    // Filtrar por groupId si existe
    if (groupId) {
      query = query.or(`groupId.eq.${groupId},groupId.eq.0,groupId.is.null`);
    }

    if (filters?.status && filters.status !== "all") {
      query = query.eq("status", filters.status);
    }

    const { data, error } = await query;
    if (error) throw error;

    const mapped = (data || []).map((row: any) => mapSessionFromDb(row));

    return responderExito(mapped, "Sesiones de caja obtenidas con éxito");
  } catch (error: any) {
    console.error("Error en getCashSessions:", error);
    return responderFalla(error?.message || "Error al obtener sesiones de caja");
  }
}

// ========================================================
// 3. OBTENER SESIÓN DE CAJA POR ID
// ========================================================
export async function getCashSessionById(
  id: number
): Promise<RespuestaGenericaDto<CashSession | null>> {
  try {
    const { data, error } = await supabase
      .from("cash_sessions")
      .select(`
        *,
        details:cash_session_details(
          *,
          denomination:cash_denominations(*)
        )
      `)
      .eq("id", id)
      .single();

    if (error) throw error;

    return responderExito(
      data ? mapSessionFromDb(data) : null,
      "Sesión de caja obtenida con éxito"
    );
  } catch (error: any) {
    console.error(`Error en getCashSessionById(${id}):`, error);
    return responderFalla(error?.message || "Error al obtener la sesión de caja");
  }
}

// ========================================================
// 4. CREAR NUEVA CAJA CHICA (APERTURA CON DESGLOSE)
// ========================================================
export interface CreateCashSessionPayload {
  userId: number;
  userName: string;
  openingAmount: number;
  openingNotes?: string;
  details: {
    cashDenominationId: number;
    quantity: number;
    subtotal: number;
  }[];
}

export async function createCashSession(
  payload: CreateCashSessionPayload
): Promise<RespuestaGenericaDto<CashSession>> {
  try {
    const groupId = configService.getGroupId();
    const now = new Date().toISOString();

    // 1. Insertar cabecera de sesión
    const sessionRow = {
      groupId,
      userId: payload.userId,
      userName: payload.userName,
      opening_date: now,
      opening_amount: payload.openingAmount,
      opening_notes: payload.openingNotes || null,
      status: "ABIERTA",
      total_sales: 0,
      total_cash: 0,
      total_qr: 0,
      total_mixed: 0,
      total_orders: 0,
      state: true,
      createdAt: now,
      updatedAt: now,
    };

    const { data: createdSession, error: sessionError } = await supabase
      .from("cash_sessions")
      .insert(sessionRow)
      .select()
      .single();

    if (sessionError) throw sessionError;

    // 2. Insertar desglose de billetes y monedas (solo cantidades > 0)
    if (payload.details && payload.details.length > 0) {
      const detailsToInsert = payload.details
        .filter((d) => d.quantity > 0)
        .map((d) => ({
          cashSessionId: createdSession.id,
          cashDenominationId: d.cashDenominationId,
          phase: "APERTURA",
          quantity: d.quantity,
          subtotal: d.subtotal,
          state: true,
          createdAt: now,
          updatedAt: now,
        }));

      if (detailsToInsert.length > 0) {
        const { error: detailsError } = await supabase
          .from("cash_session_details")
          .insert(detailsToInsert);

        if (detailsError) {
          console.error("Error al insertar detalles de denominaciones:", detailsError);
        }
      }
    }

    const finalSession = await getCashSessionById(createdSession.id);
    return responderExito(
      finalSession.contenido || mapSessionFromDb(createdSession),
      "Caja Chica registrada con éxito"
    );
  } catch (error: any) {
    console.error("Error en createCashSession:", error);
    return responderFalla(error?.message || "Error al registrar la Caja Chica");
  }
}

// ========================================================
// 5. ACTUALIZAR CAJA CHICA (MODIFICAR MONTO/NOTAS/DESGLOSE)
// ========================================================
export interface UpdateCashSessionPayload {
  userId?: number;
  userName?: string;
  openingAmount?: number;
  openingNotes?: string;
  details?: {
    cashDenominationId: number;
    quantity: number;
    subtotal: number;
  }[];
}

export async function updateCashSession(
  id: number,
  payload: UpdateCashSessionPayload
): Promise<RespuestaGenericaDto<CashSession>> {
  try {
    const now = new Date().toISOString();

    const updateFields: any = {
      updatedAt: now,
    };
    if (payload.userId !== undefined) updateFields.userId = payload.userId;
    if (payload.userName !== undefined) updateFields.userName = payload.userName;
    if (payload.openingAmount !== undefined) updateFields.opening_amount = payload.openingAmount;
    if (payload.openingNotes !== undefined) updateFields.opening_notes = payload.openingNotes;

    const { data: updatedSession, error: updateError } = await supabase
      .from("cash_sessions")
      .update(updateFields)
      .eq("id", id)
      .select()
      .single();

    if (updateError) throw updateError;

    // Si se especificó nuevo desglose, actualizar fase APERTURA
    if (payload.details !== undefined) {
      await supabase
        .from("cash_session_details")
        .delete()
        .eq("cashSessionId", id)
        .eq("phase", "APERTURA");

      const detailsToInsert = payload.details
        .filter((d) => d.quantity > 0)
        .map((d) => ({
          cashSessionId: id,
          cashDenominationId: d.cashDenominationId,
          phase: "APERTURA",
          quantity: d.quantity,
          subtotal: d.subtotal,
          state: true,
          createdAt: now,
          updatedAt: now,
        }));

      if (detailsToInsert.length > 0) {
        const { error: detailsError } = await supabase
          .from("cash_session_details")
          .insert(detailsToInsert);

        if (detailsError) {
          console.error("Error al actualizar detalles de denominaciones:", detailsError);
        }
      }
    }

    const finalSession = await getCashSessionById(id);
    return responderExito(
      finalSession.contenido || mapSessionFromDb(updatedSession),
      "Caja Chica actualizada con éxito"
    );
  } catch (error: any) {
    console.error(`Error en updateCashSession(${id}):`, error);
    return responderFalla(error?.message || "Error al actualizar la Caja Chica");
  }
}

// ========================================================
// 6. CERRAR CAJA CHICA (ARQUEO DE CIERRE Y CÁLCULO)
// ========================================================
export interface CloseCashSessionPayload {
  closingNotes?: string;
  details: {
    cashDenominationId: number;
    quantity: number;
    subtotal: number;
  }[];
}

export async function closeCashSession(
  id: number,
  payload: CloseCashSessionPayload
): Promise<RespuestaGenericaDto<CashSession>> {
  try {
    const now = new Date().toISOString();

    // 1. Obtener la sesión actual
    const { data: session, error: getErr } = await supabase
      .from("cash_sessions")
      .select("*")
      .eq("id", id)
      .single();

    if (getErr || !session) throw new Error("No se encontró la sesión de caja");

    // 2. Calcular ventas en efectivo desde la fecha de apertura
    const { data: salesData } = await supabase
      .from("sales")
      .select("total, paymentType")
      .eq("state", true)
      .gte("createdAt", session.opening_date);

    let totalSales = 0;
    let totalCash = 0;
    let totalQr = 0;
    let totalMixed = 0;
    const totalOrders = (salesData || []).length;

    (salesData || []).forEach((sale: any) => {
      const tot = Number(sale.total || 0);
      totalSales += tot;
      if (sale.paymentType === "cash") totalCash += tot;
      else if (sale.paymentType === "qr") totalQr += tot;
      else if (sale.paymentType === "mixed") totalMixed += tot;
    });

    // 3. Sumar desglose de cierre
    const closingAmount = payload.details.reduce((sum, d) => sum + d.subtotal, 0);
    const expectedAmount = Number(session.opening_amount || 0) + totalCash;
    const difference = closingAmount - expectedAmount;

    // 4. Actualizar cash_sessions
    const { data: updatedSession, error: updateErr } = await supabase
      .from("cash_sessions")
      .update({
        closing_date: now,
        closing_amount: closingAmount,
        expected_amount: expectedAmount,
        difference: difference,
        closing_notes: payload.closingNotes || null,
        total_sales: totalSales,
        total_cash: totalCash,
        total_qr: totalQr,
        total_mixed: totalMixed,
        total_orders: totalOrders,
        status: "CERRADA",
        updatedAt: now,
      })
      .eq("id", id)
      .select()
      .single();

    if (updateErr) throw updateErr;

    // 5. Insertar detalles de cierre en cash_session_details
    if (payload.details && payload.details.length > 0) {
      const detailsToInsert = payload.details
        .filter((d) => d.quantity > 0)
        .map((d) => ({
          cashSessionId: id,
          cashDenominationId: d.cashDenominationId,
          phase: "CIERRE",
          quantity: d.quantity,
          subtotal: d.subtotal,
          state: true,
          createdAt: now,
          updatedAt: now,
        }));

      if (detailsToInsert.length > 0) {
        await supabase.from("cash_session_details").insert(detailsToInsert);
      }
    }

    const finalSession = await getCashSessionById(id);
    return responderExito(
      finalSession.contenido || mapSessionFromDb(updatedSession),
      "Caja Chica cerrada con éxito"
    );
  } catch (error: any) {
    console.error("Error en closeCashSession:", error);
    return responderFalla(error?.message || "Error al cerrar la sesión de caja");
  }
}

// ========================================================
// 7. ELIMINAR CAJA CHICA (SOFT DELETE)
// ========================================================
export async function deleteCashSession(
  id: number
): Promise<RespuestaGenericaDto<boolean>> {
  try {
    const { data, error } = await supabase
      .from("cash_sessions")
      .update({
        state: false,
        status: "ANULADA",
        updatedAt: new Date().toISOString(),
      })
      .eq("id", id)
      .select();

    if (error) throw error;

    return data && data.length > 0
      ? responderExito(true, "Caja Chica eliminada con éxito")
      : responderFalla("No se encontró el registro para eliminar", 404);
  } catch (error: any) {
    console.error(`Error en deleteCashSession(${id}):`, error);
    return responderFalla(error?.message || "Error al intentar eliminar el registro");
  }
}
