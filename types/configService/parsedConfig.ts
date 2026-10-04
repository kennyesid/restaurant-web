export interface ParsedConfig {
    [key: string]: string | number | boolean | Record<string, any> | null;
}