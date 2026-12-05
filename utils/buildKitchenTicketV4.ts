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

const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const renderFieldRow = (label: string, value: string): string =>
    `<div class="field-row"><span class="field-label">${escapeHtml(label)}</span> <span class="field-value">${escapeHtml(value)}</span></div>`;

const renderCenteredTitle = (text: string, extraClass = ""): string =>
    `<div class="centered-line ${extraClass}">${escapeHtml(text)}</div>`;

// ESTA PARTE DE ACA SOLO MUESTRA LA AGRUPACION
const buildGroupedDetailLines = (sale: Sale): string[] => {
    const lines: string[] = [];
    // const lineEqual = "=============================";
    const lineEqual = "-----------------------------";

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
        // lines.push(lineEqual);
    }

    return lines;
};

// Nueva función para el formato desglosado en "Detalle de la compra"
const buildDetailedReceiptLines = (sale: Sale): string[] => {
    const lines: string[] = [];

    for (const detail of sale.detail ?? []) {
        const qty = detail.quantity ?? 1;
        const subtotalVal =
            detail.subTotal ?? qty * (detail.price ?? 0);
        const subtotalFormatted = `${formatMoney(subtotalVal)} Bs`;

        lines.push(
            `<div class="item-line"><span class="item-name">${escapeHtml(`${qty}x${detail.name}`)}</span><span class="item-price">${escapeHtml(subtotalFormatted)}</span></div>`
        );

        if (Array.isArray(detail.cartItemDetail) && detail.cartItemDetail.length > 0) {
            const selectedSubProducts = new Map<
                number,
                { name: string; qty: number }
            >();

            for (const plate of detail.cartItemDetail) {
                const plateQty = plate.quantity ?? 1;
                const subProducts = plate.productDetailProduct ?? [];

                for (const sub of subProducts) {
                    if (sub.selected !== true) continue;

                    const subId = sub.productId ?? sub.id;
                    const current = selectedSubProducts.get(subId);
                    if (current) {
                        current.qty += plateQty;
                    } else {
                        selectedSubProducts.set(subId, {
                            name: sub.name,
                            qty: plateQty,
                        });
                    }
                }
            }

            for (const subItem of selectedSubProducts.values()) {
                lines.push(
                    `<div class="sub-item-line">${escapeHtml(`       -${subItem.qty}x${subItem.name}`)}</div>`
                );
            }
        }
    }

    return lines;
};

const buildKitchenTicketHtml = (
    sale: Sale,
    restaurantName: string,
    fechaEmision?: string | Date
): string => {
    const branchName = getSessionValue("companyBranchName", "SUCURSAL N° 1");
    const address = getSessionValue("companyAddress", "");
    const phone = getSessionValue("companyPhone", "");
    const city = getSessionValue("companyBranchCity", "");

    const customerName = sale.userCustomerName?.trim() || "S/N";
    const customerDoc = (sale as any).userDocument?.trim() || "0";
    const emissionDateText = formatEmissionDate(fechaEmision);

    const detailLines = buildDetailedReceiptLines(sale);
    // const detailLines = buildGroupedDetailLines(sale);
    const totalNum = Number(sale.total ?? 0);
    const discountNum = Number((sale as any).discount ?? 0);
    const subtotalNum = Number((sale as any).subtotal ?? totalNum + discountNum);

    return [
        // renderCenteredTitle(branchName, "branch-title"),
        renderCenteredTitle(restaurantName, "branch-title"),
        renderFieldRow("Dirección:", address),
        renderFieldRow("Teléfono:", phone),
        renderFieldRow("Ciudad:", city),
        renderFieldRow("Pedido N°:", String(sale.orderNumber ?? "")),
        `<div class="spacer"></div>`,
        renderCenteredTitle("Datos del Cliente", "section-title"),
        renderFieldRow("Razón Social:", customerName),
        renderFieldRow("NIT/CI:", customerDoc),
        renderFieldRow("Fecha:", emissionDateText),
        `<div class="spacer"></div>`,
        renderCenteredTitle("Detalle de la compra", "section-title"),
        // `<div class="detail-block">${escapeHtml(detailLines.join("\n"))}</div>`,
        `<div class="detail-block">${detailLines.join("")}</div>`,
        renderCenteredTitle("Montos y Totales", "section-title"),
        renderFieldRow("SUBTOTAL Bs:", formatFixedTwo(subtotalNum)),
        renderFieldRow("DESCUENTO Bs:", formatFixedTwo(discountNum)),
        renderFieldRow("TOTAL Bs:", formatFixedTwo(totalNum)),
        `<div class="spacer"></div>`,
        `<div class="footer-note">${escapeHtml(
            `Este documento es un comprobante de venta comercial emitido por ${restaurantName}`
        )}</div>`,
    ].join("\n");
};

