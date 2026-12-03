"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Wallet,
  Plus,
  Search,
  Banknote,
  Coins,
  CheckCircle2,
  AlertCircle,
  Clock,
  User as UserIcon,
  FileText,
  Lock,
} from "lucide-react";
import {
  CashSession,
  CashDenomination,
  User,
  ToastType,
} from "@/types";
import {
  getCashSessions,
  getCashDenominations,
  createCashSession,
  updateCashSession,
  closeCashSession,
  deleteCashSession,
  DEFAULT_BOLIVIAN_DENOMINATIONS,
} from "@/services/cashService";
import { getUsers } from "@/services/usersService";
import ButtonGeneric from "@/components/common/button/ButtonGeneric";
import PageHeader from "@/components/page/header/PageHeader";
import { useAppSelector } from "@/store/store/hooks";
import {
  Column,
  GenericDataTable,
  TableActions,
} from "@/components/common/table/GenericDataTable";
import AlertDialogComponent from "@/components/common/alert/AlertDialogComponent";
import { AlertVariant } from "@/types/enum/alertVariant";
import { ResponsiveModal } from "@/components/common/modal/ResponsiveModal";
import CustomNotification from "@/components/common/toast/CustomNotification";
import { toast } from "sonner";
import { DateUtils } from "@/utils/date-utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/lib/dataBase/supabaseClient";

