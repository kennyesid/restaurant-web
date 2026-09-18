// types/branch/branch.ts

import type { Company } from '@/types/company/company';

export type BranchType = 'PRINCIPAL' | 'SUCURSAL' | 'KIOSCO' | 'DELIVERY';

export interface Branch {
    id: number;
    companyId: number;
    groupId?: number;

    // Identificación
    code: string;
    name: string;
    description?: string;
    isMain: boolean;

    // Tributarios
    nit?: string;
    billingName?: string;

    // Contacto
    phone?: string;
    email?: string;
    managerName?: string;
    managerPhone?: string;

    // Dirección
    address?: string;
    city?: string;
    department?: string;
    country?: string;
    postalCode?: string;
    reference?: string;

    // Geolocalización
    latitude?: number;
    longitude?: number;

    // Operación
    openingTime?: string;   // "08:00:00"
    closingTime?: string;   // "22:00:00"
    capacity?: number;
    branchType?: BranchType;

    // Datos bancarios / QR
    qrBankName?: string;
    qrAccountNumber?: string;
    qrHolderName?: string;

    // Auditoría
    createdAt: string;
    updatedAt: string;
    state: boolean;

    // Relaciones opcionales
    company?: Company;
}