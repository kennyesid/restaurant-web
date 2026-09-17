// types/customer/customer.ts

import { IdentityType } from "../generic/identityType";

// export type Gender = 'MASCULINO' | 'FEMENINO' | 'OTRO';

export interface Customer {
    id: number;
    groupId?: number;

    // Datos personales
    name: string;
    lastName?: string;         // Apellido paterno
    secondLastName?: string;   // Apellido materno
    identity?: string;         // CI / NIT / Pasaporte
    identityType?: IdentityType;

    // Contacto
    phone?: string;
    phoneSecondary?: string;
    email?: string;
    address?: string;

    // Datos adicionales
    birthDate?: string | null;
    gender?: string | null;
    notes?: string;

    // Campos de negocio
    totalOrders?: number;
    totalSpent?: number;
    lastOrderDate?: string | null;
    isFrequent?: boolean;

    // Auditoría
    state: boolean;
    createdAt: string;
    updatedAt: string;
}