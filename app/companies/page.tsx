"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Plus,
    Edit,
    Trash2,
    Search,
    Building2,
    MapPin,
    Phone,
    Mail,
    Globe,
    Calendar,
    FileText,
    Landmark,
    RotateCcw,
    ShieldCheck,
    Tag,
    Hash,
    LogOut
} from "lucide-react";
import { Company, TaxRegime, ToastType } from "@/types";
import {
    getCompanies,
    createCompany,
    updateCompany,
    deleteCompany,
} from "@/services/companiesService";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import ButtonGeneric from "@/components/common/button/ButtonGeneric";
import PageHeader from "@/components/page/header/PageHeader";
import { Column, GenericDataTable, TableActions } from "@/components/common/table/GenericDataTable";
import AlertDialogComponent from "@/components/common/alert/AlertDialogComponent";
import { AlertVariant } from "@/types/enum/alertVariant";
import { ResponsiveModal } from "@/components/common/modal/ResponsiveModal";
import CustomNotification from "@/components/common/toast/CustomNotification";
import { toast } from "sonner";

const BOLIVIAN_DEPARTMENTS = [
    "La Paz",
    "Cochabamba",
    "Santa Cruz",
    "Oruro",
    "Potosí",
    "Chuquisaca",
    "Tarija",
    "Beni",
    "Pando"
];

const TAX_REGIMES: { value: TaxRegime; label: string }[] = [
    { value: "GENERAL", label: "Régimen General" },
    { value: "SIMPLIFICADO", label: "Régimen Simplificado" },
    { value: "RTS", label: "Régimen Tributario Simplificado (RTS)" },
];

interface CompanyFormData {
    name: string;
    legalName: string;
    nit: string;
    taxRegime: TaxRegime;
    economicActivity: string;
    phone: string;
    email: string;
    website: string;
    address: string;
    city: string;
    department: string;
    country: string;
    postalCode: string;
    logoUrl: string;
    slogan: string;
    foundedDate: string;
    industry: string;
    invoiceFooter: string;
    authorizationNumber: string;
    authorizationValidUntil: string;
    state: boolean;
}

const defaultFormData: CompanyFormData = {
    name: "",
    legalName: "",
    nit: "",
    taxRegime: "GENERAL",
    economicActivity: "",
    phone: "",
    email: "",
    website: "",
    address: "",
    city: "La Paz",
    department: "La Paz",
    country: "BOLIVIA",
    postalCode: "0000",
    logoUrl: "",
    slogan: "",
    foundedDate: "",
    industry: "RESTAURANTE",
    invoiceFooter: "Gracias por su preferencia.",
    authorizationNumber: "",
    authorizationValidUntil: "",
    state: true,
};

