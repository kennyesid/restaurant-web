"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
    Plus,
    Edit,
    Trash2,
    Search,
    Store,
    MapPin,
    Phone,
    Mail,
    Clock,
    Building2,
    User,
    Users,
    CheckCircle,
    XCircle,
    RotateCcw,
    CreditCard
} from "lucide-react";
import { Branch, BranchType, CompanyBranch, Sale, ToastType } from "@/types";
import {
    getBranches,
    createBranch,
    updateBranch,
    deleteBranch,
} from "@/services/branchesService";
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
import { printKitchenTicket } from "@/utils/printKitchenTicket";
import { printKitchenTicketV2 } from "@/utils/printKitchenTicketV2";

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

const BRANCH_TYPES: { value: BranchType; label: string }[] = [
    { value: "PRINCIPAL", label: "Casa Matriz / Principal" },
    { value: "SUCURSAL", label: "Sucursal" },
    { value: "KIOSCO", label: "Kiosco / Punto de Venta" },
    { value: "DELIVERY", label: "Solo Delivery" },
];

interface BranchFormData {
    code: string;
    name: string;
    branchType: BranchType;
    isMain: boolean;
    description: string;
    department: string;
    city: string;
    address: string;
    reference: string;
    phone: string;
    email: string;
    managerName: string;
    managerPhone: string;
    openingTime: string;
    closingTime: string;
    capacity: number;
    nit: string;
    billingName: string;
    qrBankName: string;
    qrAccountNumber: string;
    qrHolderName: string;
    state: boolean;
}

const defaultFormData: BranchFormData = {
    code: "",
    name: "",
    branchType: "SUCURSAL",
    isMain: false,
    description: "",
    department: "La Paz",
    city: "La Paz",
    address: "",
    reference: "",
    phone: "",
    email: "",
    managerName: "",
    managerPhone: "",
    openingTime: "08:00",
    closingTime: "22:00",
    capacity: 50,
    nit: "",
    billingName: "",
    qrBankName: "",
    qrAccountNumber: "",
    qrHolderName: "",
    state: true,
};

