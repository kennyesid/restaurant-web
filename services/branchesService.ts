import { supabase } from '@/lib/dataBase/supabaseClient';
import { configService } from './configService';
import { Branch, CompanyBranch } from '@/types';

const groupId = configService.getGroupId();

function mapBranchFromDb(b: any): Branch {
    return {
        ...b,
        isMain: b.is_main ?? b.isMain ?? false,
        is_main: b.is_main ?? b.isMain ?? false,
        billingName: b.billing_name ?? b.billingName ?? '',
        billing_name: b.billing_name ?? b.billingName ?? '',
        managerName: b.manager_name ?? b.managerName ?? '',
        manager_name: b.manager_name ?? b.managerName ?? '',
        managerPhone: b.manager_phone ?? b.managerPhone ?? '',
        manager_phone: b.manager_phone ?? b.managerPhone ?? '',
        postalCode: b.postal_code ?? b.postalCode ?? '',
        postal_code: b.postal_code ?? b.postalCode ?? '',
        openingTime: b.opening_time ?? b.openingTime ?? '',
        opening_time: b.opening_time ?? b.openingTime ?? '',
        closingTime: b.closing_time ?? b.closingTime ?? '',
        closing_time: b.closing_time ?? b.closingTime ?? '',
        branchType: b.branch_type ?? b.branchType ?? 'SUCURSAL',
        branch_type: b.branch_type ?? b.branchType ?? 'SUCURSAL',
        qrBankName: b.qr_bank_name ?? b.qrBankName ?? '',
        qr_bank_name: b.qr_bank_name ?? b.qrBankName ?? '',
        qrAccountNumber: b.qr_account_number ?? b.qrAccountNumber ?? '',
        qr_account_number: b.qr_account_number ?? b.qrAccountNumber ?? '',
        qrHolderName: b.qr_holder_name ?? b.qrHolderName ?? '',
        qr_holder_name: b.qr_holder_name ?? b.qrHolderName ?? '',
    };
}

function mapBranchToDb(data: Partial<Branch>): Record<string, any> {
    const payload: Record<string, any> = {};

    if (data.companyId !== undefined) payload.companyId = data.companyId;
    else payload.companyId = 1;

    if (data.groupId !== undefined) payload.groupId = data.groupId;
    else payload.groupId = groupId;

    if (data.code !== undefined) payload.code = data.code;
    if (data.name !== undefined) payload.name = data.name;
    if (data.description !== undefined) payload.description = data.description;

    if (data.is_main !== undefined || data.isMain !== undefined) {
        payload.is_main = Boolean(data.is_main ?? data.isMain);
    }
    if (data.nit !== undefined) payload.nit = data.nit;
    if (data.billing_name !== undefined || data.billingName !== undefined) {
        payload.billing_name = data.billing_name ?? data.billingName;
    }
    if (data.phone !== undefined) payload.phone = data.phone;
    if (data.email !== undefined) payload.email = data.email;
    if (data.manager_name !== undefined || data.managerName !== undefined) {
        payload.manager_name = data.manager_name ?? data.managerName;
    }
    if (data.manager_phone !== undefined || data.managerPhone !== undefined) {
        payload.manager_phone = data.manager_phone ?? data.managerPhone;
    }
    if (data.address !== undefined) payload.address = data.address;
    if (data.city !== undefined) payload.city = data.city;
    if (data.department !== undefined) payload.department = data.department;
    if (data.country !== undefined) payload.country = data.country || 'BOLIVIA';
    if (data.postal_code !== undefined || data.postalCode !== undefined) {
        payload.postal_code = data.postal_code ?? data.postalCode;
    }
    if (data.reference !== undefined) payload.reference = data.reference;
    if (data.latitude !== undefined) payload.latitude = data.latitude;
    if (data.longitude !== undefined) payload.longitude = data.longitude;
    if (data.opening_time !== undefined || data.openingTime !== undefined) {
        payload.opening_time = data.opening_time ?? data.openingTime;
    }
    if (data.closing_time !== undefined || data.closingTime !== undefined) {
        payload.closing_time = data.closing_time ?? data.closingTime;
    }
    if (data.capacity !== undefined) payload.capacity = data.capacity;
    if (data.branch_type !== undefined || data.branchType !== undefined) {
        payload.branch_type = data.branch_type ?? data.branchType;
    }
    if (data.qr_bank_name !== undefined || data.qrBankName !== undefined) {
        payload.qr_bank_name = data.qr_bank_name ?? data.qrBankName;
    }
    if (data.qr_account_number !== undefined || data.qrAccountNumber !== undefined) {
        payload.qr_account_number = data.qr_account_number ?? data.qrAccountNumber;
    }
    if (data.qr_holder_name !== undefined || data.qrHolderName !== undefined) {
        payload.qr_holder_name = data.qr_holder_name ?? data.qrHolderName;
    }
    if (data.state !== undefined) payload.state = data.state;

    return payload;
}

export async function getBranches(): Promise<CompanyBranch[]> {
    // console.log("groupId: ", groupId);
    const { data, error } = await supabase
        .from('branches')
        .select(`
      *,
      company:companies (
        id,
        name
      )
    `)
        .eq('state', true)
        // .eq('groupId', groupId)
        .order('id', { ascending: true });

    if (error) {
        console.error('Error al obtener sucursales:', error.message);
        throw error;
    }

    return (data || []).map((row: any) => ({
        ...mapBranchFromDb(row),
        companyId: row.company?.id ?? row.companyId,
        companyName: row.company?.name ?? '',
    }));
}

// export async function getBranches(): Promise<Branch[]> {
//     const { data, error } = await supabase
//         .from('branches')
//         .select('*')
//         .eq('state', true)
//         .eq('groupId', groupId)
//         .order('id', { ascending: true });

//     if (error) {
//         console.error('Error al obtener sucursales:', error.message);
//         throw error;
//     }
//     return (data || []).map(mapBranchFromDb);
// }

export async function getBranchById(id: number): Promise<Branch | null> {
    const { data, error } = await supabase
        .from('branches')
        .select('*')
        .eq('id', id)
        // .eq('groupId', groupId)
        .single();

    if (error) {
        if (error.code === 'PGRST116') return null;
        console.error('Error al obtener sucursal por id:', error.message);
        throw error;
    }
    return data ? mapBranchFromDb(data) : null;
}

export async function createBranch(
    data: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Branch> {
    const payload = mapBranchToDb(data);
    const { data: inserted, error } = await supabase
        .from('branches')
        .insert([payload])
        .select()
        .single();

    if (error) {
        console.error('Error al crear sucursal:', error.message);
        throw error;
    }
    return mapBranchFromDb(inserted);
}

export async function updateBranch(
    id: number,
    updates: Partial<Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Branch | null> {
    const payload = mapBranchToDb(updates);
    payload.updatedAt = new Date().toISOString();

    const { data, error } = await supabase
        .from('branches')
        .update(payload)
        .eq('id', id)
        // .eq('groupId', groupId)
        .select()
        .single();

    if (error) {
        console.error('Error al actualizar sucursal:', error.message);
        throw error;
    }
    return data ? mapBranchFromDb(data) : null;
}

export async function deleteBranch(id: number): Promise<boolean> {
    const { error } = await supabase
        .from('branches')
        .update({ state: false, updatedAt: new Date().toISOString() })
        .eq('id', id);
    // .eq('groupId', groupId);

    if (error) {
        console.error('Error al eliminar sucursal:', error.message);
        return false;
    }
    return true;
}