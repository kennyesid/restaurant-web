import { CartItemDetail, Sale } from "@/types";


const TICKET_WIDTH = 44;

const formatMoney = (value: number | undefined): string => {
    return (value ?? 0).toFixed(2).replace(/\.00$/, "");
};

const centerText = (value: string): string => {
    const text = value.trim().slice(0, TICKET_WIDTH);
    const left = Math.max(
        0,
        Math.floor((TICKET_WIDTH - text.length) / 2)
    );

    return " ".repeat(left) + text;
};

const separator = (character = "-"): string =>
    character.repeat(TICKET_WIDTH);

/**
 * Divide un texto en líneas para evitar que desborde el ticket.
 */
const wrapText = (text: string, maxWidth: number): string[] => {
    const words = text.split(/\s+/).filter(Boolean);
    const result: string[] = [];
    let current = "";

    for (const word of words) {
        // También divide palabras excepcionalmente largas.
        if (word.length > maxWidth) {
            if (current) {
                result.push(current);
                current = "";
            }

            for (let i = 0; i < word.length; i += maxWidth) {
                result.push(word.slice(i, i + maxWidth));
            }

            continue;
        }

        const candidate = current ? `${current} ${word}` : word;

        if (candidate.length > maxWidth) {
            result.push(current);
            current = word;
        } else {
            current = candidate;
        }
    }

    if (current) result.push(current);

    return result.length ? result : [""];
};

/**
 * Imprime la fila principal:
 * cantidad + nombre del producto + subtotal.
 */
const formatProductRow = (
    quantity: number,
    name: string,
    subtotal: number
): string[] => {
    const quantityWidth = 6;
    const priceWidth = 9;
    const nameWidth = TICKET_WIDTH - quantityWidth - priceWidth;

    const nameLines = wrapText(name.toUpperCase(), nameWidth);

    return nameLines.map((nameLine, index) => {
        const qty = index === 0 ? String(quantity) : "";
        const price = index === 0 ? formatMoney(subtotal) : "";

        return (
            qty.padEnd(quantityWidth) +
            nameLine.padEnd(nameWidth) +
            price.padStart(priceWidth)
        );
    });
};

/**
 * Agrega los productos seleccionados en todos los platos del combo.
 */
const getSelectedProducts = (
    cartItemDetail: CartItemDetail[] = []
): Array<{ name: string; quantity: number }> => {
    const products = new Map<
        string,
        { name: string; quantity: number }
    >();

    for (const dish of cartItemDetail) {
        const selectedProducts = (
            dish.productDetailProduct ?? []
        ).filter((product) => product.selected === true);

        for (const product of selectedProducts) {
            const key = String(product.productId || product.id);
            const current = products.get(key);

            const quantity = Math.max(0, dish.quantity ?? 1);

            if (current) {
                current.quantity += quantity;
            } else {
                products.set(key, {
                    name: product.name,
                    quantity,
                });
            }
        }
    }

    return Array.from(products.values());
};

export const buildKitchenTicket = (
    sale: Sale,
    restaurantName: string
): string => {
    const lines: string[] = [];

    lines.push(centerText(restaurantName.toUpperCase()));
    lines.push("");
    lines.push(`Pedido #: ${sale.orderNumber}`);

    lines.push(
        `Cliente: ${sale.userCustomerName?.trim() ||
        sale.user?.fullName?.trim() ||
        "Consumidor final"
        }`
    );

    lines.push(separator());

    lines.push(
        "CANT".padEnd(6) +
        "PRODUCTO".padEnd(27) +
        "PRECIO".padStart(9)
    );

    // const quantityWidth = 6;
    // const priceWidth = 9;
    // const nameWidth = TICKET_WIDTH - quantityWidth - priceWidth;

    // lines.push(
    //     "CANT".padEnd(quantityWidth) +
    //     "PRODUCTO".padEnd(nameWidth) +
    //     "PRECIO".padStart(priceWidth)
    // );

    lines.push(separator());

    for (const item of sale.detail ?? []) {
        const quantity = item.quantity ?? 0;
        const subtotal =
            item.subTotal ?? quantity * (item.price ?? 0);

        lines.push(
            ...formatProductRow(quantity, item.name, subtotal)
        );

        if (item.cartItemDetail?.length) {
            const selectedProducts = getSelectedProducts(
                item.cartItemDetail
            );

            for (const product of selectedProducts) {
                const detailLines = wrapText(
                    product.name,
                    TICKET_WIDTH - 10
                );

                for (let index = 0; index < detailLines.length; index++) {
                    const qty =
                        index === 0 ? String(product.quantity) : "";

                    lines.push(
                        " ".repeat(6) +
                        qty.padStart(3) +
                        " " +
                        detailLines[index]
                    );
                }
            }
        }

        lines.push(separator());
    }

    // Total alineado a la derecha
    const totalText = `TOTAL: ${formatMoney(sale.total)}`;
    lines.push(totalText.padStart(TICKET_WIDTH));

    // Separador final y mensaje, sin líneas vacías adicionales
    lines.push(separator("="));
    lines.push(centerText("Dios te Bendiga"));

    return lines.join("\n");
};