export default function BranchesPage() {
    const [branchList, setBranchList] = useState<CompanyBranch[]>([]);
    const [loading, setLoading] = useState(true);

    // Filtros
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");
    const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>("ALL");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    // Modal & Formulario
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
    const [formData, setFormData] = useState<BranchFormData>(defaultFormData);
    const [activeTab, setActiveTab] = useState<"general" | "contact" | "billing">("general");

    // Alerta de confirmación para eliminar
    const [alertOpen, setAlertOpen] = useState(false);
    const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);

    const loadData = async () => {
        setLoading(true);
        try {
            const data = await getBranches();
            setBranchList(data);
        } catch (error) {
            console.error("Error al cargar sucursales:", error);
            const toastBody = {
                type: ToastType.Fail,
                message: "Error",
                description: "No se pudieron cargar las sucursales",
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

    // Filtrado de sucursales
    const filteredBranches = useMemo(() => {
        return branchList
            .filter((item) => {
                const searchLower = searchTerm.toLowerCase().trim();
                const matchesSearch =
                    !searchTerm ||
                    (item.name && item.name.toLowerCase().includes(searchLower)) ||
                    (item.code && item.code.toLowerCase().includes(searchLower)) ||
                    (item.managerName && item.managerName.toLowerCase().includes(searchLower)) ||
                    (item.city && item.city.toLowerCase().includes(searchLower)) ||
                    (item.address && item.address.toLowerCase().includes(searchLower));

                const matchesType =
                    selectedTypeFilter === "ALL" ||
                    item.branchType === selectedTypeFilter;

                const matchesDept =
                    selectedDeptFilter === "ALL" ||
                    (item.department && item.department.toLowerCase() === selectedDeptFilter.toLowerCase());

                return matchesSearch && matchesType && matchesDept;
            })
            .sort((a, b) => {
                // Principales primero, luego por código o id
                if (a.isMain && !b.isMain) return -1;
                if (!a.isMain && b.isMain) return 1;
                return a.id - b.id;
            });
    }, [branchList, searchTerm, selectedTypeFilter, selectedDeptFilter]);

    // Paginación
    const totalPages = Math.max(1, Math.ceil(filteredBranches.length / itemsPerPage));
    const paginatedBranches = useMemo(() => {
        return filteredBranches.slice(
            (currentPage - 1) * itemsPerPage,
            currentPage * itemsPerPage
        );
    }, [filteredBranches, currentPage]);

    // Estadísticas
    const stats = useMemo(() => {
        const total = branchList.length;
        const mainCount = branchList.filter((b) => b.isMain || b.branchType === "PRINCIPAL").length;
        const subCount = branchList.filter((b) => !b.isMain && b.branchType !== "PRINCIPAL").length;
        const totalCapacity = branchList.reduce((acc, b) => acc + (b.capacity || 0), 0);
        return { total, mainCount, subCount, totalCapacity };
    }, [branchList]);

    const handleOpenModal = (branch?: Branch) => {
        setActiveTab("general");
        if (branch) {
            setEditingBranch(branch);
            setFormData({
                code: branch.code || "",
                name: branch.name || "",
                branchType: (branch.branchType || branch.branch_type || "SUCURSAL") as BranchType,
                isMain: Boolean(branch.isMain ?? branch.is_main ?? false),
                description: branch.description || "",
                department: branch.department || "La Paz",
                city: branch.city || "La Paz",
                address: branch.address || "",
                reference: branch.reference || "",
                phone: branch.phone || "",
                email: branch.email || "",
                managerName: branch.managerName || branch.manager_name || "",
                managerPhone: branch.managerPhone || branch.manager_phone || "",
                openingTime: branch.openingTime ? branch.openingTime.slice(0, 5) : "08:00",
                closingTime: branch.closingTime ? branch.closingTime.slice(0, 5) : "22:00",
                capacity: branch.capacity ?? 50,
                nit: branch.nit || "",
                billingName: branch.billingName || branch.billing_name || "",
                qrBankName: branch.qrBankName || branch.qr_bank_name || "",
                qrAccountNumber: branch.qrAccountNumber || branch.qr_account_number || "",
                qrHolderName: branch.qrHolderName || branch.qr_holder_name || "",
                state: branch.state ?? true,
            });
        } else {
            setEditingBranch(null);
            // Autogenerar sugerencia de código ej: SUC-001
            const nextNum = branchList.length + 1;
            const codeSuggestion = `SUC-${String(nextNum).padStart(2, "0")}`;
            setFormData({
                ...defaultFormData,
                code: codeSuggestion,
            });
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setEditingBranch(null);
        setFormData(defaultFormData);
    };

    const handleSave = async () => {
        if (!formData.code.trim()) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Campo Requerido",
                        description: "El código de la sucursal es obligatorio",
                        image: null,
                    }}
                />
            ));
            setActiveTab("general");
            return;
        }

        if (!formData.name.trim()) {
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Campo Requerido",
                        description: "El nombre de la sucursal es obligatorio",
                        image: null,
                    }}
                />
            ));
            setActiveTab("general");
            return;
        }

        try {
            const payload = {
                code: formData.code.trim().toUpperCase(),
                name: formData.name.trim(),
                branchType: formData.branchType,
                branch_type: formData.branchType,
                isMain: formData.isMain,
                is_main: formData.isMain,
                description: formData.description.trim() || undefined,
                department: formData.department.trim() || undefined,
                city: formData.city.trim() || undefined,
                address: formData.address.trim() || undefined,
                reference: formData.reference.trim() || undefined,
                phone: formData.phone.trim() || undefined,
                email: formData.email.trim() || undefined,
                managerName: formData.managerName.trim() || undefined,
                manager_name: formData.managerName.trim() || undefined,
                managerPhone: formData.managerPhone.trim() || undefined,
                manager_phone: formData.managerPhone.trim() || undefined,
                openingTime: formData.openingTime ? `${formData.openingTime}:00` : undefined,
                opening_time: formData.openingTime ? `${formData.openingTime}:00` : undefined,
                closingTime: formData.closingTime ? `${formData.closingTime}:00` : undefined,
                closing_time: formData.closingTime ? `${formData.closingTime}:00` : undefined,
                capacity: Number(formData.capacity) || 0,
                nit: formData.nit.trim() || undefined,
                billingName: formData.billingName.trim() || undefined,
                billing_name: formData.billingName.trim() || undefined,
                qrBankName: formData.qrBankName.trim() || undefined,
                qr_bank_name: formData.qrBankName.trim() || undefined,
                qrAccountNumber: formData.qrAccountNumber.trim() || undefined,
                qr_account_number: formData.qrAccountNumber.trim() || undefined,
                qrHolderName: formData.qrHolderName.trim() || undefined,
                qr_holder_name: formData.qrHolderName.trim() || undefined,
                state: formData.state,
                companyId: 1,
            };

            if (editingBranch) {
                await updateBranch(editingBranch.id, payload);
            } else {
                await createBranch(payload as any);
            }

            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Successfully,
                        message: "Éxito",
                        description: editingBranch
                            ? "La sucursal se actualizó correctamente"
                            : "La sucursal se registró exitosamente",
                        image: null,
                    }}
                />
            ));

            await loadData();
            handleCloseModal();
        } catch (error: any) {
            console.error("Error al guardar sucursal:", error);
            toast.custom((t) => (
                <CustomNotification
                    t={t}
                    body={{
                        type: ToastType.Fail,
                        message: "Error",
                        description: error?.message || "Ocurrió un error al guardar la sucursal",
                        image: null,
                    }}
                />
            ));
        }
    };

    const handleDeleteClick = (branch: Branch) => {
        setBranchToDelete(branch);
        setAlertOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!branchToDelete) return;
        try {
            const ok = await deleteBranch(branchToDelete.id);
            if (ok) {
                toast.custom((t) => (
                    <CustomNotification
                        t={t}
                        body={{
                            type: ToastType.Successfully,
                            message: "Éxito",
                            description: "Sucursal dada de baja correctamente",
                            image: null,
                        }}
                    />
                ));
                loadData();
            } else {
                throw new Error("No se pudo dar de baja la sucursal");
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
            setBranchToDelete(null);
            setAlertOpen(false);
        }
    };

    const handleResetFilters = () => {
        setSearchTerm("");
        setSelectedTypeFilter("ALL");
        setSelectedDeptFilter("ALL");
        setCurrentPage(1);
    };

    // Acciones de tabla
    const actions: TableActions<Branch> = {
        onEdit: (item) => handleOpenModal(item),
        onDelete: (item) => handleDeleteClick(item),
    };

    // Columnas de la tabla
    const columns: Column<Branch>[] = [
        {
            header: "Empresa",
            accessor: (item) => (
                <span className="font-mono font-bold text-xs text-slate-800 px-2 py-1 ">
                    {item.company?.name}
                </span>
            ),
        },
        {
            header: "Código",
            accessor: (item) => (
                <span className="font-mono font-bold text-xs bg-slate-100 text-slate-800 px-2 py-1 rounded border border-slate-200">
                    {item.code}
                </span>
            ),
        },
        {
            header: "Sucursal",
            accessor: (item) => (
                <div className="flex flex-col">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-[#052A3D]">{item.name}</span>
                        {(item.isMain || item.is_main) && (
                            <span className="bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                                Matriz
                            </span>
                        )}
                    </div>
                    <span className="text-xs text-gray-500 line-clamp-1">
                        {item.address || item.city || "Sin dirección registrada"}
                    </span>
                </div>
            ),
        },
        {
            header: "Tipo",
            accessor: (item) => {
                const type = item.branchType || item.branch_type || "SUCURSAL";
                const badgeColors: Record<string, string> = {
                    PRINCIPAL: "bg-blue-50 text-blue-700 border-blue-200",
                    SUCURSAL: "bg-emerald-50 text-emerald-700 border-emerald-200",
                    KIOSCO: "bg-purple-50 text-purple-700 border-purple-200",
                    DELIVERY: "bg-amber-50 text-amber-700 border-amber-200",
                };
                return (
                    <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeColors[type] || "bg-slate-50 text-slate-700 border-slate-200"
                            }`}
                    >
                        {type}
                    </span>
                );
            },
        },
        {
            header: "Ubicación",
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
            header: "Encargado",
            accessor: (item) => {
                const manager = item.managerName || item.manager_name;
                const phone = item.managerPhone || item.manager_phone || item.phone;
                return (
                    <div className="flex flex-col">
                        <span className="text-xs font-medium text-slate-800">{manager || "-"}</span>
                        {phone && <span className="text-[11px] text-gray-500">Tel: {phone}</span>}
                    </div>
                );
            },
        },
        {
            header: "Horario & Cap.",
            accessor: (item) => {
                const open = item.openingTime || item.opening_time;
                const close = item.closingTime || item.closing_time;
                return (
                    <div className="flex flex-col">
                        <span className="text-xs text-slate-700 font-medium">
                            {open && close ? `${open.slice(0, 5)} - ${close.slice(0, 5)}` : "-"}
                        </span>
                        <span className="text-[11px] text-gray-500">
                            {item.capacity ? `Aforo: ${item.capacity} p.` : "-"}
                        </span>
                    </div>
                );
            },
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

    function doSomething() {
        // alert('pendejo');
        // window.print();
        const finalSaleData = ({ "detail": [{ "id": 227, "name": "Waffle Clásico", "price": 5, "imageUrl": "./images/product/waffles/waffle_clasic.jpg", "categoryId": 7, "productDetailProduct": [], "productId": 227, "quantity": 1, "subTotal": 5 }, { "id": 230, "name": "Sándwich Clásico", "price": 3, "imageUrl": "./images/product/sandwitch/sandwitch_clasic.jpg", "categoryId": 7, "productDetailProduct": [], "productId": 230, "quantity": 1, "subTotal": 3 }, { "id": 231, "name": "Empanada de Queso", "price": 3, "imageUrl": "./images/product/frituras/empanada_de_queso.jpg", "categoryId": 7, "productDetailProduct": [], "productId": 231, "quantity": 1, "subTotal": 3 }, { "id": 232, "name": "Helado Simple", "price": 3, "imageUrl": "./images/product/ice_cream/ice_cream_simple.avif", "categoryId": 9, "productDetailProduct": [], "productId": 232, "quantity": 1, "subTotal": 3 }, { "id": 233, "name": "Helado Triple", "price": 5, "imageUrl": "./images/product/ice_cream/ice_cream_triple.webp", "categoryId": 9, "productDetailProduct": [], "productId": 233, "quantity": 1, "subTotal": 5 }, { "id": 238, "name": "Pipoca de Pollo Económico", "price": 10, "imageUrl": "./images/product/chiken/pipoca_economica.jpg", "categoryId": 8, "productDetailProduct": [], "productId": 238, "quantity": 1, "subTotal": 10 }], "paymentType": "cash", "userId": 6, "groupId": 2, "userName": "Yesid Alejandro Sacaca Carrasco", "userCustomerId": 0, "userCustomerName": "", "userDocument": "", "orderNumber": 3, "orderStatus": 1, "tenantId": 1, "state": true, "total": 29, "amountPaid": 0, "changeReturned": 0, "orderType": "PARA MESA", "table": 1, "salePaid": true, "orderStatusName": "ENVIADO" }) as unknown as Sale;
        printKitchenTicketV2(
            finalSaleData,
            "LA COCINA DE YESHUA"
        );
    }

    return (
        <div className="space-y-6">
            <PageHeader
                title="Gestión de Sucursales"
                subtitle="Administración, control y configuración de sucursales."
                action={
                    <div className="w-50">
                        <ButtonGeneric onClick={() => handleOpenModal()}>
                            <div className="flex items-center justify-center gap-1.5">
                                <Plus size={16} />
                                <span>Nueva Sucursal</span>
                            </div>
                        </ButtonGeneric>
                    </div>
                }
            />

            {/* TOOLBAR DE FILTROS Y RESUMEN (Mismo diseño exacto de Inventario) */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                {/* PANEL INFORMATIVO (1 columna en lg) */}
                {/* BORRAR TEST */}
                <div>
                    <ButtonGeneric onClick={doSomething}>Do it something</ButtonGeneric>
                </div>
                <div className="lg:col-span-1">
                    <div className="relative overflow-hidden rounded-lg p-5 text-white shadow-lg bg-gradient-to-br from-[#052A3D] via-[#0b3f5c] to-[#052A3D]">
                        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
                        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-400/20 rounded-full blur-2xl"></div>

                        <div className="relative z-10 mb-2 flex flex-col items-center">
                            <p className="text-xs uppercase tracking-wider opacity-80 flex items-center gap-1">
                                <Store size={14} /> Total Sucursales
                            </p>
                            <h2 className="text-3xl font-black text-[#facc15]">{stats.total}</h2>
                        </div>
                        <div className="relative z-10 grid grid-cols-3 gap-2 text-center pt-2 border-t border-white/10">
                            <div>
                                <p className="text-[10px] uppercase opacity-70">Matriz</p>
                                <p className="text-lg font-bold text-[#facc15]">{stats.mainCount}</p>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase opacity-70">Otras</p>
                                <p className="text-lg font-bold text-emerald-300">{stats.subCount}</p>
                            </div>
                            <div>
                                <p className="text-[10px] uppercase opacity-70">Capacidad</p>
                                <p className="text-lg font-bold text-sky-300">{stats.totalCapacity}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* FILTROS (3 columnas en lg) */}
                <div className="lg:col-span-3 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Buscador de texto */}
                        <div className="md:col-span-2 relative">
                            <label className="text-sm font-medium block mb-1">Buscar Sucursal</label>
                            <div className="relative">
                                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Buscar por código, nombre, encargado, ciudad o dirección..."
                                    className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#D12B2B] focus:bg-white transition"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value);
                                        setCurrentPage(1);
                                    }}
                                />
                            </div>
                        </div>

                        {/* Filtro por Tipo */}
                        <div>
                            <label className="text-sm font-medium block mb-1">Filtrar por Tipo</label>
                            <Select
                                value={selectedTypeFilter}
                                onValueChange={(val) => {
                                    setSelectedTypeFilter(val);
                                    setCurrentPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full shadow-sm hover:shadow-md">
                                    <SelectValue placeholder="Todos los tipos" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">Todos los tipos</SelectItem>
                                    {BRANCH_TYPES.map((t) => (
                                        <SelectItem key={t.value} value={t.value}>
                                            {t.label}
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
                                Mostrando <strong>{filteredBranches.length}</strong> de{" "}
                                <strong>{branchList.length}</strong> sucursales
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

                            {(searchTerm || selectedTypeFilter !== "ALL" || selectedDeptFilter !== "ALL") && (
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
                    data={paginatedBranches}
                    actions={actions}
                    showActions={true}
                    rowKey="id"
                    pagination={{
                        currentPage,
                        totalPages,
                        totalItems: filteredBranches.length,
                        itemsPerPage,
                        onPageChange: (page) => setCurrentPage(page),
                    }}
                />

                {/* ALERTA DE CONFIRMACIÓN PARA ELIMINAR */}
                <AlertDialogComponent
                    isOpen={alertOpen}
                    onClose={() => {
                        setAlertOpen(false);
                        setBranchToDelete(null);
                    }}
                    onConfirm={handleConfirmDelete}
                    variant={AlertVariant.DANGER}
                    title="Eliminar sucursal"
                    message={`¿Estás seguro de que deseas eliminar la sucursal "${branchToDelete?.name}" (${branchToDelete?.code})? Esta acción dará de baja la sucursal del sistema.`}
                    confirmText="Eliminar"
                    cancelText="Cancelar"
                />
            </div>

            {/* MODAL CREAR / EDITAR SUCURSAL */}
            <ResponsiveModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onConfirm={handleSave}
                title={editingBranch ? "Editar Sucursal" : "Nueva Sucursal"}
                subtitle={
                    editingBranch
                        ? "Modifica los datos y configuración de la sucursal"
                        : "Completa los datos para registrar una nueva sucursal"
                }
                size="4xl"
                confirmText={editingBranch ? "Guardar Cambios" : "Crear Sucursal"}
                cancelText="Cancelar"
                isProcessing={false}
            >
                <div className="space-y-4">
                    {/* TABS DE SECCIONES DEL FORMULARIO */}
                    <div className="flex border-b border-gray-200 gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab("general")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "general"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <Store size={14} /> General y Ubicación
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("contact")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "contact"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <User size={14} /> Contacto y Horarios
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab("billing")}
                            className={`pb-2 px-3 text-xs font-bold uppercase transition border-b-2 flex items-center gap-1.5 ${activeTab === "billing"
                                ? "border-[#D12B2B] text-[#D12B2B]"
                                : "border-transparent text-gray-500 hover:text-gray-700"
                                }`}
                        >
                            <CreditCard size={14} /> Facturación y QR
                        </button>
                    </div>

                    {/* CONTENIDO DE TABS */}
                    {activeTab === "general" && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Código <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="ej. SUC-01"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                                    />
                                    {!formData.code && isModalOpen && (
                                        <p className="text-[11px] text-red-500 mt-1">El código es obligatorio</p>
                                    )}
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Nombre de la Sucursal <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        required
                                        type="text"
                                        placeholder="ej. Sucursal Miraflores"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                    {!formData.name && isModalOpen && (
                                        <p className="text-[11px] text-red-500 mt-1">El nombre es obligatorio</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Tipo de Sucursal <span className="text-red-500">*</span>
                                    </label>
                                    <Select
                                        value={formData.branchType}
                                        onValueChange={(val) =>
                                            setFormData({
                                                ...formData,
                                                branchType: val as BranchType,
                                                isMain: val === "PRINCIPAL" ? true : formData.isMain,
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Seleccione tipo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {BRANCH_TYPES.map((bt) => (
                                                <SelectItem key={bt.value} value={bt.value}>
                                                    {bt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Capacidad (Aforo)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        placeholder="ej. 60 personas"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.capacity || ""}
                                        onChange={(e) =>
                                            setFormData({ ...formData, capacity: parseInt(e.target.value) || 0 })
                                        }
                                    />
                                </div>

                                <div className="flex items-center pt-5">
                                    <label className="flex items-center gap-2 cursor-pointer bg-amber-50 p-2 rounded-md border border-amber-200 w-full hover:bg-amber-100 transition">
                                        <input
                                            type="checkbox"
                                            checked={formData.isMain}
                                            onChange={(e) => setFormData({ ...formData, isMain: e.target.checked })}
                                            className="w-4 h-4 text-[#D12B2B] rounded focus:ring-[#D12B2B]"
                                        />
                                        <div className="flex flex-col">
                                            <span className="text-xs font-bold text-amber-900">
                                                ¿Casa Matriz / Principal?
                                            </span>
                                            <span className="text-[10px] text-amber-700">
                                                Sucursal sede del restaurante
                                            </span>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Departamento <span className="text-red-500">*</span>
                                    </label>
                                    <Select
                                        value={formData.department}
                                        onValueChange={(val) => setFormData({ ...formData, department: val })}
                                    >
                                        <SelectTrigger className="w-full">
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
                                        placeholder="ej. La Paz"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Dirección Detallada
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej. Av. 6 de Agosto #2450, Esq. Pedro Salazar"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.address}
                                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                        Referencia
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="ej. Frente a la plaza, lado farmacia"
                                        className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                        value={formData.reference}
                                        onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                    Descripción / Observaciones
                                </label>
                                <textarea
                                    rows={2}
                                    placeholder="Notas adicionales sobre la sucursal..."
                                    className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B]"
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                />
                            </div>
                        </div>
                    )}

                    {activeTab === "contact" && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <User size={14} /> Administrador o Encargado de Sucursal
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Nombre del Encargado
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Carlos Morales"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.managerName}
                                            onChange={(e) => setFormData({ ...formData, managerName: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Teléfono / Celular del Encargado
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 77212345"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.managerPhone}
                                            onChange={(e) => setFormData({ ...formData, managerPhone: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <Phone size={14} /> Contacto de la Sucursal
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Teléfono Fijo / Central
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 2-2431234"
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
                                            placeholder="ej. miraflores@restaurante.com"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <Clock size={14} /> Horario de Atención
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Hora de Apertura
                                        </label>
                                        <input
                                            type="time"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.openingTime}
                                            onChange={(e) => setFormData({ ...formData, openingTime: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Hora de Cierre
                                        </label>
                                        <input
                                            type="time"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.closingTime}
                                            onChange={(e) => setFormData({ ...formData, closingTime: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === "billing" && (
                        <div className="space-y-4">
                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <Building2 size={14} /> Datos de Facturación (Opcional)
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            NIT / CI
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 1028475021"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.nit}
                                            onChange={(e) => setFormData({ ...formData, nit: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Razón Social / Nombre en Factura
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Empresa S.R.L."
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.billingName}
                                            onChange={(e) => setFormData({ ...formData, billingName: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                                <h4 className="text-xs font-bold text-slate-700 uppercase mb-3 flex items-center gap-1.5">
                                    <CreditCard size={14} /> Datos de Cobro QR (Opcional)
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Banco Destino QR
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Banco Unión"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.qrBankName}
                                            onChange={(e) => setFormData({ ...formData, qrBankName: e.target.value })}
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            N° Cuenta Bancaria
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. 1000004589234"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.qrAccountNumber}
                                            onChange={(e) =>
                                                setFormData({ ...formData, qrAccountNumber: e.target.value })
                                            }
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-700 uppercase mb-1">
                                            Titular de la Cuenta
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="ej. Juan Perez"
                                            className="w-full px-3 py-2 border border-gray-300 text-sm rounded focus:outline-none focus:ring-1 focus:ring-[#D12B2B] bg-white"
                                            value={formData.qrHolderName}
                                            onChange={(e) => setFormData({ ...formData, qrHolderName: e.target.value })}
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