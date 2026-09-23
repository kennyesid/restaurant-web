// types/company/company.ts

import { Branch } from "../branch/branch";

export type TaxRegime = 'GENERAL' | 'SIMPLIFICADO' | 'RTS';

export interface Company {
    id: number;

    // Identificación
    name: string;
    legalName: string;
    legal_name?: string;

    // Tributarios
    nit: string;
    taxRegime?: TaxRegime;
    tax_regime?: TaxRegime;
    economicActivity?: string;
    economic_activity?: string;

    // Contacto
    phone?: string;
    email?: string;
    website?: string;

    // Dirección fiscal
    address?: string;
    city?: string;
    department?: string;
    country?: string;
    postalCode?: string;
    postal_code?: string;

    // Negocio
    logoUrl?: string;
    logo_url?: string;
    slogan?: string;
    foundedDate?: string | null;
    founded_date?: string | null;
    industry?: string;

    // Facturación
    invoiceFooter?: string;
    invoice_footer?: string;
    authorizationNumber?: string;
    authorization_number?: string;
    authorizationValidUntil?: string | null;
    authorization_valid_until?: string | null;

    // Auditoría
    createdAt?: string;
    updatedAt?: string;
    state: boolean;

    // Relaciones opcionales
    branches?: Branch[];
}