import type { Sale } from "@/types/sale/sale";
import { buildKitchenTicketHtml } from "./buildKitchenTicketV4";

export const printKitchenTicketV4 = (
    sale: Sale,
    restaurantName: string,
    fechaEmision?: string | Date
): void => {
    const ticketHtml = buildKitchenTicketHtml(sale, restaurantName, fechaEmision);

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
                    color: #111827;
                }

                .ticket-container {
                    width: 51mm;
                    padding: 2mm;
                }

                .item-line {
                    display: flex;
                    justify-content: space-between;
                    align-items: baseline;
                    gap: 8px;
                    padding-right: 4px; /* Margen para que no quede tan pegado al borde */
                }

                .item-name {
                    flex: 1;
                    word-break: break-word;
                }

                .item-price {
                    white-space: nowrap;
                    font-weight: 700;
                    text-align: right;
                }

                .sub-item-line {
                    white-space: pre-wrap;
                    word-break: break-word;
                }

                .centered-line {
                    text-align: center;
                    width: 100%;
                }

                .branch-title {
                    font-weight: 700;
                    font-size: 11px;
                    margin-bottom: 2px;
                }

                .section-title {
                    font-weight: 700;
                    margin: 2px 0;
                }

                .field-row {
                    display: flex;
                    justify-content: space-between; /* Separa label a la izquierda y valor hacia la derecha */
                    flex-wrap: wrap;
                    gap: 4px;
                    padding-right: 4px; /* Respiro lateral derecho */
                    margin-bottom: 1px;
                }

                .field-label {
                    font-weight: 700;
                    color: #000000;
                }

                .field-value {
                    font-weight: 500;
                    color: #4b5563;
                    word-break: break-word;
                }

                .detail-block {
                    white-space: pre-wrap;
                    overflow-wrap: anywhere;
                    font-weight: 600;
                    color: #111827;
                }

                .spacer {
                    height: 6px;
                }

                .footer-note {
                    text-align: center;
                    font-size: 9px;
                    font-weight: 500;
                    color: #4b5563;
                }
            </style>
        </head>
        <body>
            <div id="ticket" class="ticket-container"></div>
        </body>
        </html>
    `);

    printWindow.document.getElementById("ticket")!.innerHTML = ticketHtml;

    printWindow.document.close();

    printWindow.onload = () => {
        printWindow.focus();
        printWindow.print();
    };

    printWindow.addEventListener("afterprint", () => {
        printWindow.close();
    });
};


// import type { Sale } from "@/types/sale/sale";
// import { buildKitchenTicketV4 } from "./buildKitchenTicketV4";

// export const printKitchenTicketV4 = (
//     sale: Sale,
//     restaurantName: string,
//     fechaEmision?: string | Date
// ): void => {
//     const ticketText = buildKitchenTicketV4(sale, restaurantName, fechaEmision);

//     const printWindow = window.open(
//         "",
//         "_blank",
//         "width=350,height=600"
//     );

//     if (!printWindow) {
//         throw new Error("Permite las ventanas emergentes.");
//     }

//     printWindow.document.open();
//     printWindow.document.write(`
//         <!DOCTYPE html>
//         <html lang="es">
//         <head>
//             <meta charset="UTF-8">
//             <title>Pedido #${sale.orderNumber}</title>

//             <style>
//                 @page {
//                     size: 51mm auto;
//                     margin: 0;
//                 }

//                 * {
//                     box-sizing: border-box;
//                 }

//                 html, body {
//                     width: 51mm;
//                     margin: 0;
//                     padding: 0;
//                 }

//                 body {
//                     font-family: Arial, sans-serif, monospace;
//                     font-size: 10px;
//                     line-height: 1.25;
//                     font-weight: 600;
//                 }

//                 pre {
//                     width: 51mm;
//                     margin: 0;
//                     padding: 0;
//                     white-space: pre-wrap;
//                     overflow-wrap: anywhere;
//                     font-family: inherit;
//                     font-size: inherit;
//                     line-height: inherit;
//                     font-weight: inherit;
//                 }
//             </style>
//         </head>
//         <body>
//             <pre id="ticket"></pre>
//         </body>
//         </html>
//     `);

//     printWindow.document.getElementById("ticket")!.textContent =
//         ticketText;

//     printWindow.document.close();

//     printWindow.onload = () => {
//         printWindow.focus();
//         printWindow.print();
//     };

//     printWindow.addEventListener("afterprint", () => {
//         printWindow.close();
//     });
// };
