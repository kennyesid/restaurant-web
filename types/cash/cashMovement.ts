// types/cash/cashMovement.ts

export type CashMovementType = 'INGRESO' | 'EGRESO';

export interface CashMovement {
    id: number;
    cashSessionId: number;
    userId: number;
    userName?: string;

    type: CashMovementType;
    amount: number;
    reason: string;

    state: boolean;
    createdAt: string;
    updatedAt: string;
}