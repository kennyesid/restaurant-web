import { supabase } from '@/lib/dataBase/supabaseClient';
import { Company } from '@/types';

function mapCompanyFromDb(c: any): Company {
    return {
        ...c,
        legalName: c.legal_name ?? c.legalName ?? '',
        legal_name: c.legal_name ?? c.legalName ?? '',
        taxRegime: c.tax_regime ?? c.taxRegime ?? 'GENERAL',
        tax_regime: c.tax_regime ?? c.taxRegime ?? 'GENERAL',
        economicActivity: c.economic_activity ?? c.economicActivity ?? '',
        economic_activity: c.economic_activity ?? c.economicActivity ?? '',
        postalCode: c.postal_code ?? c.postalCode ?? '',
        postal_code: c.postal_code ?? c.postalCode ?? '',
        logoUrl: c.logo_url ?? c.logoUrl ?? '',
        logo_url: c.logo_url ?? c.logoUrl ?? '',
        foundedDate: c.founded_date ?? c.foundedDate ?? null,
        founded_date: c.founded_date ?? c.foundedDate ?? null,
        invoiceFooter: c.invoice_footer ?? c.invoiceFooter ?? '',
        invoice_footer: c.invoice_footer ?? c.invoiceFooter ?? '',
        authorizationNumber: c.authorization_number ?? c.authorizationNumber ?? '',
        authorization_number: c.authorization_number ?? c.authorizationNumber ?? '',
        authorizationValidUntil: c.authorization_valid_until ?? c.authorizationValidUntil ?? null,
        authorization_valid_until: c.authorization_valid_until ?? c.authorizationValidUntil ?? null,
    };
}

function mapCompanyToDb(data: Partial<Company>): Record<string, any> {
    const payload: Record<string, any> = {};

    if (data.name !== undefined) payload.name = data.name;
    if (data.legal_name !== undefined || data.legalName !== undefined) {
        payload.legal_name = data.legal_name ?? data.legalName;
    }
    if (data.nit !== undefined) payload.nit = data.nit;
    if (data.tax_regime !== undefined || data.taxRegime !== undefined) {
        payload.tax_regime = data.tax_regime ?? data.taxRegime;
    }
    if (data.economic_activity !== undefined || data.economicActivity !== undefined) {
        payload.economic_activity = data.economic_activity ?? data.economicActivity;
    }
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.email !== undefined) payload.email = data.email;
    if (data.website !== undefined) payload.website = data.website;
    if (data.address !== undefined) payload.address = data.address;
    if (data.city !== undefined) payload.city = data.city;
    if (data.department !== undefined) payload.department = data.department;
    if (data.country !== undefined) payload.country = data.country || 'BOLIVIA';
    if (data.postal_code !== undefined || data.postalCode !== undefined) {
        payload.postal_code = data.postal_code ?? data.postalCode;
    }
    if (data.logo_url !== undefined || data.logoUrl !== undefined) {
        payload.logo_url = data.logo_url ?? data.logoUrl;
    }
    if (data.slogan !== undefined) payload.slogan = data.slogan;
    if (data.founded_date !== undefined || data.foundedDate !== undefined) {
        payload.founded_date = data.founded_date ?? data.foundedDate;
    }
    if (data.industry !== undefined) payload.industry = data.industry;
    if (data.invoice_footer !== undefined || data.invoiceFooter !== undefined) {
        payload.invoice_footer = data.invoice_footer ?? data.invoiceFooter;
    }
    if (data.authorization_number !== undefined || data.authorizationNumber !== undefined) {
        payload.authorization_number = data.authorization_number ?? data.authorizationNumber;
    }
    if (data.authorization_valid_until !== undefined || data.authorizationValidUntil !== undefined) {
        payload.authorization_valid_until = data.authorization_valid_until ?? data.authorizationValidUntil;
    }
    if (data.state !== undefined) payload.state = data.state;

    return payload;
}

export async function getCompanies(): Promise<Company[]> {
    const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('state', true)
        .order('id', { ascending: true });

    if (error) {
        console.error('Error al obtener empresas:', error.message);
        throw error;
    }
    return (data || []).map(mapCompanyFromDb);
}

export async function getCompanyById(id: number): Promise<Company | null> {
    const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        if (error.code === 'PGRST116') return null;
        console.error('Error al obtener empresa por id:', error.message);
        throw error;
    }
    return data ? mapCompanyFromDb(data) : null;
}

export async function getCompanyByNit(nit: string): Promise<Company | null> {
    const { data, error } = await supabase
        .from('companies')
        .select('*')
        .eq('nit', nit)
        .single();

    if (error) {
        if (error.code === 'PGRST116') return null;
        console.error('Error al obtener empresa por nit:', error.message);
        throw error;
    }
    return data ? mapCompanyFromDb(data) : null;
}

export async function createCompany(
    data: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Company> {
    const payload = mapCompanyToDb(data);
    const { data: inserted, error } = await supabase
        .from('companies')
        .insert([payload])
        .select()
        .single();

    if (error) {
        console.error('Error al crear empresa:', error.message);
        throw error;
    }
    return mapCompanyFromDb(inserted);
}

export async function updateCompany(
    id: number,
    updates: Partial<Omit<Company, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Company | null> {
    const payload = mapCompanyToDb(updates);
    payload.updatedAt = new Date().toISOString();

    const { data, error } = await supabase
        .from('companies')
        .update(payload)
        .eq('id', id)
        .select()
        .single();

    if (error) {
        console.error('Error al actualizar empresa:', error.message);
        throw error;
    }
    return data ? mapCompanyFromDb(data) : null;
}

export async function deleteCompany(id: number): Promise<boolean> {
    const { error } = await supabase
        .from('companies')
        .update({ state: false, updatedAt: new Date().toISOString() })
        .eq('id', id);

    if (error) {
        console.error('Error al eliminar empresa:', error.message);
        return false;
    }
    return true;
}