const buildKitchenTicketV4 = (
    sale: Sale,
    restaurantName: string,
    fechaEmision?: string | Date
): string => {
    const branchName = getSessionValue("companyBranchName", "SUCURSAL N° 1");
    const address = getSessionValue("companyAddress", "");
    const phone = getSessionValue("companyPhone", "");
    const city = getSessionValue("companyBranchCity", "");
    const customerName = sale.userCustomerName?.trim() || "S/N";
    const customerDoc = (sale as any).userDocument?.trim() || "0";
    const emissionDateText = formatEmissionDate(fechaEmision);
    const detailLines = buildGroupedDetailLines(sale);
    const totalNum = Number(sale.total ?? 0);
    const discountNum = Number((sale as any).discount ?? 0);
    const subtotalNum = Number((sale as any).subtotal ?? totalNum + discountNum);

    return [
        branchName,
        `Dirección: ${address}`,
        `Teléfono: ${phone}`,
        `Ciudad: ${city}`,
        `Pedido N°: ${sale.orderNumber ?? ""}`,
        "",
        "Datos del Cliente:",
        `Razón Social: ${customerName}`,
        `NIT/CI: ${customerDoc}`,
        `Fecha de Emisión: ${emissionDateText}`,
        "",
        "Detalle de la compra:",
        // ...detailLines,
        "Montos y Totales:",
        `SUBTOTAL Bs: ${formatFixedTwo(subtotalNum)}`,
        `DESCUENTO Bs: ${formatFixedTwo(discountNum)}`,
        `TOTAL Bs: ${formatFixedTwo(totalNum)}`,
        "",
        `Este documento es un comprobante de venta comercial emitido por ${restaurantName}`,
    ].join("\n");
};

export { buildKitchenTicketV4, buildKitchenTicketHtml, formatMoney };

// import type { Sale } from "@/types/sale/sale";

// const formatMoney = (value: number | undefined): string =>
//     (value ?? 0).toFixed(2).replace(/\.00$/, "");

// const formatFixedTwo = (value: number | undefined): string =>
//     (value ?? 0).toFixed(2);

// const getSessionValue = (key: string, fallback = ""): string => {
//     if (typeof window === "undefined") return fallback;
//     const val = sessionStorage.getItem(key);
//     return val && val.trim() !== "" ? val.trim() : fallback;
// };

// const formatEmissionDate = (fechaEmision?: string | Date): string => {
//     const date = fechaEmision ? new Date(fechaEmision) : new Date();
//     if (Number.isNaN(date.getTime())) {
//         return fechaEmision ? String(fechaEmision) : "";
//     }

//     const day = String(date.getDate()).padStart(2, "0");
//     const month = String(date.getMonth() + 1).padStart(2, "0");
//     const year = date.getFullYear();

//     let hours = date.getHours();
//     const minutes = String(date.getMinutes()).padStart(2, "0");
//     const period = hours >= 12 ? "pm" : "am";
//     hours = hours % 12 || 12;
//     const formattedHours = String(hours).padStart(2, "0");

//     return `${day}/${month}/${year} ${formattedHours}:${minutes} ${period}`;
// };

// const buildKitchenTicketV4 = (
//     sale: Sale,
//     restaurantName: string,
//     fechaEmision?: string | Date
// ): string => {
//     const lines: string[] = [];
//     const lineEqual = "=================================";

//     const branchName = getSessionValue("companyBranchName", "SUCURSAL N° 1");
//     const address = getSessionValue("companyAddress", "");
//     const phone = getSessionValue("companyPhone", "");
//     const city = getSessionValue("companyBranchCity", "");

//     const customerName = sale.userCustomerName?.trim() || "S/N";
//     const customerDoc = (sale as any).userDocument?.trim() || "0";
//     const emissionDateText = formatEmissionDate(fechaEmision);

