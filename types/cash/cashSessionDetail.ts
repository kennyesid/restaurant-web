// types/cash/cashSessionDetail.ts

import { CashDenomination } from "./cashDenomination";

export type CashSessionPhase = 'APERTURA' | 'CIERRE';

export interface CashSessionDetail {
    id: number;
    cashSessionId: number;
    cashDenominationId: number;

    phase: CashSessionPhase;
    quantity: number;
    subtotal: number;

    state: boolean;
    createdAt: string;
    updatedAt: string;

    // Relación opcional con la denominación (para joins)
    denomination?: CashDenomination;
}