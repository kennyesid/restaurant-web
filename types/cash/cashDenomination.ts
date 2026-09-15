// types/cash/cashDenomination.ts

export type CashDenominationType = 'BILLETE' | 'MONEDA';

export interface CashDenomination {
    id: number;
    groupId?: number;
    type: CashDenominationType;
    value: number;         // Valor nominal: 200, 100, 50, 0.50, etc.
    name: string;          // "Billete 100 Bs"
    sortOrder?: number;
    createdAt: string;
    updatedAt: string;
    state: boolean;
}