//     // ==========================================
//     // CABECERA DE SUCURSAL Y CLIENTE
//     // ==========================================
//     lines.push(branchName);
//     lines.push(`Dirección: ${address}`);
//     lines.push(`Teléfono: ${phone}`);
//     lines.push(`Ciudad: ${city}`);
//     lines.push(`Pedido N°: ${sale.orderNumber ?? ""}`);
//     lines.push("");
//     lines.push("Datos del Cliente:");
//     lines.push(`Razón Social: ${customerName}`);
//     lines.push(`NIT/CI: ${customerDoc}`);
//     lines.push(`Fecha de Emisión: ${emissionDateText}`);
//     lines.push("");
//     lines.push("Detalle de la compra:");

//     // ==========================================
//     // AGRUPACIÓN EN MEMORIA (Solo para el ticket)
//     // ==========================================
//     const groupedData = new Map<string, Map<string, Map<number, { name: string; qty: number }>>>();

//     const addItem = (
//         orderType: string,
//         reason: string,
//         productId: number,
//         productName: string,
//         quantity: number
//     ) => {
//         const typeKey = orderType || "SIN TIPO";
//         const reasonKey = reason;

//         if (!groupedData.has(typeKey)) {
//             groupedData.set(typeKey, new Map());
//         }
//         const reasonsMap = groupedData.get(typeKey)!;

//         if (!reasonsMap.has(reasonKey)) {
//             reasonsMap.set(reasonKey, new Map());
//         }
//         const productsMap = reasonsMap.get(reasonKey)!;

//         const existing = productsMap.get(productId);
//         if (existing) {
//             existing.qty += quantity;
//         } else {
//             productsMap.set(productId, { name: productName, qty: quantity });
//         }
//     };

//     // ==========================================
//     // RECORRER LA VENTA Y FILTRAR (SIN CAMBIOS)
//     // ==========================================
//     for (const detail of sale.detail ?? []) {
//         if (detail.cartItemDetail && detail.cartItemDetail.length > 0) {
//             for (const plate of detail.cartItemDetail) {
//                 const orderType = plate.orderTypeSend || detail.orderTypeSend || sale.orderType || "";

//                 const products = plate.productDetailProduct ?? [];
//                 for (const product of products) {
//                     if (product.selected !== true) continue;

//                     const reason = product.reasonModification?.trim() || "";
//                     const qty = plate.quantity || 1;

//                     addItem(orderType, reason, product.productId, product.name, qty);
//                 }
//             }
//         } else {
//             const orderType = detail.orderTypeSend || sale.orderType || "";
//             const reason = detail.reasonModification?.trim() || "";
//             const qty = detail.quantity || 1;

//             addItem(orderType, reason, detail.productId, detail.name, qty);
//         }
//     }

//     // ==========================================
//     // IMPRESIÓN DEL DETALLE AGRUPADO
//     // ==========================================
//     const sortedTypes = Array.from(groupedData.entries()).sort((a, b) => {
//         if (a[0] === "PARA_LLEVAR" && b[0] !== "PARA_LLEVAR") return -1;
//         if (a[0] !== "PARA_LLEVAR" && b[0] === "PARA_LLEVAR") return 1;
//         return a[0].localeCompare(b[0]);
//     });

//     for (const [orderType, reasonsMap] of sortedTypes) {
//         lines.push(`${orderType.toUpperCase()}`);

//         for (const [reason, productsMap] of reasonsMap.entries()) {
//             for (const item of productsMap.values()) {
//                 lines.push(
//                     `${item.qty}x ${item.name}${reason.toUpperCase() ? ` -- ${reason.toUpperCase()}` : ""}`
//                 );
//             }
//             lines.push("");
//         }
//         lines.push(lineEqual);
//     }

//     // ==========================================
//     // MONTOS, TOTALES Y PIE DE PÁGINA
//     // ==========================================
//     const totalNum = Number(sale.total ?? 0);
//     const discountNum = Number((sale as any).discount ?? 0);
//     const subtotalNum = Number((sale as any).subtotal ?? totalNum + discountNum);

//     lines.push("Montos y Totales:");
//     lines.push(`SUBTOTAL Bs: ${formatFixedTwo(subtotalNum)}`);
//     lines.push(`DESCUENTO Bs: ${formatFixedTwo(discountNum)}`);
//     lines.push(`TOTAL Bs: ${formatFixedTwo(totalNum)}`);
//     lines.push("");
//     lines.push(
//         `Este documento es un comprobante de venta comercial emitido por ${restaurantName}`
//     );

//     return lines.join("\n");
// };

// export { buildKitchenTicketV4, formatMoney };