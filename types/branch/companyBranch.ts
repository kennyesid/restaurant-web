import type { Company } from '@/types/company/company';
import { BranchType } from './branchType';
import { Branch } from './branch';

export interface CompanyBranch extends Branch {
    // id: number;
    // companyId: number;
    companyName: string;
    // groupId?: number;

    // // Identificación
    // code: string;
    // name: string;
    // description?: string;
    // isMain?: boolean;
    // is_main?: boolean;

    // // Tributarios
    // nit?: string;
    // billingName?: string;
    // billing_name?: string;

    // // Contacto
    // phone?: string;
    // email?: string;
    // managerName?: string;
    // manager_name?: string;
    // managerPhone?: string;
    // manager_phone?: string;

    // // Dirección
    // address?: string;
    // city?: string;
    // department?: string;
    // country?: string;
    // postalCode?: string;
    // postal_code?: string;
    // reference?: string;

    // // Geolocalización
    // latitude?: number;
    // longitude?: number;

    // // Operación
    // openingTime?: string;   // "08:00:00"
    // opening_time?: string;
    // closingTime?: string;   // "22:00:00"
    // closing_time?: string;
    // capacity?: number;
    // branchType?: BranchType;
    // branch_type?: BranchType;

    // // Datos bancarios / QR
    // qrBankName?: string;
    // qr_bank_name?: string;
    // qrAccountNumber?: string;
    // qr_account_number?: string;
    // qrHolderName?: string;
    // qr_holder_name?: string;

    // // Auditoría
    // createdAt?: string;
    // updatedAt?: string;
    // state: boolean;

    // // Relaciones opcionales
    // company?: Company;
}