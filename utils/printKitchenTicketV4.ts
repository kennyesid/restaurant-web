
import type { Sale } from "@/types/sale/sale";
import { buildKitchenTicketV4 } from "./buildKitchenTicketV4";

export const printKitchenTicketV4 = (
    sale: Sale,
    restaurantName: string,
    fechaEmision?: string | Date
): void => {
    const ticketText = buildKitchenTicketV4(sale, restaurantName, fechaEmision);

    const printWindow = window.open(
        "",
        "_blank",
        "width=350,height=600"
    );

    if (!printWindow) {
        throw new Error("Permite las ventanas emergentes.");
    }

    printWindow.document.open();
    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Pedido #${sale.orderNumber}</title>

            <style>
                @page {
                    size: 51mm auto;
                    margin: 0;
                }

                * {
                    box-sizing: border-box;
                }

                html, body {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                }

                body {
                    font-family: Arial, sans-serif, monospace;
                    font-size: 10px;
                    line-height: 1.25;
                    font-weight: 600;
                }

                pre {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                    font-family: inherit;
                    font-size: inherit;
                    line-height: inherit;
                    font-weight: inherit;
                }
            </style>
        </head>
        <body>
            <pre id="ticket"></pre>
        </body>
        </html>
    `);

    printWindow.document.getElementById("ticket")!.textContent =
        ticketText;

    printWindow.document.close();

    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };

    printWindow.addEventListener("afterprint", () => {
        printWindow.close();
    });
};
