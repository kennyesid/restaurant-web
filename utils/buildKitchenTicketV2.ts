
import type { Sale } from "@/types/sale/sale";

const formatMoney = (value: number | undefined): string =>
    (value ?? 0).toFixed(2).replace(/\.00$/, "");

const buildKitchenTicketV2 = (
    sale: Sale,
    restaurantName: string
): string => {

    const lines: string[] = [];

    lines.push(restaurantName.toUpperCase());
    lines.push("======================");
    lines.push(`PEDIDO #${sale.orderNumber}`);
    lines.push("----------------------");

    lines.push(
        `CLIENTE: ${sale.userCustomerName?.trim() ||
        sale.user?.fullName?.trim() ||
        "CONSUMIDOR FINAL"
        }`
    );

    lines.push("----------------------");
    lines.push("PRODUCTOS");

    for (const item of sale.detail ?? []) {
        const quantity = item.quantity ?? 0;

        lines.push("");
        lines.push(`${quantity} X ${item.name.toUpperCase()}`);

        const subtotal =
            item.subTotal ?? quantity * (item.price ?? 0);

        lines.push(`Bs. ${formatMoney(subtotal)}`);

        if (item.cartItemDetail?.length) {
            for (const dish of item.cartItemDetail) {
                const selected = (dish.productDetailProduct ?? [])
                    .filter(product => product.selected);

                for (const product of selected) {
                    lines.push(`  + ${product.name}`);
                }
            }
        }
    }

    lines.push("");
    lines.push("======================");
    lines.push(`TOTAL: Bs. ${formatMoney(sale.total)}`);
    lines.push("======================");
    lines.push("Dios te Bendiga");

    return lines.join("\n");
};

export { buildKitchenTicketV2 };
