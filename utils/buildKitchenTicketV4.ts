import type { Sale } from "@/types/sale/sale";

const formatMoney = (value: number | undefined): string =>
    (value ?? 0).toFixed(2).replace(/\.00$/, "");

const formatFixedTwo = (value: number | undefined): string =>
    (value ?? 0).toFixed(2);

const getSessionValue = (key: string, fallback = ""): string => {
    if (typeof window === "undefined") return fallback;
    const val = sessionStorage.getItem(key);
    return val && val.trim() !== "" ? val.trim() : fallback;
};

const formatEmissionDate = (fechaEmision?: string | Date): string => {
    const date = fechaEmision ? new Date(fechaEmision) : new Date();
    if (Number.isNaN(date.getTime())) {
        return fechaEmision ? String(fechaEmision) : "";
    }

    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const period = hours >= 12 ? "pm" : "am";
    hours = hours % 12 || 12;
    const formattedHours = String(hours).padStart(2, "0");

    return `${day}/${month}/${year} ${formattedHours}:${minutes} ${period}`;
};

const buildKitchenTicketV4 = (
    sale: Sale,
    restaurantName: string,
    fechaEmision?: string | Date
): string => {
    const lines: string[] = [];
    const lineEqual = "=================================";

    const branchName = getSessionValue("companyBranchName", "SUCURSAL N° 1");
    const address = getSessionValue("companyAddress", "");
    const phone = getSessionValue("companyPhone", "");
    const city = getSessionValue("companyBranchCity", "");

    const customerName = sale.userCustomerName?.trim() || "S/N";
    const customerDoc = (sale as any).userDocument?.trim() || "0";
    const emissionDateText = formatEmissionDate(fechaEmision);

    // ==========================================
    // CABECERA DE SUCURSAL Y CLIENTE
    // ==========================================
    lines.push(branchName);
    lines.push(`Dirección: ${address}`);
    lines.push(`Teléfono: ${phone}`);
    lines.push(`Ciudad: ${city}`);
    lines.push(`Pedido N°: ${sale.orderNumber ?? ""}`);
    lines.push("");
    lines.push("Datos del Cliente:");
    lines.push(`Razón Social: ${customerName}`);
    lines.push(`NIT/CI: ${customerDoc}`);
    lines.push(`Fecha de Emisión: ${emissionDateText}`);
    lines.push("");
    lines.push("Detalle de la compra:");

    // ==========================================
    // AGRUPACIÓN EN MEMORIA (Solo para el ticket)
    // ==========================================
    const groupedData = new Map<string, Map<string, Map<number, { name: string; qty: number }>>>();

    const addItem = (
        orderType: string,
        reason: string,
        productId: number,
        productName: string,
        quantity: number
    ) => {
        const typeKey = orderType || "SIN TIPO";
        const reasonKey = reason;

        if (!groupedData.has(typeKey)) {
            groupedData.set(typeKey, new Map());
        }
        const reasonsMap = groupedData.get(typeKey)!;

        if (!reasonsMap.has(reasonKey)) {
            reasonsMap.set(reasonKey, new Map());
        }
        const productsMap = reasonsMap.get(reasonKey)!;

        const existing = productsMap.get(productId);
        if (existing) {
            existing.qty += quantity;
        } else {
            productsMap.set(productId, { name: productName, qty: quantity });
        }
    };

    // ==========================================
    // RECORRER LA VENTA Y FILTRAR (SIN CAMBIOS)
    // ==========================================
    for (const detail of sale.detail ?? []) {
        if (detail.cartItemDetail && detail.cartItemDetail.length > 0) {
            for (const plate of detail.cartItemDetail) {
                const orderType = plate.orderTypeSend || detail.orderTypeSend || sale.orderType || "";

                const products = plate.productDetailProduct ?? [];
                for (const product of products) {
                    if (product.selected !== true) continue;

                    const reason = product.reasonModification?.trim() || "";
                    const qty = plate.quantity || 1;

                    addItem(orderType, reason, product.productId, product.name, qty);
                }
            }
        } else {
            const orderType = detail.orderTypeSend || sale.orderType || "";
            const reason = detail.reasonModification?.trim() || "";
            const qty = detail.quantity || 1;

            addItem(orderType, reason, detail.productId, detail.name, qty);
        }
    }

    // ==========================================
    // IMPRESIÓN DEL DETALLE AGRUPADO
    // ==========================================
    const sortedTypes = Array.from(groupedData.entries()).sort((a, b) => {
        if (a[0] === "PARA_LLEVAR" && b[0] !== "PARA_LLEVAR") return -1;
        if (a[0] !== "PARA_LLEVAR" && b[0] === "PARA_LLEVAR") return 1;
        return a[0].localeCompare(b[0]);
    });

    for (const [orderType, reasonsMap] of sortedTypes) {
        lines.push(`${orderType.toUpperCase()}`);

        for (const [reason, productsMap] of reasonsMap.entries()) {
            for (const item of productsMap.values()) {
                lines.push(
                    `${item.qty}x ${item.name}${reason.toUpperCase() ? ` -- ${reason.toUpperCase()}` : ""}`
                );
            }
            lines.push("");
        }
        lines.push(lineEqual);
    }

    // ==========================================
    // MONTOS, TOTALES Y PIE DE PÁGINA
    // ==========================================
    const totalNum = Number(sale.total ?? 0);
    const discountNum = Number((sale as any).discount ?? 0);
    const subtotalNum = Number((sale as any).subtotal ?? totalNum + discountNum);

    lines.push("Montos y Totales:");
    lines.push(`SUBTOTAL Bs: ${formatFixedTwo(subtotalNum)}`);
    lines.push(`DESCUENTO Bs: ${formatFixedTwo(discountNum)}`);
    lines.push(`TOTAL Bs: ${formatFixedTwo(totalNum)}`);
    lines.push("");
    lines.push(
        `Este documento es un comprobante de venta comercial emitido por ${restaurantName}`
    );

    return lines.join("\n");
};

export { buildKitchenTicketV4, formatMoney };