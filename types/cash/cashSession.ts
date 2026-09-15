import { CashSessionDetail } from "./cashSessionDetail";

export type CashSessionStatus = 'ABIERTA' | 'CERRADA' | 'ANULADA';

export interface CashSession {
    id: number;
    groupId?: number;
    userId: number;
    userName?: string;

    // Apertura
    openingDate: string;
    openingAmount: number;
    openingNotes?: string;

    // Cierre
    closingDate?: string | null;
    closingAmount?: number | null;
    expectedAmount?: number | null;
    difference?: number | null;
    closingNotes?: string;

    // Resumen de ventas
    totalSales: number;
    totalCash: number;
    totalQr: number;
    totalMixed: number;
    totalOrders: number;

    // Estado
    status: CashSessionStatus;

    createdAt: string;
    updatedAt: string;
    state: boolean;

    // Relaciones opcionales (para consultas con joins)
    details?: CashSessionDetail[];
}