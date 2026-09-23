import { DatabaseService } from '@/lib/dataBase/databaseService';
import { UnitMeasurement } from '@/types';
import { configService } from './configService';

// The unit_measurements table uses camelCase columns (e.g. groupId),
// so we initialize DatabaseService with hasGroupId = true and default group 1.
const groupId = configService.getGroupId();
const unitMeasurementService = new DatabaseService<UnitMeasurement>('unit_measurements', groupId, false);

/**
 * Obtener todas las unidades de medida activas
 */
export async function getUnitMeasurements(): Promise<UnitMeasurement[]> {
  try {
    return await unitMeasurementService.getAll('name', true);
  } catch (error) {
    console.error('Error al obtener unidades de medida:', error);
    return [];
  }
}
