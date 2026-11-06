import type { Sale } from "@/types/sale/sale";
import { buildKitchenTicket } from "./buildKitchenTicket";

export const printKitchenTicket = (
    sale: Sale,
    restaurantName: string
): void => {
    const ticketText = buildKitchenTicket(sale, restaurantName);

    const printWindow = window.open(
        "",
        "_blank",
        "width=350,height=600"
    );

    if (!printWindow) {
        throw new Error(
            "El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes."
        );
    }

    // MODIFICATION
    // END MODIFICATION

    printWindow.document.open();
    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <title>Pedido #${sale.orderNumber}</title>

            <style id="print-style">
                @page {
                    size: 51mm 200mm;
                    margin: 0;
                }

                * {
                    box-sizing: border-box;
                }

                html,
                body {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                }

                body {
                    font-family: "Courier New", monospace;
                    font-size: 10px;
                    line-height: 1.15;
                }

                pre {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                    padding-right: 0;
                    padding-left: 0;
                    white-space: pre;
                    font-family: inherit;
                    font-size: inherit;
                    line-height: inherit;
                    font-weight: normal;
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

    // MODIFICATION

    // END MODIFICATION

    printWindow.addEventListener("load", () => {
        const ticket = printWindow.document.getElementById("ticket");
        const printStyle = printWindow.document.getElementById("print-style");

        if (!ticket || !printStyle) {
            printWindow.close();
            return;
        }

        // Espera a que el navegador calcule las dimensiones del ticket.
        printWindow.requestAnimationFrame(() => {
            const heightPx = ticket.getBoundingClientRect().height;

            // Convierte píxeles CSS a milímetros y añade un pequeño margen.
            const heightMm = Math.ceil((heightPx * 25.4) / 96 + 3);
            // const heightMm = 1;

            // La altura de la página se adapta al pedido.
            printStyle.textContent = `
                @page {
                    size: 51mm ${heightMm}mm;
                    margin: 0;
                }

                * {
                    box-sizing: border-box;
                }

                html,
                body {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                }

                body {
                    font-family: "Courier New", monospace;
                    font-size: 10px;
                    line-height: 1.15;
                }

                pre {
                    width: 51mm;
                    margin: 0;
                    padding: 0;
                    padding-right: 0;
                    padding-left: 0;
                    white-space: pre;
                    font-family: inherit;
                    font-size: inherit;
                    line-height: inherit;
                    font-weight: normal;
                }
            `;

            // Permite aplicar el nuevo tamaño antes de abrir el diálogo.
            printWindow.requestAnimationFrame(() => {
                printWindow.focus();
                printWindow.print();
            });
        });
    });

    printWindow.addEventListener("afterprint", () => {
        printWindow.close();
    });

    printWindow.document.close();
};