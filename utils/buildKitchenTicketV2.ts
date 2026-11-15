import type { Sale } from "@/types/sale/sale";

const formatMoney = (value: number | undefined): string =>
    (value ?? 0).toFixed(2).replace(/\.00$/, "");

const centerText = (text: string, width: number = 22): string => {
    if (text.length >= width) return text;
    const leftPadding = Math.floor((width - text.length) / 2);
    const rightPadding = width - text.length - leftPadding;
    return " ".repeat(leftPadding) + text + " ".repeat(rightPadding);
};

const buildKitchenTicketV2 = (
    sale: Sale,
    restaurantName: string
): string => {

    const lines: string[] = [];
    const lineEqual = "=================================";

    // ==========================================
    // ENCABEZADO
    // ==========================================
    // lines.push(restaurantName.toUpperCase());
    lines.push("");
    lines.push(`                 ${restaurantName.toUpperCase()}`);
    lines.push(lineEqual);
    // lines.push("======================");
    lines.push(`N° Pedido: ${sale.orderNumber}`);
    // lines.push("----------------------");

    if (sale.userCustomerName?.trim()) {
        lines.push(
            `Cliente: ${sale.userCustomerName?.trim()}`
        );
        // lines.push("----------------------");
    }

    // ==========================================
    // AGRUPACIÓN EN MEMORIA (Solo para el ticket)
    // ==========================================

    // Estructura: OrderType -> Reason -> ProductoId -> Item
    const groupedData = new Map<string, Map<string, Map<number, { name: string; qty: number }>>>();

    // Helper para insertar y agrupar
    const addItem = (orderType: string, reason: string, productId: number, productName: string, quantity: number) => {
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
    // RECORRER LA VENTA Y FILTRAR
    // ==========================================
    for (const detail of sale.detail ?? []) {
        // Si el detalle tiene platos (combos/almuerzos)
        if (detail.cartItemDetail && detail.cartItemDetail.length > 0) {
            for (const plate of detail.cartItemDetail) {
                // Obtenemos el tipo de envío del plato, o del detalle, o de la venta global
                const orderType = plate.orderTypeSend || detail.orderTypeSend || sale.orderType || "";

                const products = plate.productDetailProduct ?? [];
                for (const product of products) {
                    // 👇 FILTRO CLAVE: Solo los seleccionados
                    if (product.selected !== true) continue;

                    // 👇 El motivo ahora se lee del PRODUCTO
                    const reason = product.reasonModification?.trim() || "";
                    const qty = plate.quantity || 1;

                    addItem(orderType, reason, product.productId, product.name, qty);
                }
            }
        }
        // Si es un producto suelto normal
        else {
            const orderType = detail.orderTypeSend || sale.orderType || "";
            const reason = detail.reasonModification?.trim() || "";
            const qty = detail.quantity || 1;

            addItem(orderType, reason, detail.productId, detail.name, qty);
        }
    }

    // ==========================================
    // IMPRESIÓN DEL TICKET
    // ==========================================
    // Convertimos el Map a un array para poder ordenarlo
    const sortedTypes = Array.from(groupedData.entries()).sort((a, b) => {
        if (a[0] === "PARA_LLEVAR" && b[0] !== "PARA_LLEVAR") return -1;
        if (a[0] !== "PARA_LLEVAR" && b[0] === "PARA_LLEVAR") return 1;
        return a[0].localeCompare(b[0]);
    });

    for (const [orderType, reasonsMap] of sortedTypes) {
        lines.push(`${orderType.toUpperCase()}`);
        // lines.push("----------------------");

        for (const [reason, productsMap] of reasonsMap.entries()) {
            // Si hay un motivo (ej. AAAA), lo imprimimos
            // if (reason !== "SIN MODIFICACION") {
            //     lines.push(`* OBS: ${reason.toUpperCase()} *`);
            // }

            // Imprimimos cada producto acumulado
            for (const item of productsMap.values()) {
                lines.push(`${item.qty}x ${item.name} ${reason.toUpperCase() && ` -- ${reason.toUpperCase()}`}`);
            }

            // Espacio entre diferentes motivos
            lines.push("");
        }
        // lines.push("======================");
        lines.push(lineEqual);
    }

    // ==========================================
    // PIE DE PÁGINA
    // ==========================================
    lines.push(`Total: Bs. ${formatMoney(sale.total)}`);
    lines.push(lineEqual);
    lines.push(`                 Dios te Bendiga`);

    return lines.join("\n");
};

export { buildKitchenTicketV2 };


// import type { Sale } from "@/types/sale/sale";

// const formatMoney = (value: number | undefined): string =>
//     (value ?? 0).toFixed(2).replace(/\.00$/, "");

// const buildKitchenTicketV2 = (
//     sale: Sale,
//     restaurantName: string
// ): string => {

//     const lines: string[] = [];

//     lines.push(restaurantName.toUpperCase());
//     lines.push("======================");
//     lines.push(`PEDIDO #${sale.orderNumber}`);
//     lines.push("----------------------");

//     lines.push(
//         `CLIENTE: ${sale.userCustomerName?.trim() ||
//         sale.user?.fullName?.trim() ||
//         "CONSUMIDOR FINAL"
//         }`
//     );

//     lines.push("----------------------");
//     lines.push("PRODUCTOS");

//     for (const item of sale.detail ?? []) {
//         const quantity = item.quantity ?? 0;

//         lines.push("");
//         lines.push(`${quantity} X ${item.name.toUpperCase()}`);

//         const subtotal =
//             item.subTotal ?? quantity * (item.price ?? 0);

//         lines.push(`Bs. ${formatMoney(subtotal)}`);

//         if (item.cartItemDetail?.length) {
//             for (const dish of item.cartItemDetail) {
//                 const selected = (dish.productDetailProduct ?? [])
//                     .filter(product => product.selected);

//                 for (const product of selected) {
//                     lines.push(`  + ${product.name}`);
//                 }
//             }
//         }
//     }

//     lines.push("");
//     lines.push("======================");
//     lines.push(`TOTAL: Bs. ${formatMoney(sale.total)}`);
//     lines.push("======================");
//     lines.push("Dios te Bendiga");

//     return lines.join("\n");
// };

// export { buildKitchenTicketV2 };
