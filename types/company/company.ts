// types/company/company.ts

import { Branch } from "../branch/branch";

export type TaxRegime = 'GENERAL' | 'SIMPLIFICADO' | 'RTS';

export interface Company {
    id: number;

    // Identificación
    name: string;
    legalName: string;

    // Tributarios
    nit: string;
    taxRegime?: TaxRegime;
    economicActivity?: string;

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

    // Negocio
    logoUrl?: string;
    slogan?: string;
    foundedDate?: string | null;
    industry?: string;

    // Facturación
    invoiceFooter?: string;
    authorizationNumber?: string;
    authorizationValidUntil?: string | null;

    // Auditoría
    createdAt: string;
    updatedAt: string;
    state: boolean;

    // Relaciones opcionales
    branches?: Branch[];
}