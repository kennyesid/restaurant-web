// services/customersService.ts
import { DatabaseService } from '@/lib/dataBase/databaseService';
import { Customer } from '@/types/customer/customer';
import { configService } from './configService';

const groupId = configService.getGroupId();
const customerService = new DatabaseService<Customer>('customers', groupId, true);

// ========================================================
// CUSTOMER SERVICES
// ========================================================

/**
 * Obtener todos los clientes activos
 */
export async function getCustomers(): Promise<Customer[]> {
    return customerService.getAll('id', true);
}

/**
 * Obtener un cliente por ID
 */
export async function getCustomerById(id: number): Promise<Customer | null> {
    return customerService.getByField('id', id);
}

/**
 * Buscar cliente por teléfono (útil para autocompletar)
 */
export async function getCustomerByPhone(phone: string): Promise<Customer | null> {
    return customerService.getByField('phone', phone);
}

/**
 * Buscar cliente por identidad (CI/NIT)
 */
export async function getCustomerByIdentity(identity: string): Promise<Customer | null> {
    return customerService.getByField('identity', identity);
}

/**
 * Crear un nuevo cliente
 */
export async function createCustomer(
    customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Customer> {
    return customerService.create(customer);
}

/**
 * Actualizar un cliente
 */
export async function updateCustomer(
    id: number,
    updates: Partial<Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<Customer | null> {
    return customerService.update('id', id, updates);
}

/**
 * Eliminar lógicamente un cliente (cambia state a false)
 */
export async function deleteCustomer(id: number): Promise<boolean> {
    return customerService
        .update('id', id, { state: false })
        .then(res => res !== null);
}