import { BaseModal } from "@/components/ui/Modal/BaseModal";
import { BolivianCashCuts, CartItem, User } from "@/types";
import { ButtonGeneric } from "@/components/common/button/ButtonGeneric";
import { ChevronDown, ChevronRight, Save, Search, UserPlus, X } from "lucide-react";
import { STYLE_INTERNAL } from "@/lib/constants/constantStyle";
import { storage } from "@/lib/storage";
import { Fragment, useEffect, useRef, useState } from "react";
import { OrderTypeEnum } from "@/types/enum/orderTypeEnum";
import { ResponsiveModal } from "./ResponsiveModal";
import { useAppDispatch, useAppSelector } from "@/store/store/hooks";
import { setPaymentType } from "@/store/store/slices/cartSlice";

interface SaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  total: number;
  amountPaid: number;
  changeReturned: number;
  setAmountPaid: (value: number) => void;
  onConfirm: () => void;
  isProcessing: boolean;
  needsInvoice: boolean;
  setNeedsInvoice: (val: boolean) => void;
  selectedClient: User | null;
  setSelectedClient: (user: User | null) => void;
  onOpenCreateClientModal: () => void;
  changeSubTotal: (newItem: CartItem[]) => void;
  isEditMode: boolean;
  setIsEditMode: React.Dispatch<React.SetStateAction<boolean>>;
  orderType: OrderTypeEnum;
  setOrderType: React.Dispatch<React.SetStateAction<OrderTypeEnum>>;
  isEditingSale?: boolean;
  tableNumber: number;
  setTableNumber: (value: number) => void;
}