export default function CompaniesPage() {
    const [companyList, setCompanyList] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);

    // Filtros
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedRegimeFilter, setSelectedRegimeFilter] = useState<string>("ALL");
    const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modal & Formulario
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCompany, setEditingCompany] = useState<Company | null>(null);
    const [formData, setFormData] = useState<CompanyFormData>(defaultFormData);
    const [activeTab, setActiveTab] = useState<"general" | "tax" | "location">("general");

    // Alerta de confirmación para eliminar
    const [alertOpen, setAlertOpen] = useState(false);
    const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getCompanies();
            setCompanyList(data);
        } catch (error) {
            console.error("Error al cargar empresas:", error);
            const toastBody = {
                type: ToastType.Fail,
                message: "Error",
                description: "No se pudieron cargar los datos de las empresas",
                image: null,
            };
            toast.custom((t) => <CustomNotification t={t} body={toastBody} />);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Filtrado de empresas
    const filteredCompanies = useMemo(() => {
        return companyList
            .filter((item) => {
                const searchLower = searchTerm.toLowerCase().trim();
                const matchesSearch =
                    !searchTerm ||
                    (item.name && item.name.toLowerCase().includes(searchLower)) ||
                    (item.legalName && item.legalName.toLowerCase().includes(searchLower)) ||
                    (item.legal_name && item.legal_name.toLowerCase().includes(searchLower)) ||
                    (item.nit && item.nit.toLowerCase().includes(searchLower)) ||
                    (item.city && item.city.toLowerCase().includes(searchLower)) ||
                    (item.address && item.address.toLowerCase().includes(searchLower));

                const currentRegime = item.taxRegime || item.tax_regime || "GENERAL";
                const matchesRegime =
                    selectedRegimeFilter === "ALL" || currentRegime === selectedRegimeFilter;

                const matchesDept =
                    selectedDeptFilter === "ALL" ||
                    (item.department && item.department.toLowerCase() === selectedDeptFilter.toLowerCase());

                return matchesSearch && matchesRegime && matchesDept;
            })
            .sort((a, b) => a.id - b.id);
    }, [companyList, searchTerm, selectedRegimeFilter, selectedDeptFilter]);

    // Paginación
    const totalPages = Math.max(1, Math.ceil(filteredCompanies.length / itemsPerPage));
    const paginatedCompanies = useMemo(() => {
        return filteredCompanies.slice(
            (currentPage - 1) * itemsPerPage,
            currentPage * itemsPerPage
        );
    }, [filteredCompanies, currentPage]);

    // Estadísticas
    const stats = useMemo(() => {
        const total = companyList.length;
        const generalCount = companyList.filter(
            (c) => (c.taxRegime || c.tax_regime) === "GENERAL"
        ).length;
        const otherRegimeCount = companyList.filter(
            (c) => (c.taxRegime || c.tax_regime) !== "GENERAL"
        ).length;
        const activeCount = companyList.filter((c) => c.state).length;
        return { total, generalCount, otherRegimeCount, activeCount };
    }, [companyList]);

    const handleOpenModal = (company?: Company) => {
        setActiveTab("general");
        if (company) {
            setEditingCompany(company);
            setFormData({
                name: company.name || "",
                legalName: company.legalName || company.legal_name || "",
                nit: company.nit || "",
                taxRegime: (company.taxRegime || company.tax_regime || "GENERAL") as TaxRegime,
                economicActivity: company.economicActivity || company.economic_activity || "",
                phone: company.phone || "",
                email: company.email || "",
                website: company.website || "",
                address: company.address || "",
                city: company.city || "La Paz",
                department: company.department || "La Paz",
                country: company.country || "BOLIVIA",
                postalCode: company.postalCode || company.postal_code || "0000",
                logoUrl: company.logoUrl || company.logo_url || "",
                slogan: company.slogan || "",
                foundedDate: company.foundedDate || company.founded_date || "",
                industry: company.industry || "RESTAURANTE",
                invoiceFooter: company.invoiceFooter || company.invoice_footer || "Gracias por su preferencia.",
                authorizationNumber: company.authorizationNumber || company.authorization_number || "",
                authorizationValidUntil: company.authorizationValidUntil || company.authorization_valid_until || "",
                state: company.state ?? true,
            });
        } else {
            setEditingCompany(null);
            setFormData(defaultFormData);
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingCompany(null);
        setFormData(defaultFormData);
    };

    const handleSave = async () => {
        if (!formData.name.trim()) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Campo Requerido",
                        description: "El nombre comercial de la empresa es obligatorio",
                        image: null,
                    }}
                />
            ));
            setActiveTab("general");
            return;
        }

        if (!formData.legalName.trim()) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Campo Requerido",
                        description: "La razón social de la empresa es obligatoria",
                        image: null,
                    }}
                />
            ));
            setActiveTab("general");
            return;
        }

        if (!formData.nit.trim()) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Campo Requerido",
                        description: "El NIT es obligatorio",
                        image: null,
                    }}
                />
            ));
            setActiveTab("general");
            return;
        }

        try {
            const payload = {
                name: formData.name.trim(),
                legalName: formData.legalName.trim(),
                legal_name: formData.legalName.trim(),
                nit: formData.nit.trim(),
                taxRegime: formData.taxRegime,
                tax_regime: formData.taxRegime,
                economicActivity: formData.economicActivity.trim() || undefined,
                economic_activity: formData.economicActivity.trim() || undefined,
                phone: formData.phone.trim() || undefined,
                email: formData.email.trim() || undefined,
                website: formData.website.trim() || undefined,
                address: formData.address.trim() || undefined,
                city: formData.city.trim() || undefined,
                department: formData.department.trim() || undefined,
                country: formData.country.trim() || "BOLIVIA",
                postalCode: formData.postalCode.trim() || undefined,
                postal_code: formData.postalCode.trim() || undefined,
                logoUrl: formData.logoUrl.trim() || undefined,
                logo_url: formData.logoUrl.trim() || undefined,
                slogan: formData.slogan.trim() || undefined,
                foundedDate: formData.foundedDate || null,
                founded_date: formData.foundedDate || null,
                industry: formData.industry.trim() || "RESTAURANTE",
                invoiceFooter: formData.invoiceFooter.trim() || undefined,
                invoice_footer: formData.invoiceFooter.trim() || undefined,
                authorizationNumber: formData.authorizationNumber.trim() || undefined,
                authorization_number: formData.authorizationNumber.trim() || undefined,
                authorizationValidUntil: formData.authorizationValidUntil || null,
                authorization_valid_until: formData.authorizationValidUntil || null,
                state: formData.state,
            };

            if (editingCompany) {
                await updateCompany(editingCompany.id, payload);
            } else {
                await createCompany(payload as any);
            }

            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Successfully,
                        message: "Éxito",
                        description: editingCompany
                            ? "La empresa se actualizó correctamente"
                            : "La empresa se registró exitosamente",
                        image: null,
                    }}
                />
            ));

            await loadData();
            handleCloseModal();
        } catch (error: any) {
            console.error("Error al guardar empresa:", error);
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Error",
                        description: error?.message || "Ocurrió un error al guardar la empresa",
                        image: null,
                    }}
                />
            ));
        }
    };

    const handleDeleteClick = (company: Company) => {
        setCompanyToDelete(company);
        setAlertOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!companyToDelete) return;
        try {
            const ok = await deleteCompany(companyToDelete.id);
            if (ok) {
                toast.custom((t) => (
                    <CustomNotification
                        t={t}
                        body={{
                            type: ToastType.Successfully,
                            message: "Éxito",
                            description: "Empresa dada de baja correctamente",
                            image: null,
                        }}
                    />
                ));
                loadData();
            } else {
                throw new Error("No se pudo dar de baja la empresa");
            }
        } catch (error: any) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Error",
                        description: error?.message || "Ocurrió un error al eliminar",
                        image: null,
                    }}
                />
            ));
        } finally {
            setCompanyToDelete(null);
            setAlertOpen(false);
        }
    };

    const handleResetFilters = () => {
        setSearchTerm("");
        setSelectedRegimeFilter("ALL");
        setSelectedDeptFilter("ALL");
        setCurrentPage(1);
    };

    // Acciones de tabla
    const actions: TableActions<Company> = {
        onEdit: (item) => handleOpenModal(item),
        onDelete: (item) => handleDeleteClick(item),
    };

    // LIMPIAR CACHE

    const handleClearCacheAndLogout = async () => {
        const confirmed = window.confirm(
            "¿Estás seguro de que deseas cerrar sesión y limpiar todos los datos almacenados del navegador?"
        );

        if (!confirmed) return;

        try {
            // 1. Limpiar LocalStorage
            localStorage.clear();

            // 2. Limpiar SessionStorage
            sessionStorage.clear();

            // 3. Limpiar Cache Storage
            if ("caches" in window) {
                const cacheNames = await caches.keys();

                await Promise.all(
                    cacheNames.map((cacheName) => caches.delete(cacheName))
                );
            }

            // 4. Eliminar cookies de la página actual
            document.cookie.split(";").forEach((cookie) => {
                const cookieName = cookie.split("=")[0].trim();

                document.cookie = `${cookieName}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/`;
            });

            // 5. Forzar recarga de la aplicación
            window.location.href = "/login";
        } catch (error) {
            console.error("Error al limpiar caché y cerrar sesión:", error);

            // Como mínimo garantizamos la limpieza de storage
            localStorage.clear();
            sessionStorage.clear();

            window.location.href = "/login";
        }
    };

    // Columnas de la tabla
    const columns: Column<Company>[] = [
        {
            header: "NIT",
            accessor: (item) => (
                <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-1 rounded border border-slate-200">
                    {item.nit}
                </span>
            ),
        },
        {
            header: "Empresa / Razón Social",
            accessor: (item) => (
                <div className="flex flex-col">
                    <span className="font-semibold text-[#052A3D]">{item.name}</span>
                    <span className="text-xs text-gray-500 line-clamp-1">
                        {item.legalName || item.legal_name || "Sin razón social"}
                    </span>
                </div>
            ),
        },
        {
            header: "Régimen",
            accessor: (item) => {
                const regime = item.taxRegime || item.tax_regime || "GENERAL";
                const badgeColors: Record<string, string> = {
                    GENERAL: "bg-blue-50 text-blue-700 border-blue-200",
                    SIMPLIFICADO: "bg-purple-50 text-purple-700 border-purple-200",
                    RTS: "bg-amber-50 text-amber-700 border-amber-200",
                };
                return (
                    <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeColors[regime] || "bg-slate-50 text-slate-700 border-slate-200"
                            }`}
                    >
                        {regime}
                    </span>
                );
            },
        },
        {
            header: "Actividad / Rubro",
            accessor: (item) => (
                <div className="flex flex-col">
                    <span className="text-xs font-semibold text-slate-700">
                        {item.industry || "RESTAURANTE"}
                    </span>
                    <span className="text-xs text-gray-500 line-clamp-1">
                        {item.economicActivity || item.economic_activity || "-"}
                    </span>
                </div>
            ),
        },
        {
            header: "Ubicación Fiscal",
            accessor: (item) => (
                <div className="flex flex-col">
                    <span className="text-xs font-semibold text-slate-700">
                        {item.department || "Bolivia"}
                    </span>
                    <span className="text-xs text-gray-500">{item.city || "-"}</span>
                </div>
            ),
        },
        {
            header: "Contacto",
            accessor: (item) => (
                <div className="flex flex-col">
                    {item.phone && (
                        <span className="text-xs text-slate-700 font-medium">Tel: {item.phone}</span>
                    )}
                    {item.email && <span className="text-[11px] text-gray-500">{item.email}</span>}
                    {!item.phone && !item.email && <span className="text-xs text-gray-400">-</span>}
                </div>
            ),
        },
        {
            header: "Estado",
            accessor: (item) => (
                <span
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${item.state ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}
                >
                    {item.state ? "Activo" : "Inactivo"}
                </span>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de Empresas"
                subtitle="Administración, razón social, régimen tributario y configuración fiscal."
                action={
                    <div className="flex items-center gap-2">

                        <button
                            type="button"
                            onClick={handleClearCacheAndLogout}
                            title="Cerrar sesión y limpiar caché"
                            className="cursor-pointer flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 hover:border-red-300 transition shadow-sm"
                        >
                            <LogOut size={16} />
                            <span className="text-sm font-medium">
                                Limpiar
                            </span>
                        </button>

                        <div className="w-50">
                            <ButtonGeneric onClick={() => handleOpenModal()}>
                                <div className="flex items-center justify-center gap-1.5">
                                    <Plus size={16} />
                                    <span>Nuevo</span>
                                </div>
                            </ButtonGeneric>
                        </div>

                    </div>
                    // <div className="w-50">
                    //     <ButtonGeneric onClick={() => handleOpenModal()}>
                    //         <div className="flex items-center justify-center gap-1.5">
                    //             <Plus size={16} />
                    //             <span>Nueva Empresa</span>
                    //         </div>
                    //     </ButtonGeneric>
                    // </div>
                }
            />

            {/* TOOLBAR DE FILTROS Y RESUMEN (Mismo diseño exacto de Inventario) */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                {/* PANEL INFORMATIVO (1 columna en lg) */}
                <div className="lg:col-span-1">
                    <div className="relative overflow-hidden rounded-lg p-5 text-white shadow-lg bg-gradient-to-br from-[#052A3D] via-[#0b3f5c] to-[#052A3D]">
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-400/20 rounded-full blur-2xl"></div>

                        <div className="relative z-10 mb-2 flex flex-col items-center">
                            <p className="text-xs uppercase tracking-wider opacity-80 flex items-center gap-1">
                                <Building2 size={14} /> Total Empresas
                            </p>
                            <h2 className="text-3xl font-black text-[#facc15]">{stats.total}</h2>
                        </div>
                        <div className="relative z-10 grid grid-cols-3 gap-2 text-center pt-2 border-t border-white/10">
                            <div>
                                <p className="text-[10px] uppercase opacity-70">R. General</p>
                                <p className="text-lg font-bold text-[#facc15]">{stats.generalCount}</p>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase opacity-70">Otros R.</p>
                                <p className="text-lg font-bold text-purple-300">{stats.otherRegimeCount}</p>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase opacity-70">Activas</p>
                                <p className="text-lg font-bold text-emerald-300">{stats.activeCount}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FILTROS (3 columnas en lg) */}
                <div className="lg:col-span-3 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Buscador de texto */}
                        <div className="md:col-span-2 relative">
                            <label className="text-sm font-medium block mb-1">Buscar Empresa</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Buscar por nombre, razón social, NIT, ciudad o dirección..."
                                    className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#D12B2B] focus:bg-white transition"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                />
                            </div>
                        </div>

                        {/* Filtro por Régimen */}
                        <div>
                            <label className="text-sm font-medium block mb-1">Régimen Tributario</label>
                            <Select
                                value={selectedRegimeFilter}
                                onValueChange={(val) => {
                                    setSelectedRegimeFilter(val);
                                    setCurrentPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full shadow-sm hover:shadow-md">
                                    <SelectValue placeholder="Todos los regímenes" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Todos los regímenes</SelectItem>
                                    {TAX_REGIMES.map((r) => (
                                        <SelectItem key={r.value} value={r.value}>
                                            {r.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        {/* Filtro por Departamento */}
                        <div>
                            <label className="text-sm font-medium block mb-1">Departamento</label>
                            <Select
                                value={selectedDeptFilter}
                                onValueChange={(val) => {
                                    setSelectedDeptFilter(val);
                                    setCurrentPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full shadow-sm hover:shadow-md">
                                    <SelectValue placeholder="Todos los departamentos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Todos los departamentos</SelectItem>
                                    {BOLIVIAN_DEPARTMENTS.map((dept) => (
                                        <SelectItem key={dept} value={dept}>
                                            {dept}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-slate-500 pb-2">
                            <span>
                                Mostrando <strong>{filteredCompanies.length}</strong> de{" "}
                                <strong>{companyList.length}</strong> empresas
                            </span>
                        </div>

                        <div className="flex gap-2">
                            <ButtonGeneric
                                variant="primaryRed"
                                className="w-full"
                                onClick={() => setCurrentPage(1)}
                            >
                                Buscar
                            </ButtonGeneric>

                            {(searchTerm || selectedRegimeFilter !== "ALL" || selectedDeptFilter !== "ALL") && (
                                <button
                                    onClick={handleResetFilters}
                                    title="Limpiar filtros"
                                    className="p-2 border border-gray-300 rounded-md bg-white hover:bg-gray-100 text-gray-600 transition"
                                >
                                    <RotateCcw size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* TABLA GENÉRICA */}
            <div className="space-y-4">
                <GenericDataTable
                    columns={columns}
                    data={paginatedCompanies}
                    actions={actions}
                    showActions={true}
                    rowKey="id"
                    pagination={{
                        currentPage,
                        totalPages,
                        totalItems: filteredCompanies.length,
                        itemsPerPage,
                        onPageChange: (page) => setCurrentPage(page),
                    }}
                />

                {/* ALERTA DE CONFIRMACIÓN PARA ELIMINAR */}
                <AlertDialogComponent
                    isOpen={alertOpen}
                    onClose={() => {
                        setAlertOpen(false);
                        setCompanyToDelete(null);
                    }}
                    onConfirm={handleConfirmDelete}
                    variant={AlertVariant.DANGER}
                    title="Eliminar empresa"
                    message={`¿Estás seguro de que deseas eliminar la empresa "${companyToDelete?.name}" (NIT: ${companyToDelete?.nit})? Esta acción dará de baja la empresa del sistema.`}
                    confirmText="Eliminar"
                    cancelText="Cancelar"
                />
            </div>

            {/* MODAL CREAR / EDITAR EMPRESA */}
            <ResponsiveModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onConfirm={handleSave}
                title={editingCompany ? "Editar Empresa" : "Nueva Empresa"}
                subtitle={
                    editingCompany
                        ? "Modifica los datos fiscales y de identificación de la empresa"
                        : "Completa los datos para registrar una nueva empresa"
                }
                size="4xl"
                confirmText={editingCompany ? "Guardar Cambios" : "Crear Empresa"}
                cancelText="Cancelar"
                isProcessing={false}
            >
                <div className="space-y-4">
                    {/* TABS DE SECCIONES */}
                    <div className="flex border-b border-gray-200 gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab("general")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "general"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <Building2 size={14} /> General e Identificación
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("tax")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "tax"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <Landmark size={14} /> Fiscal y Facturación
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("location")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "location"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <MapPin size={14} /> Dirección y Contacto
                        </button>
                    </div>

                    {/* CONTENIDO TAB GENERAL */}
                    {activeTab === "general" && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Nombre Comercial <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="ej. La Cocina de Yeshua"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                    {!formData.name && isModalOpen && (
                                        <p className="text-[11px] text-red-500 mt-1">El nombre comercial es obligatorio</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Razón Social <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="ej. Empresa S.R.L."
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.legalName}
                                        onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
                                    />
                                    {!formData.legalName && isModalOpen && (
                                        <p className="text-[11px] text-red-500 mt-1">La razón social es obligatoria</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        NIT / Número Tributario <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="ej. 1234567890123"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.nit}
                                        onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
                                    />
                                    {!formData.nit && isModalOpen && (
                                        <p className="text-[11px] text-red-500 mt-1">El NIT es obligatorio</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Rubro / Industria
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej. RESTAURANTE"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.industry}
                                        onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Fecha de Fundación
                                    </label>
                                    <input
                                        type="date"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.foundedDate}
                                        onChange={(e) => setFormData({ ...formData, foundedDate: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Slogan o Lema Comercial
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej. El sabor de casa, en cada plato"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.slogan}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData({ ...formData, slogan: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        URL del Logotipo
                                    </label>
                                    <input
                                        type="url"
                                        placeholder="./images/customer/example.png"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.logoUrl}
                                        onChange={(e) => setFormData({ ...formData, logoUrl: e.target.value })}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CONTENIDO TAB FISCAL Y FACTURACIÓN */}
                    {activeTab === "tax" && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <Landmark size={14} /> Información Tributaria
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Régimen Tributario <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.taxRegime}
                                            onValueChange={(val) =>
                                                setFormData({ ...formData, taxRegime: val as TaxRegime })
                                            }
                                        >
                                            <SelectTrigger className="w-full bg-white">
                                                <SelectValue placeholder="Seleccione régimen" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {TAX_REGIMES.map((r) => (
                                                    <SelectItem key={r.value} value={r.value}>
                                                        {r.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Actividad Económica Principal
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Servicios de restaurante y comida rápida"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.economicActivity}
                                            onChange={(e) =>
                                                setFormData({ ...formData, economicActivity: e.target.value })
                                            }
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <FileText size={14} /> Datos de Facturación y Autorización
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            N° de Autorización de Facturación
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. AUT-1234567890"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.authorizationNumber}
                                            onChange={(e) =>
                                                setFormData({ ...formData, authorizationNumber: e.target.value })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Autorización Válida Hasta
                                        </label>
                                        <input
                                            type="date"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.authorizationValidUntil}
                                            onChange={(e) =>
                                                setFormData({ ...formData, authorizationValidUntil: e.target.value })
                                            }
                                        />
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Leyenda o Pie de Factura
                                    </label>
                                    <textarea
                                        rows={2}
                                        placeholder="ej. Gracias por su preferencia. Esta factura es un documento oficial."
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                        value={formData.invoiceFooter}
                                        onChange={(e) =>
                                            setFormData({ ...formData, invoiceFooter: e.target.value })
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* CONTENIDO TAB DIRECCIÓN Y CONTACTO */}
                    {activeTab === "location" && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <MapPin size={14} /> Dirección Fiscal
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Departamento <span className="text-red-500">*</span>
                                        </label>
                                        <Select
                                            value={formData.department}
                                            onValueChange={(val) => setFormData({ ...formData, department: val })}
                                        >
                                            <SelectTrigger className="w-full bg-white">
                                                <SelectValue placeholder="Seleccione departamento" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {BOLIVIAN_DEPARTMENTS.map((dept) => (
                                                    <SelectItem key={dept} value={dept}>
                                                        {dept}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Ciudad / Municipio
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Santa Cruz de la Sierra"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.city}
                                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Código Postal
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 0000"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.postalCode}
                                            onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Dirección Fiscal Completa
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej. Av. Monseñor Rivero #250"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <Phone size={14} /> Canales de Contacto
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Teléfono Central
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 33445566"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.phone}
                                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Correo Electrónico
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="ej. contacto@empresa.bo"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Sitio Web
                                        </label>
                                        <input
                                            type="url"
                                            placeholder="ej. https://empresa.bo"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.website}
                                            onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </ResponsiveModal>
        </div>
    );
}
