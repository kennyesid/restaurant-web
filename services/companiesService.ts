import { DatabaseService } from '@/lib/dataBase/databaseService';

import { configService } from './configService';
import { Company } from '@/types';

const groupId = configService.getGroupId();
const companyService = new DatabaseService<Company>('companies', groupId, true);

export async function getCompanies(): Promise<Company[]> {
    return companyService.getAll('id', true);
}

export async function getCompanyById(id: number): Promise<Company | null> {
    return companyService.getByField('id', id);
}

export async function getCompanyByNit(nit: string): Promise<Company | null> {
    return companyService.getByField('nit', nit);
}

export async function createCompany(
    data: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Company> {
    return companyService.create(data);
}

export async function updateCompany(
    id: number,
    updates: Partial<Omit<Company, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Company | null> {
    return companyService.update('id', id, updates);
}

export async function deleteCompany(id: number): Promise<boolean> {
    return companyService
        .update('id', id, { state: false })
        .then(res => res !== null);
}