export function GenericModal({
  isOpen,
  onClose,
  items,
  total,
  amountPaid,
  changeReturned,
  setAmountPaid,
  onConfirm,
  isProcessing,
  needsInvoice,
  setNeedsInvoice,
  selectedClient,
  setSelectedClient,
  onOpenCreateClientModal,
  changeSubTotal,
  isEditMode,
  setIsEditMode,
  orderType,
  setOrderType,
  isEditingSale = false,
  tableNumber,
  setTableNumber
}: SaleModalProps) {
  const dispatch = useAppDispatch();
  const [isNewClient, setIsNewClient] = useState(false);
  const [editableItems, setEditableItems] = useState<CartItem[]>(items);
  const [isLocked, setIsLocked] = useState(false);
  const [expandedItems, setExpandedItems] = useState<number[]>([]);
  const [expandedDetails, setExpandedDetails] = useState<string[]>([]);
  const [isTableMenuOpen, setIsTableMenuOpen] = useState(false);
  const tableMenuRef = useRef<HTMLDivElement>(null);

  const { paymentType } = useAppSelector((state) => ({
    paymentType: state.cart.paymentType,
  })) as {
    paymentType: string;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (tableMenuRef.current && !tableMenuRef.current.contains(event.target as Node)) {
        setIsTableMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchClient = (query: string) => {
    if (!query || query.length < 3) {
      setSelectedClient(null);
      return;
    }

    const users = storage.getCollection<any>("users") ?? [];

    const search = query.toLowerCase();

    const found = users.find((u: any) => {
      const fullName = (u.full_name || u.fullName || "")
        .toString()
        .toLowerCase();
      const email = (u.email || "").toString().toLowerCase();
      const document = (u.document || u.nit || u.ci || "")
        .toString()
        .toLowerCase();

      return (
        fullName.includes(search) ||
        email.includes(search) ||
        document.includes(search)
      );
    });

    if (found) {
      setSelectedClient({
        id: found.id_user,
        username: "S/N",
        password: "S/N",
        address: "S/N",
        phone: "S/N",
        nit: found.nit === null || undefined ? "S/N" : found.nit,
        avatarUrl: "S/N",
        roleId: 1,
        groupId: 1,
        groupCode: "1",
        createdAt: Date.now().toString(),
        updatedAt: Date.now().toString(),
        state: true,
        fullName: found.full_name ?? found.fullName ?? "",
        document: "",
        email: found.email,
      });
    } else {
      setSelectedClient(null);
    }
  };

  const handleSaveModifications = () => {
    const normalizedItems = editableItems.map((item) => {
      if (item.modifiedSubtotal !== undefined || item.reasonModification !== undefined) {
        return {
          ...item,
          reasonModification: item.reasonModification?.trim() || "Venta Modificada",
        };
      }
      return item;
    });
    const newTotal = normalizedItems.reduce(
      (sum, item) =>
        sum + (item.modifiedSubtotal ?? item.price * item.quantity),
      0,
    );
    setIsLocked(true);
    changeSubTotal(normalizedItems);
    setEditableItems(normalizedItems);
    setIsEditMode(false);
  };

  const toggleItem = (id: number) => {
    setExpandedItems(prev =>
      prev.includes(id)
        ? prev.filter(x => x !== id)
        : [...prev, id]
    );
  };

  const toggleDetail = (key: string) => {
    setExpandedDetails(prev =>
      prev.includes(key)
        ? prev.filter(x => x !== key)
        : [...prev, key]
    );
  };

  useEffect(() => {
    setEditableItems(items);
    console.log('revisionn joder:' + JSON.stringify(items));
  }, [items]);

  return (
    <ResponsiveModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title={isEditingSale ? "Actualizar Venta" : "Confirmar Venta"}
      subtitle={isEditingSale ? "Revisa los cambios antes de actualizar la venta." : "Revisa los detalles antes de completar la transacción."}
      size="4xl"
      confirmText={isProcessing ? "Procesando..." : (isEditingSale ? "Actualizar Venta" : "Confirmar")}
      cancelText="Cancelar"
      isProcessing={isProcessing || isEditMode}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* SECCIÓN 1 (IZQUIERDA): Tabla de Productos */}
        <div className="max-h-[60vh] lg:max-h-[500px] overflow-y-auto border rounded-sm">
          <table className="w-full text-sm text-left">
            <thead className="sticky top-0 bg-gray-100/95 backdrop-blur-sm text-gray-800 border-b shadow-sm z-10">
              <tr>
                <th className="p-2">Producto</th>
                <th className="p-2 text-center">Cant.</th>
                {!isEditMode && <th className="p-2 text-right">Subtotal</th>}

                {isEditMode && (
                  <>
                    <th className="p-2 text-left">Razón</th>
                    <th className="p-2 text-right">Nuevo Subtotal</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {editableItems.map((item) => {
                const isExpanded = expandedItems.includes(item.id);
                return (
                  <Fragment key={item.id}>
                    <tr className="border-b hover:bg-gray-50 transition-colors">
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {item.cartItemDetail?.length ? (
                            <button
                              onClick={() => toggleItem(item.id)}
                              className="text-gray-500 hover:text-blue-600"
                            >
                              {isExpanded ? (
                                <ChevronDown size={18} />
                              ) : (
                                <ChevronRight size={18} />
                              )}
                            </button>
                          ) : (
                            <div className="w-[18px]" />
                          )}

                          <span className="font-medium">
                            {item.name}
                          </span>
                        </div>
                      </td>

                      <td className="p-2 text-center">
                        <span className="inline-flex items-center justify-center min-w-[24px] px-2 py-1 text-xs font-semibold bg-gray-100 rounded-md">
                          {item.quantity}
                        </span>
                      </td>

                      {!isEditMode && (
                        <td className="p-2 text-right">
                          Bs {(item.modifiedSubtotal ?? item.price * item.quantity).toLocaleString()}
                        </td>
                      )}

                      {isEditMode && (
                        <>
                          <td className="p-2">
                            <input
                              type="text"
                              value={item.reasonModification ?? ""}
                              onChange={(e) => {
                                const value = e.target.value;
                                setEditableItems((prev) =>
                                  prev.map((i) =>
                                    i.id === item.id
                                      ? { ...i, reasonModification: value }
                                      : i
                                  )
                                );
                              }}
                              className="w-full border-b outline-none text-sm"
                              placeholder="Motivo..."
                            />
                          </td>
                          <td className="p-2 text-right">
                            <input
                              type="number"
                              value={item.modifiedSubtotal ?? item.price * item.quantity}
                              onChange={(e) => {
                                const value = Number(e.target.value);
                                setEditableItems((prev) =>
                                  prev.map((i) =>
                                    i.id === item.id
                                      ? { ...i, modifiedSubtotal: value }
                                      : i
                                  )
                                );
                              }}
                              min={1}
                              className="w-24 text-right border-b outline-none"
                            />
                          </td>
                        </>
                      )}
                    </tr>
                    {
                      item.cartItemDetail?.map((detail, index) => {
                        const detailKey = `${item.id}-${index}`;
                        const detailExpanded = expandedDetails.includes(detailKey);

                        return (
                          <Fragment key={detailKey}>
                            <tr className="bg-blue-50">
                              <td
                                colSpan={isEditMode ? 4 : 3}
                                className="pl-10 py-2"
                              >
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => toggleDetail(detailKey)}
                                    className="text-gray-500 hover:text-blue-600"
                                  >
                                    {detailExpanded ? (
                                      <ChevronDown size={16} />
                                    ) : (
                                      <ChevronRight size={16} />
                                    )}
                                  </button>
                                  <span className="font-medium">
                                    {detail.name}
                                  </span>
                                  {detail.orderTypeSend && (
                                    <span className="text-xs text-blue-600 bg-blue-100 rounded-full px-2 py-1">
                                      {detail.orderTypeSend}
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                            {
                              detail.productDetailProduct?.map((product) => (
                                (product.selected &&
                                  <tr
                                    key={product.id}
                                    className="bg-gray-50"
                                  >
                                    <td
                                      colSpan={isEditMode ? 4 : 3}
                                      className="pl-20 py-2"
                                    >
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                          <span className="text-green-600">•</span>
                                          <span>{product.name}</span>
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                )))}
                          </Fragment>
                        );
                      })}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* SECCIÓN 2 (DERECHA): Opciones de la Orden, Factura y Pago */}
        <div className="space-y-4">
          <div className="border space-y-4 bg-gray-50/50 p-4 rounded-xl border-slate-100">
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {/* <button
                  type="button"
                  onClick={() => setOrderType(OrderTypeEnum.CONSUMO_LOCAL)}
                  className={`p-2.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer border text-center ${orderType === OrderTypeEnum.CONSUMO_LOCAL
                    ? "bg-[#052A3D] text-white border-[#052A3D] shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Para la Mesa
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType(OrderTypeEnum.PARA_LLEVAR)}
                  className={`p-2.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer border text-center ${orderType === OrderTypeEnum.PARA_LLEVAR
                    ? "bg-[#052A3D] text-white border-[#052A3D] shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Para Llevar
                </button> */}
                <div className="relative" ref={tableMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      if (orderType === OrderTypeEnum.CONSUMO_LOCAL) {
                        // Si ya está seleccionado, alternamos la visibilidad del menú de mesas
                        setIsTableMenuOpen((prev) => !prev);
                      } else {
                        // Si no estaba seleccionado, activamos CONSUMO_LOCAL y abrimos el selector
                        setOrderType(OrderTypeEnum.CONSUMO_LOCAL);
                        setIsTableMenuOpen(true);
                      }
                    }}
                    className={`w-full p-2.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer border flex items-center justify-center gap-2 ${orderType === OrderTypeEnum.CONSUMO_LOCAL
                      ? "bg-[#052A3D] text-white border-[#052A3D] shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      }`}
                  >
                    <span>Para la Mesa</span>

                    {/* Burbuja / Badge con el número de mesa seleccionado */}
                    {orderType === OrderTypeEnum.CONSUMO_LOCAL && (
                      <span className="bg-[#facc15] text-rest-primary text-md font-extrabold px-2 py-0.5 rounded-full shadow-inner animate-in fade-in zoom-in duration-150">
                        {tableNumber || 1}
                      </span>
                    )}
                  </button>

                  {/* Menú Desplegable (Dropdown) de Mesas */}
                  {orderType === OrderTypeEnum.CONSUMO_LOCAL && isTableMenuOpen && (
                    <div className="absolute left-0 top-full mt-1.5 w-full bg-white border border-slate-200 rounded-lg shadow-xl z-30 p-2 text-slate-800">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 px-1">
                        Seleccionar Mesa
                      </p>
                      <div className="grid grid-cols-4 gap-1 max-h-40 overflow-y-auto pr-1">
                        {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => {
                              setTableNumber(num);
                              setIsTableMenuOpen(false); // Cierra el selector al elegir
                            }}
                            className={`py-1.5 rounded text-xs font-bold transition-colors ${tableNumber === num
                              ? "bg-[#052A3D] text-white"
                              : "bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                              }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Botón Para Llevar */}
                <button
                  type="button"
                  onClick={() => {
                    setOrderType(OrderTypeEnum.PARA_LLEVAR);
                    setIsTableMenuOpen(false);
                  }}
                  className={`p-2.5 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer border text-center ${orderType === OrderTypeEnum.PARA_LLEVAR
                    ? "bg-[#052A3D] text-white border-[#052A3D] shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                >
                  Para Llevar
                </button>
              </div>
              {/* {orderType === OrderTypeEnum.CONSUMO_LOCAL && (
                <div className="flex items-center justify-between gap-2 p-2.5 bg-white border border-slate-200 rounded-lg shadow-sm">
                  <label className="text-xs font-bold text-[#052A3D] uppercase tracking-wider">
                    Número de Mesa:
                  </label>
                  <select
                    value={tableNumber}
                    onChange={(e) => setTableNumber(Number(e.target.value))}
                    className="px-3 py-1 bg-slate-50 border border-slate-300 rounded-md text-sm font-bold text-[#052A3D] outline-none focus:border-[#052A3D] cursor-pointer"
                  >
                    {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                      <option key={num} value={num}>
                        Mesa {num}
                      </option>
                    ))}
                  </select>
                </div>
              )} */}
            </div>

            {/* Datos de Factura */}
            <div className="p-2 bg-yellow-50/60 border rounded-xl border-yellow-200/70 space-y-3">
              <p className="text-xs font-bold text-yellow-800 uppercase tracking-wide">
                Datos del Cliente
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Nombre / Razón Social
                  </label>
                  <input
                    type="text"
                    value={selectedClient?.fullName ?? ""}
                    onChange={(e) =>
                      setSelectedClient({
                        ...(selectedClient || {}),
                        fullName: e.target.value,
                      } as any)
                    }
                    className="w-full pb-1 bg-transparent outline-none font-semibold text-slate-800 border-b border-yellow-300 focus:border-yellow-600 text-sm placeholder:text-slate-400 placeholder:font-normal"
                    placeholder="Control Tributario / Nombre"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    NIT / CI
                  </label>
                  <input
                    type="text"
                    value={selectedClient?.nit ?? ""}
                    onChange={(e) =>
                      setSelectedClient({
                        ...(selectedClient || {}),
                        id: selectedClient?.id || 1,
                        nit: e.target.value,
                      } as any)
                    }
                    className="w-full pb-1 bg-transparent outline-none font-semibold text-slate-800 border-b border-yellow-300 focus:border-yellow-600 text-sm placeholder:text-slate-400 placeholder:font-normal"
                    placeholder="0 (Sin NIT)"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="grid grid-cols-3 gap-3">
                {["cash", "qr", "mixed"].map((method) => (
                  <button
                    key={method}
                    onClick={() => dispatch(setPaymentType(method as any))}
                    className={`py-2 px-3 text-sm font-medium transition-colors cursor-pointer rounded-md text-center ${paymentType === method
                      ? "bg-[#facc15] text-rest-primary"
                      : "bg-muted text-foreground hover:bg-muted/80"
                      }`}
                  >
                    {method === "cash"
                      ? "Efectivo"
                      : method === "qr"
                        ? "QR"
                        : "Mixto"}
                  </button>
                ))}
              </div>
            </div>

            {paymentType === "cash" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
                  <p className="text-xs font-bold text-[#052A3D] uppercase tracking-wide">
                    Pago en Efectivo y Cambio
                  </p>
                  <div className="flex items-center gap-3 text-sm font-bold">
                    <span className="text-slate-600">
                      <strong className="text-slate-800">{amountPaid.toFixed(2)}</strong>
                    </span>
                    <span className="text-black">-</span>
                    <span className={changeReturned > 0 ? "text-emerald-600 font-extrabold" : "text-slate-400"}>
                      <strong className="text-slate-800">{total.toFixed(2)}</strong>
                    </span>
                    <span className="text-black">=</span>
                    <span className={changeReturned > 0 ? "text-emerald-600 font-extrabold text-lg" : "text-slate-400"}>
                      <strong>{changeReturned > 0 ? changeReturned.toFixed(2) : "0.00"}</strong>
                    </span>
                  </div>
                </div>

                {/* Botones de cortes de billetes */}
                <div className="grid grid-cols-5 gap-1.5">
                  {Object.values(BolivianCashCuts)
                    .filter((v) => typeof v === "number")
                    .map((cutValue) => (
                      <button
                        key={cutValue}
                        type="button"
                        onClick={() => setAmountPaid(Number(cutValue))}
                        className={`p-2 rounded-lg text-xs font-black transition-all active:scale-95 cursor-pointer border text-center ${amountPaid === cutValue
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                          }`}
                      >
                        Bs {cutValue}
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Pago en Efectivo y Cambio */}
            {/* <div className="space-y-3">
              <p className="text-xs font-bold text-[#052A3D] uppercase tracking-wide">
                Pago en Efectivo y Cambio
              </p>
              <div className="grid grid-cols-5 gap-1.5">
                {Object.values(BolivianCashCuts)
                  .filter((v) => typeof v === "number")
                  .map((cutValue) => (
                    <button
                      key={cutValue}
                      type="button"
                      onClick={() => setAmountPaid(Number(cutValue))}
                      className={`p-2 rounded-lg text-xs font-black transition-all active:scale-95 cursor-pointer border text-center ${amountPaid === cutValue
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                      Bs {cutValue}
                    </button>
                  ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                    Monto Recibido
                  </label>
                  <div className="relative flex items-center">
                    <span className="absolute left-0 text-sm font-semibold text-slate-500 pb-0.5">Bs</span>
                    <input
                      type="number"
                      value={amountPaid === 0 ? "" : amountPaid}
                      onChange={(e) => setAmountPaid(Number(e.target.value))}
                      min={0}
                      className="w-full pl-6 pb-1 bg-transparent outline-none font-bold text-slate-800 border-b border-slate-300 focus:border-[#052A3D] text-lg"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-1 items-end text-right">
                  <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider w-full text-right">
                    Cambio a Devolver
                  </label>
                  <div className="relative flex items-center justify-end w-full">
                    <input
                      type="text"
                      readOnly
                      value={`${changeReturned.toFixed(2)} Bs`}
                      className={`w-full pb-1 bg-transparent outline-none font-black border-b border-transparent text-lg text-right ${changeReturned > 0 ? "text-emerald-600" : "text-slate-400"
                        }`}
                    />
                  </div>
                </div>
              </div>
            </div> */}

            {/* <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1">
                <p className="text-xs font-bold text-[#052A3D] uppercase tracking-wide">
                  Pago en Efectivo y Cambio
                </p>
                <div className="flex items-center gap-3 text-sm font-bold">
                  <span className="text-slate-600">
                    <strong className="text-slate-800">{amountPaid.toFixed(2)}</strong>
                  </span>
                  <span className="text-black">-</span>
                  <span className={changeReturned > 0 ? "text-emerald-600 font-extrabold" : "text-slate-400"}>
                    <strong className="text-slate-800">{total.toFixed(2)}</strong>
                  </span>
                  <span className="text-black ">=</span>
                  <span className={changeReturned > 0 ? "text-emerald-600 font-extrabold text-lg" : "text-slate-400"}>
                    <strong> {changeReturned > 0 ? changeReturned.toFixed(2) : "0.00"}</strong>
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {Object.values(BolivianCashCuts)
                  .filter((v) => typeof v === "number")
                  .map((cutValue) => (
                    <button
                      key={cutValue}
                      type="button"
                      onClick={() => setAmountPaid(Number(cutValue))}
                      className={`p-2 rounded-lg text-xs font-black transition-all active:scale-95 cursor-pointer border text-center ${amountPaid === cutValue
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                    >
                      Bs {cutValue}
                    </button>
                  ))}
              </div>
            </div> */}
          </div>

          {/* Total a pagar */}
          <div className="flex justify-between items-center px-4 py-2 bg-slate-100 rounded-xl">
            <span className="text-lg font-bold">Total a pagar:</span>
            <span className="text-2xl font-black text-[#052A3D]">
              Bs {total.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </ResponsiveModal>
  );
}
