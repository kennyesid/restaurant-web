import { User } from "./user";

export interface UserCompany extends User {
    logo_url: string;
    company_name: string;
    company_nit: string;
    company_address: string;
    company_phone: string;
    company_branch_name: string;
    company_branch_city: string;
}