import { ConfigDataType } from "./configDataType";

export interface ConfigService {
    id: number;
    userId: number;
    key: string;
    value: string | null;
    dataType?: ConfigDataType;
    description?: string | null;
    createdAt: string;
    updatedAt: string;
    state: boolean;
}
