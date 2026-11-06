// types/customer/customer.ts

import { IdentityType } from "../generic/identityType";

// export type Gender = 'MASCULINO' | 'FEMENINO' | 'OTRO';

export interface Customer {
    id: number;
    groupId?: number | null;
    name: string;
    last_name?: string | null;
    second_last_name?: string | null;
    identity?: string | null;
    identity_type?: IdentityType | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    birth_date?: string | null; // Se suele manejar como string ('YYYY-MM-DD') desde Supabase
    gender?: string | null;
    notes?: string | null;
    total_orders?: number | null;
    total_spent?: number | null;
    last_order_date?: string | null; // Timestamp en formato ISO string
    is_frequent?: boolean | null;
    state: boolean;
    createdAt: string; // Timestamp en formato ISO string
    updatedAt: string; // Timestamp en formato ISO string
    full_name?: string | null;
}