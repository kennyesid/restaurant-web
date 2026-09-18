import { DatabaseService } from '@/lib/dataBase/databaseService';
import { configService } from './configService';
import { Branch } from '@/types';

const groupId = configService.getGroupId();
const branchService = new DatabaseService<Branch>('branches', groupId, true);

export async function getBranches(): Promise<Branch[]> {
    return branchService.getAll('id', true);
}

// export async function getBranchesByCompany(companyId: number): Promise<Branch[]> {
//     return branchService.getAllByField('companyId', companyId, 'id', true);
// }

export async function getBranchById(id: number): Promise<Branch | null> {
    return branchService.getByField('id', id);
}

export async function createBranch(
    data: Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Branch> {
    return branchService.create(data);
}

export async function updateBranch(
    id: number,
    updates: Partial<Omit<Branch, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Branch | null> {
    return branchService.update('id', id, updates);
}

export async function deleteBranch(id: number): Promise<boolean> {
    return branchService
        .update('id', id, { state: false })
        .then(res => res !== null);
}