export default function CashSessionsPage() {
  const { user: currentUser } = useAppSelector((state) => state.auth);

  // Estados de datos
  const [sessions, setSessions] = useState<CashSession[]>([]);
  const [denominations, setDenominations] = useState<CashDenomination[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  // Filtros
  const today = DateUtils.obtenerTipoFechaBoliviaLocal();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [appliedFilters, setAppliedFilters] = useState({
    startDate: today,
    endDate: today,
    status: "all",
  });

  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modales
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [viewingSession, setViewingSession] = useState<CashSession | null>(null);
  const [editingSession, setEditingSession] = useState<CashSession | null>(null);
  const [sessionToClose, setSessionToClose] = useState<CashSession | null>(null);

  // Alerta de eliminación
  const [alertOpen, setAlertOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<number | null>(null);

  // Estado del formulario de Apertura / Edición
  const [selectedUserId, setSelectedUserId] = useState<number>(0);
  const [openingNotes, setOpeningNotes] = useState("");
  const [denominationQuantities, setDenominationQuantities] = useState<
    Record<number, number>
  >({});

  // Estado del formulario de Cierre / Arqueo
  const [closingNotes, setClosingNotes] = useState("");
  const [closingQuantities, setClosingQuantities] = useState<
    Record<number, number>
  >({});
  const [cashSalesDuringSession, setCashSalesDuringSession] = useState<number>(0);
  const [isEnableButton, setisEnableButton] = useState(false);

  // Carga inicial
  const loadData = async () => {
    try {
      setLoading(true);
      const [sessionsRes, denomRes, usersRes] = await Promise.all([
        getCashSessions(),
        getCashDenominations(),
        getUsers(),
      ]);

      if (sessionsRes.codigo === 200 && sessionsRes.contenido) {
        setSessions(sessionsRes.contenido);
      }
      if (denomRes.codigo === 200 && denomRes.contenido && denomRes.contenido.length > 0) {
        setDenominations(denomRes.contenido);
      } else {
        // Fallback seguro
        setDenominations(
          DEFAULT_BOLIVIAN_DENOMINATIONS.map((d) => ({
            id: d.id,
            groupId: 1,
            type: d.type,
            value: d.value,
            name: d.name,
            sortOrder: d.sort_order,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            state: true,
          }))
        );
      }
      if (usersRes) {
        setUsers(usersRes);
      }
    } catch (error) {
      console.error("Error al cargar datos de caja chica:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setisEnableButton(sessionStorage.getItem("groupName") === "4");
    loadData();
  }, []);

  // Denominaciones aseguradas (nunca vacías)
  const activeDenominations = useMemo(() => {
    if (denominations && denominations.length > 0) return denominations;
    return DEFAULT_BOLIVIAN_DENOMINATIONS.map((d) => ({
      id: d.id,
      groupId: 1,
      type: d.type,
      value: d.value,
      name: d.name,
      sortOrder: d.sort_order,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      state: true,
    }));
  }, [denominations]);

  // Separar denominaciones en Billetes y Monedas
  const billetes = useMemo(
    () => activeDenominations.filter((d) => d.type === "BILLETE"),
    [activeDenominations]
  );
  const monedas = useMemo(
    () => activeDenominations.filter((d) => d.type === "MONEDA"),
    [activeDenominations]
  );

  // Cálculo del total de apertura en tiempo real
  const totalCalculated = useMemo(() => {
    let total = 0;
    activeDenominations.forEach((d) => {
      const qty = denominationQuantities[d.id] || 0;
      total += qty * d.value;
    });
    return total;
  }, [activeDenominations, denominationQuantities]);

  // Cálculo del total de cierre en tiempo real
  const totalClosingCalculated = useMemo(() => {
    let total = 0;
    activeDenominations.forEach((d) => {
      const qty = closingQuantities[d.id] || 0;
      total += qty * d.value;
    });
    return total;
  }, [activeDenominations, closingQuantities]);

  // Monto esperado de cierre = monto apertura + ventas en efectivo
  const expectedClosingAmount = useMemo(() => {
    if (!sessionToClose) return 0;
    return sessionToClose.openingAmount + cashSalesDuringSession;
  }, [sessionToClose, cashSalesDuringSession]);

  // Diferencia de cierre = contado - esperado
  const closingDifference = useMemo(() => {
    return totalClosingCalculated - expectedClosingAmount;
  }, [totalClosingCalculated, expectedClosingAmount]);

  // Manejo de cambio de cantidad por denominación (Apertura)
  const handleQuantityChange = (denomId: number, valueStr: string) => {
    const val = parseInt(valueStr, 10);
    setDenominationQuantities((prev) => ({
      ...prev,
      [denomId]: isNaN(val) || val < 0 ? 0 : val,
    }));
  };

  // Manejo de cambio de cantidad por denominación (Cierre)
  const handleClosingQuantityChange = (denomId: number, valueStr: string) => {
    const val = parseInt(valueStr, 10);
    setClosingQuantities((prev) => ({
      ...prev,
      [denomId]: isNaN(val) || val < 0 ? 0 : val,
    }));
  };

  // Abrir modal de nuevo registro
  const handleOpenCreateModal = () => {
    setEditingSession(null);
    setSelectedUserId(currentUser?.id || (users[0]?.id ? Number(users[0].id) : 0));
    setOpeningNotes("");
    const initialQtyMap: Record<number, number> = {};
    activeDenominations.forEach((d) => {
      initialQtyMap[d.id] = 0;
    });
    setDenominationQuantities(initialQtyMap);
    setIsFormModalOpen(true);
  };

  // Abrir modal de edición
  const handleOpenEditModal = (session: CashSession) => {
    setEditingSession(session);
    setSelectedUserId(session.userId);
    setOpeningNotes(session.openingNotes || "");

    const qtyMap: Record<number, number> = {};
    activeDenominations.forEach((d) => {
      qtyMap[d.id] = 0;
    });

    if (session.details && session.details.length > 0) {
      session.details
        .filter((d) => d.phase === "APERTURA")
        .forEach((detail) => {
          qtyMap[detail.cashDenominationId] = detail.quantity;
        });
    }
    setDenominationQuantities(qtyMap);
    setIsFormModalOpen(true);
  };

  // Abrir modal de visualización
  const handleOpenViewModal = (session: CashSession) => {
    setViewingSession(session);
    setIsViewModalOpen(true);
  };

  // Abrir modal de Cierre de Caja
  const handleOpenCloseModal = async (session: CashSession) => {
    setSessionToClose(session);
    setClosingNotes("");
    const initCloseMap: Record<number, number> = {};
    activeDenominations.forEach((d) => {
      initCloseMap[d.id] = 0;
    });
    setClosingQuantities(initCloseMap);

    // Consultar ventas en efectivo desde la fecha de apertura
    try {
      const { data: salesData } = await supabase
        .from("sales")
        .select("total, paymentType")
        .eq("state", true)
        .gte("createdAt", session.openingDate);

      let cashSum = 0;
      (salesData || []).forEach((s: any) => {
        if (s.paymentType === "cash") {
          cashSum += Number(s.total || 0);
        }
      });
      setCashSalesDuringSession(cashSum);
    } catch (err) {
      console.warn("No se pudieron cargar ventas para el cierre:", err);
      setCashSalesDuringSession(0);
    }

    setIsCloseModalOpen(true);
  };

  // Cerrar modal de formulario
  const handleCloseFormModal = () => {
    setIsFormModalOpen(false);
    setEditingSession(null);
  };

  // Guardar (Crear o Actualizar Apertura)
  const handleSaveSession = async () => {
    if (!selectedUserId) {
      toast.custom((t) => (
        <CustomNotification
          t={t}
          body={{
            type: ToastType.Fail,
            message: "Campo requerido",
            description: "Debes seleccionar un operador responsable",
          }}
        />
      ));
      return;
    }

    if (totalCalculated <= 0) {
      toast.custom((t) => (
        <CustomNotification
          t={t}
          body={{
            type: ToastType.Warning,
            message: "Atención",
            description: "Debes ingresar al menos una cantidad de billetes o monedas",
          }}
        />
      ));
      return;
    }

    const selectedUserObj = users.find((u) => Number(u.id) === Number(selectedUserId));
    const assignedUserName =
      selectedUserObj?.fullName || selectedUserObj?.username || "Operador";

    const detailsArray = activeDenominations
      .map((d) => {
        const qty = denominationQuantities[d.id] || 0;
        return {
          cashDenominationId: d.id,
          quantity: qty,
          subtotal: Number((qty * d.value).toFixed(2)),
        };
      })
      .filter((d) => d.quantity > 0);

    try {
      if (editingSession) {
        const res = await updateCashSession(editingSession.id, {
          userId: selectedUserId,
          userName: assignedUserName,
          openingAmount: Number(totalCalculated.toFixed(2)),
          openingNotes: openingNotes.trim() || undefined,
          details: detailsArray,
        });

        if (res.codigo === 200) {
          toast.custom((t) => (
            <CustomNotification
              t={t}
              body={{
                type: ToastType.Successfully,
                message: "Éxito",
                description: "Caja Chica actualizada correctamente",
              }}
            />
          ));
          handleCloseFormModal();
          loadData();
        } else {
          toast.error(res.mensaje || "No se pudo actualizar la Caja Chica");
        }
      } else {
        const res = await createCashSession({
          userId: selectedUserId,
          userName: assignedUserName,
          openingAmount: Number(totalCalculated.toFixed(2)),
          openingNotes: openingNotes.trim() || undefined,
          details: detailsArray,
        });

        if (res.codigo === 200) {
          toast.custom((t) => (
            <CustomNotification
              t={t}
              body={{
                type: ToastType.Successfully,
                message: "Éxito",
                description: "Caja Chica registrada con éxito",
              }}
            />
          ));
          handleCloseFormModal();
          loadData();
        } else {
          toast.error(res.mensaje || "No se pudo registrar la Caja Chica");
        }
      }
    } catch (error: any) {
      console.error("Error al guardar sesión de caja:", error);
      toast.error("Ocurrió un error inesperado al guardar la Caja Chica");
    }
  };

  // Guardar Cierre de Caja
  const handleSaveCloseSession = async () => {
    if (!sessionToClose) return;

    const detailsArray = activeDenominations
      .map((d) => {
        const qty = closingQuantities[d.id] || 0;
        return {
          cashDenominationId: d.id,
          quantity: qty,
          subtotal: Number((qty * d.value).toFixed(2)),
        };
      })
      .filter((d) => d.quantity > 0);

    try {
      const res = await closeCashSession(sessionToClose.id, {
        closingNotes: closingNotes.trim() || undefined,
        details: detailsArray,
      });

      if (res.codigo === 200) {
        toast.custom((t) => (
          <CustomNotification
            t={t}
            body={{
              type: ToastType.Successfully,
              message: "Caja Cerrada",
              description: `Caja Chica #${sessionToClose.id} cerrada correctamente`,
            }}
          />
        ));
        setIsCloseModalOpen(false);
        setSessionToClose(null);
        loadData();
      } else {
        toast.error(res.mensaje || "No se pudo cerrar la Caja Chica");
      }
    } catch (error: any) {
      console.error("Error al cerrar caja:", error);
      toast.error("Ocurrió un error al cerrar la caja");
    }
  };

  // Confirmar eliminación
  const handleConfirmDelete = async () => {
    if (sessionToDelete !== null) {
      try {
        const res = await deleteCashSession(sessionToDelete);
        if (res.codigo === 200) {
          toast.custom((t) => (
            <CustomNotification
              t={t}
              body={{
                type: ToastType.Successfully,
                message: "Éxito",
                description: "Caja Chica anulada correctamente",
              }}
            />
          ));
          loadData();
        } else {
          toast.error(res.mensaje || "No se pudo anular la Caja Chica");
        }
      } catch (error) {
        console.error("Error al anular caja:", error);
      } finally {
        setSessionToDelete(null);
        setAlertOpen(false);
      }
    }
  };

  // Filtrado de sesiones
  const filteredSessions = useMemo(() => {
    return sessions
      .filter((s) => {
        if (!s.openingDate) return false;
        const sDate = s.openingDate.split("T")[0];

        const dateMatch =
          (!appliedFilters.startDate || sDate >= appliedFilters.startDate) &&
          (!appliedFilters.endDate || sDate <= appliedFilters.endDate);

        const statusMatch =
          appliedFilters.status === "all" || s.status === appliedFilters.status;

        const term = searchTerm.toLowerCase().trim();
        const searchMatch =
          !term ||
          (s.userName && s.userName.toLowerCase().includes(term)) ||
          (s.openingNotes && s.openingNotes.toLowerCase().includes(term)) ||
          `#${s.id}`.includes(term);

        return dateMatch && statusMatch && searchMatch;
      })
      .sort(
        (a, b) =>
          new Date(b.openingDate).getTime() - new Date(a.openingDate).getTime()
      );
  }, [sessions, appliedFilters, searchTerm]);

  // KPIs
  const totalOpenAmount = useMemo(() => {
    return filteredSessions
      .filter((s) => s.status === "ABIERTA")
      .reduce((acc, s) => acc + s.openingAmount, 0);
  }, [filteredSessions]);

  const openSessionsCount = useMemo(() => {
    return filteredSessions.filter((s) => s.status === "ABIERTA").length;
  }, [filteredSessions]);

  const closedSessionsCount = useMemo(() => {
    return filteredSessions.filter((s) => s.status === "CERRADA").length;
  }, [filteredSessions]);

  // Paginación
  const totalPages = Math.ceil(filteredSessions.length / itemsPerPage);
  const paginatedSessions = useMemo(() => {
    return filteredSessions.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredSessions, currentPage]);

  // Columnas para GenericDataTable
  const columns: Column<CashSession>[] = [
    {
      header: "Nro.",
      accessor: (item) => (
        <span className="font-bold text-[#052A3D]">#{item.id}</span>
      ),
    },
    {
      header: "Fecha y Hora Apertura",
      accessor: (item) => (
        <div className="flex flex-col">
          <span className="font-medium text-slate-800">
            {new Date(item.openingDate).toLocaleDateString("es-BO")}
          </span>
          <span className="text-xs text-muted-foreground">
            {new Date(item.openingDate).toLocaleTimeString("es-BO", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
      ),
    },
    {
      header: "Operador Responsable",
      accessor: (item) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs border border-slate-200">
            {item.userName ? item.userName.charAt(0).toUpperCase() : "U"}
          </div>
          <span className="font-semibold text-slate-800">
            {item.userName || `Usuario ${item.userId}`}
          </span>
        </div>
      ),
    },
    {
      header: "Monto Inicial (Bs)",
      accessor: (item) => (
        <div className="flex flex-col">
          <span className="text-base font-black text-[#052A3D]">
            Bs {item.openingAmount.toLocaleString("es-BO", { minimumFractionDigits: 2 })}
          </span>
          {item.details && item.details.length > 0 && (
            <span className="text-[10px] text-muted-foreground">
              {item.details.length} cortes registrados
            </span>
          )}
        </div>
      ),
    },
    {
      header: "Estado",
      accessor: (item) => {
        if (item.status === "ABIERTA") {
          return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              ABIERTA
            </span>
          );
        }
        if (item.status === "CERRADA") {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
              CERRADA
            </span>
          );
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200">
            ANULADA
          </span>
        );
      },
    },
    {
      header: "Arqueo / Cierre",
      accessor: (item) => {
        if (item.status === "ABIERTA") {
          return (
            <button
              onClick={() => handleOpenCloseModal(item)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition active:scale-95 cursor-pointer"
              title="Realizar arqueo y cerrar caja"
            >
              <Lock size={12} />
              Cerrar Caja
            </button>
          );
        }
        if (item.status === "CERRADA") {
          const diff = item.difference ?? 0;
          return (
            <div className="flex flex-col text-xs">
              <span className="font-bold text-slate-700">
                Final: Bs {(item.closingAmount ?? 0).toFixed(2)}
              </span>
              <span
                className={`font-semibold text-[10px] ${diff === 0
                  ? "text-emerald-600"
                  : diff > 0
                    ? "text-blue-600"
                    : "text-red-600"
                  }`}
              >
                {diff === 0
                  ? "Cuadrada (0.00)"
                  : diff > 0
                    ? `Sobrante (+${diff.toFixed(2)})`
                    : `Faltante (${diff.toFixed(2)})`}
              </span>
            </div>
          );
        }
        return <span className="text-xs text-slate-400">-</span>;
      },
    },
    {
      header: "Observaciones",
      accessor: (item) => (
        <span
          className="text-xs text-slate-600 truncate max-w-[160px] block"
          title={item.openingNotes || ""}
        >
          {item.openingNotes || "-"}
        </span>
      ),
    },
  ];

  const actions: TableActions<CashSession> = {
    onView: (item) => handleOpenViewModal(item),
    onEdit: (item) => {
      if (item.status !== "ABIERTA") {
        toast.error("Solo se pueden editar sesiones que estén en estado ABIERTA");
        return;
      }
      handleOpenEditModal(item);
    },
    onDelete: (item) => {
      setSessionToDelete(item.id);
      setAlertOpen(true);
    },
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestión de Caja Chica"
        subtitle="Control de apertura, cambio inicial y arqueo de caja para operadores"
        action={
          <div className="w-50">
            <ButtonGeneric onClick={handleOpenCreateModal} disabled={isEnableButton}>
              Nueva Registro
            </ButtonGeneric>
          </div>
        }
      />

      {/* PANEL INFORMATIVO & KPIS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card Principal con Degradado Institucional */}
        {/* <div className="lg:col-span-1">
          <div className="relative overflow-hidden rounded-xl p-5 text-white shadow-xl bg-gradient-to-br from-[#052A3D] via-[#0b3f5c] to-[#052A3D]">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-yellow-400/20 rounded-full blur-2xl" />

            <div className="relative z-10 mb-3 flex flex-col items-center">
              <p className="text-xs uppercase tracking-wider opacity-80 flex items-center gap-1.5">
                <Wallet size={14} className="text-yellow-400" />
                Cajas Abiertas
              </p>
              <h2 className="text-3xl font-black text-[#facc15] tracking-tight mt-1">
                Bs {totalOpenAmount.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-2 text-center pt-2 border-t border-white/10">
              <div>
                <p className="text-[10px] uppercase opacity-70">Activas</p>
                <p className="text-base font-bold text-emerald-400">
                  {openSessionsCount}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase opacity-70">Cerradas</p>
                <p className="text-base font-bold text-slate-300">
                  {closedSessionsCount}
                </p>
              </div>
            </div>
          </div>
        </div> */}

        {/* FILTROS Y BÚSQUEDA */}
        <div className="lg:col-span-3 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Buscador de texto */}
            <div className="relative">
              <label className="text-sm font-medium block mb-1">
                Buscar por Operador u Observación
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Ej: Juan, Turno mañana, #1..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-gray-50 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-[#052A3D] focus:bg-white transition"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                />
              </div>
            </div>

            {/* Select de filtro por estado */}
            <div>
              <label className="text-sm font-medium block mb-1">
                Filtrar por Estado
              </label>
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setAppliedFilters((prev) => ({ ...prev, status: val }));
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-full bg-gray-50 border-gray-200 shadow-sm">
                  <SelectValue placeholder="Todos los estados" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="ABIERTA">Cajas Abiertas</SelectItem>
                  <SelectItem value="CERRADA">Cajas Cerradas</SelectItem>
                  <SelectItem value="ANULADA">Cajas Anuladas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="text-sm font-medium">Fecha inicio</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border rounded-md p-2 bg-gray-50 text-sm focus:outline-none focus:ring-1 focus:ring-[#052A3D]"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Fecha fin</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border rounded-md p-2 bg-gray-50 text-sm focus:outline-none focus:ring-1 focus:ring-[#052A3D]"
              />
            </div>
            <ButtonGeneric
              variant="primaryRed"
              onClick={() => {
                setCurrentPage(1);
                setAppliedFilters({
                  startDate,
                  endDate,
                  status: statusFilter,
                });
              }}
            >
              Filtrar Registros
            </ButtonGeneric>
          </div>
        </div>
      </div>

      {/* TABLA PRINCIPAL DE CAJAS CHICAS */}
      <div className="space-y-4">
        <GenericDataTable
          columns={columns}
          data={paginatedSessions}
          actions={actions}
          showActions={true}
          rowKey="id"
          pagination={{
            currentPage,
            totalPages,
            totalItems: filteredSessions.length,
            itemsPerPage,
            onPageChange: (page) => setCurrentPage(page),
          }}
        />

        {/* DIÁLOGO DE CONFIRMACIÓN DE ANULACIÓN */}
        <AlertDialogComponent
          isOpen={alertOpen}
          onClose={() => {
            setAlertOpen(false);
            setSessionToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
          variant={AlertVariant.DANGER}
          title="Anular registro de Caja Chica"
          message="¿Estás seguro de que deseas anular esta caja chica? Esta acción cambiará el estado de la sesión."
          confirmText="Anular Caja"
          cancelText="Cancelar"
        />
      </div>

      {/* MODAL DE APERTURA / EDICIÓN DE CAJA CHICA */}
      <ResponsiveModal
        isOpen={isFormModalOpen}
        onClose={handleCloseFormModal}
        onConfirm={handleSaveSession}
        title={editingSession ? "Editar Caja Chica" : "Nueva Caja Chica (Apertura)"}
        subtitle={
          editingSession
            ? `Modificando registro #${editingSession.id}`
            : "Registra el cambio y efectivo inicial entregado al operador"
        }
        size="xl"
        confirmText={editingSession ? "Guardar Cambios" : "Abrir Caja Chica"}
        cancelText="Cancelar"
      >
        <div className="space-y-2">
          {/* TARJETA DESTACADA DEL TOTAL EN TIEMPO REAL */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-[#052A3D] to-[#0b3f5c] text-white shadow-md">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-white/10 text-yellow-400">
                <Wallet size={24} />
              </div>
              <div>
                <p className="text-xs uppercase font-medium text-slate-300">
                  Total Efectivo Inicial
                </p>
                <p className="text-xs text-white/70">
                  Calculado automáticamente según el desglose de cortes
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-2xl sm:text-3xl font-black text-[#facc15] font-mono">
                Bs {totalCalculated.toLocaleString("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
          {/* SELECCIÓN DE OPERADOR Y NOTAS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
            <div>
              <label className="text-xs font-bold uppercase text-slate-600 block mb-1">
                Operador Responsable *
              </label>
              <Select
                value={String(selectedUserId)}
                onValueChange={(val) => setSelectedUserId(parseInt(val, 10))}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Seleccionar operador" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.fullName || u.username} ({u.role || "Operador"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-600 block mb-1">
                Observaciones / Notas
              </label>
              <input
                type="text"
                value={openingNotes}
                onChange={(e) => setOpeningNotes(e.target.value)}
                placeholder="Ej: Cambio para turno de la mañana..."
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#052A3D]"
              />
            </div>
          </div>



          {/* GRILLA DE DENOMINACIONES (BILLETES Y MONEDAS) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-h-[50vh] overflow-y-auto pr-1">
            {/* SECCIÓN BILLETES */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Banknote className="text-emerald-600" size={18} />
                <h4 className="text-xs font-black text-[#052A3D] uppercase tracking-wide">
                  Billetes (Cortes)
                </h4>
              </div>

              <div className="space-y-1">
                {billetes.map((b) => {
                  const qty = denominationQuantities[b.id] || 0;
                  const subtotal = qty * b.value;
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-xs font-mono">
                          {b.value} Bs
                        </span>
                        {/* <span className="text-xs font-medium text-slate-700">
                          {b.name}
                        </span> */}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={qty === 0 ? "" : qty}
                            onChange={(e) =>
                              handleQuantityChange(b.id, e.target.value)
                            }
                            placeholder="0"
                            className="w-16 border border-slate-300 rounded-md py-1 px-2 text-center text-sm font-bold bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                          />
                          <span className="text-xs text-slate-400 font-medium">
                            uds
                          </span>
                        </div>
                        <span className="w-20 text-right text-xs font-bold text-[#052A3D] font-mono">
                          Bs {subtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SECCIÓN MONEDAS */}
            <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                <Coins className="text-amber-500" size={18} />
                <h4 className="text-xs font-black text-[#052A3D] uppercase tracking-wide">
                  Monedas (Cortes)
                </h4>
              </div>

              <div className="space-y-1">
                {monedas.map((m) => {
                  const qty = denominationQuantities[m.id] || 0;
                  const subtotal = qty * m.value;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50/80 border border-slate-100 hover:border-slate-200 transition"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-xs font-mono">
                          {m.value >= 1 ? `${m.value} Bs` : `${(m.value * 100).toFixed(0)} c`}
                        </span>
                        {/* <span className="text-xs font-medium text-slate-700">
                          {m.name}
                        </span> */}
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={qty === 0 ? "" : qty}
                            onChange={(e) =>
                              handleQuantityChange(m.id, e.target.value)
                            }
                            placeholder="0"
                            className="w-16 border border-slate-300 rounded-md py-1 px-2 text-center text-sm font-bold bg-white focus:outline-none focus:ring-1 focus:ring-amber-500"
                          />
                          <span className="text-xs text-slate-400 font-medium">
                            uds
                          </span>
                        </div>
                        <span className="w-20 text-right text-xs font-bold text-[#052A3D] font-mono">
                          Bs {subtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </ResponsiveModal>

      {/* MODAL DE CIERRE / ARQUEO DE CAJA */}
      <ResponsiveModal
        isOpen={isCloseModalOpen}
        onClose={() => {
          setIsCloseModalOpen(false);
          setSessionToClose(null);
        }}
        onConfirm={handleSaveCloseSession}
        title={`Arqueo y Cierre de Caja Chica #${sessionToClose?.id || ""}`}
        subtitle="Ingresa el conteo físico de billetes y monedas que quedan en caja"
        size="xl"
        confirmText="Confirmar Cierre de Caja"
        cancelText="Cancelar"
      >
        {sessionToClose && (
          <div className="space-y-4">
            {/* TARJETAS DE COMPARACIÓN (APERTURA, VENTAS, ESPERADO) */}
            {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-slate-500 block">Monto Apertura:</span>
                <span className="font-bold text-slate-800 text-sm font-mono">
                  Bs {sessionToClose.openingAmount.toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-slate-500 block">Ventas Efectivo:</span>
                <span className="font-bold text-emerald-600 text-sm font-mono">
                  + Bs {cashSalesDuringSession.toFixed(2)}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-slate-500 block">Total Esperado en Caja:</span>
                <span className="font-black text-[#052A3D] text-sm font-mono">
                  Bs {expectedClosingAmount.toFixed(2)}
                </span>
              </div>
            </div> */}

            {/* TARJETA RESULTADO EN TIEMPO REAL */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-r from-[#052A3D] to-[#0b3f5c] text-white shadow-md">
              <div>
                <p className="text-xs uppercase text-slate-300">Total Contado Físicamente</p>
                <span className="text-2xl sm:text-3xl font-black text-[#facc15] font-mono">
                  Bs {totalClosingCalculated.toFixed(2)}
                </span>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase text-slate-300">Diferencia</p>
                <span
                  className={`text-xl sm:text-2xl font-black font-mono ${closingDifference === 0
                    ? "text-emerald-400"
                    : closingDifference > 0
                      ? "text-blue-300"
                      : "text-red-400"
                    }`}
                >
                  {closingDifference === 0
                    ? "Bs 0.00 (Cuadrada)"
                    : closingDifference > 0
                      ? `+ Bs ${closingDifference.toFixed(2)} (Sobrante)`
                      : `- Bs ${Math.abs(closingDifference).toFixed(2)} (Faltante)`}
                </span>
              </div>
            </div>

            {/* NOTAS DE CIERRE */}
            <div>
              <label className="text-xs font-bold uppercase text-slate-600 block mb-1">
                Observaciones del Cierre
              </label>
              <input
                type="text"
                value={closingNotes}
                onChange={(e) => setClosingNotes(e.target.value)}
                placeholder="Ej: Turno cerrado sin novedades, entrega conforme..."
                className="w-full border border-slate-200 rounded-md px-3 py-2 text-sm bg-white focus:outline-none focus:ring-1 focus:ring-[#052A3D]"
              />
            </div>

            {/* GRILLA DE CONTEO FÍSICO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-h-[40vh] overflow-y-auto pr-1">
              {/* Billetes */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Banknote className="text-emerald-600" size={18} />
                  <h4 className="text-xs font-black text-[#052A3D] uppercase tracking-wide">
                    Billetes en Caja
                  </h4>
                </div>
                {billetes.map((b) => {
                  const qty = closingQuantities[b.id] || 0;
                  const subtotal = qty * b.value;
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <span className="font-bold text-xs font-mono text-emerald-800">
                        {b.value} Bs
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={qty === 0 ? "" : qty}
                          onChange={(e) =>
                            handleClosingQuantityChange(b.id, e.target.value)
                          }
                          placeholder="0"
                          className="w-16 border border-slate-300 rounded-md py-1 px-2 text-center text-sm font-bold bg-white"
                        />
                        <span className="w-20 text-right text-xs font-bold text-[#052A3D] font-mono">
                          Bs {subtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Monedas */}
              <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-2.5">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                  <Coins className="text-amber-500" size={18} />
                  <h4 className="text-xs font-black text-[#052A3D] uppercase tracking-wide">
                    Monedas en Caja
                  </h4>
                </div>
                {monedas.map((m) => {
                  const qty = closingQuantities[m.id] || 0;
                  const subtotal = qty * m.value;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-50 border border-slate-100"
                    >
                      <span className="font-bold text-xs font-mono text-amber-800">
                        {m.value >= 1 ? `${m.value} Bs` : `${(m.value * 100).toFixed(0)} c`}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={qty === 0 ? "" : qty}
                          onChange={(e) =>
                            handleClosingQuantityChange(m.id, e.target.value)
                          }
                          placeholder="0"
                          className="w-16 border border-slate-300 rounded-md py-1 px-2 text-center text-sm font-bold bg-white"
                        />
                        <span className="w-20 text-right text-xs font-bold text-[#052A3D] font-mono">
                          Bs {subtotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </ResponsiveModal>

      {/* MODAL DE VISUALIZACIÓN DE DETALLE */}
      <ResponsiveModal
        isOpen={isViewModalOpen}
        onClose={() => {
          setIsViewModalOpen(false);
          setViewingSession(null);
        }}
        title={`Detalle de Caja Chica #${viewingSession?.id || ""}`}
        subtitle="Información completa del cambio inicial y desglose por denominación"
        size="md"
        confirmText="Cerrar"
        cancelText=""
        onConfirm={() => {
          setIsViewModalOpen(false);
          setViewingSession(null);
        }}
      >
        {viewingSession && (
          <div className="space-y-4">
            {/* Tarjeta resumen de cabecera */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Operador Responsable:</span>
                <span className="font-bold text-slate-800 text-sm">
                  {viewingSession.userName || `Usuario #${viewingSession.userId}`}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Fecha de Apertura:</span>
                <span className="font-medium text-slate-700">
                  {new Date(viewingSession.openingDate).toLocaleString("es-BO")}
                </span>
              </div>
              {viewingSession.closingDate && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Fecha de Cierre:</span>
                  <span className="font-medium text-slate-700">
                    {new Date(viewingSession.closingDate).toLocaleString("es-BO")}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Estado de Caja:</span>
                <span
                  className={`font-bold px-2 py-0.5 rounded text-[11px] ${viewingSession.status === "ABIERTA"
                    ? "bg-emerald-100 text-emerald-800"
                    : viewingSession.status === "CERRADA"
                      ? "bg-slate-200 text-slate-700"
                      : "bg-red-100 text-red-800"
                    }`}
                >
                  {viewingSession.status}
                </span>
              </div>
              {viewingSession.openingNotes && (
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-slate-500 block mb-0.5">Observaciones Apertura:</span>
                  <p className="text-slate-700 italic">
                    "{viewingSession.openingNotes}"
                  </p>
                </div>
              )}
              {viewingSession.closingNotes && (
                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-slate-500 block mb-0.5">Observaciones Cierre:</span>
                  <p className="text-slate-700 italic">
                    "{viewingSession.closingNotes}"
                  </p>
                </div>
              )}
            </div>

            {/* Totales Destacados */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[10px] font-bold text-emerald-900 uppercase block">
                  Monto Apertura
                </span>
                <span className="text-lg font-black text-emerald-700 font-mono">
                  Bs {viewingSession.openingAmount.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-700 uppercase block">
                  Monto Cierre
                </span>
                <span className="text-lg font-black text-[#052A3D] font-mono">
                  {viewingSession.closingAmount !== null && viewingSession.closingAmount !== undefined
                    ? `Bs ${viewingSession.closingAmount.toFixed(2)}`
                    : "Pendiente"}
                </span>
              </div>
            </div>

            {/* Tabla de Desglose */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-100 border-b border-slate-200 text-xs font-bold text-slate-700 uppercase">
                Desglose Registrado
              </div>
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="p-2.5 px-3">Corte / Denominación</th>
                    <th className="p-2.5 px-3 text-center">Fase</th>
                    <th className="p-2.5 px-3 text-center">Cantidad</th>
                    <th className="p-2.5 px-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {viewingSession.details &&
                    viewingSession.details.filter((d) => d.quantity > 0).length > 0 ? (
                    viewingSession.details
                      .filter((d) => d.quantity > 0)
                      .map((d) => (
                        <tr key={d.id} className="hover:bg-slate-50/50">
                          <td className="p-2.5 px-3 font-semibold text-slate-800">
                            {d.denomination?.name || `Corte #${d.cashDenominationId}`}
                          </td>
                          <td className="p-2.5 px-3 text-center">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${d.phase === "APERTURA"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-blue-50 text-blue-700"
                                }`}
                            >
                              {d.phase}
                            </span>
                          </td>
                          <td className="p-2.5 px-3 text-center font-bold text-slate-700 font-mono">
                            {d.quantity}x
                          </td>
                          <td className="p-2.5 px-3 text-right font-bold text-[#052A3D] font-mono">
                            Bs {d.subtotal.toFixed(2)}
                          </td>
                        </tr>
                      ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="p-4 text-center text-slate-400 italic">
                        No se registraron detalles de denominaciones para esta sesión.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
}
