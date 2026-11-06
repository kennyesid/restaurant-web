import { CartItem } from "@/types/cart/cartItem";
import { OrderStatusEnum } from "@/types/enum/orderStatusEnum";
import { PaymentTypeEnum } from "@/types/enum/paymentTypeEnum";
import { User } from "../user/user";
import { OrderTypeEnum } from "../enum/orderTypeEnum";
import { Customer } from "../customer/customer";

export interface Sale {
  id: number;
  detail: CartItem[];
  userId?: number;
  groupId: number;
  userName?: string;
  userDocument?: string;
  user?: User;
  userCustomerId?: number;
  userCustomer?: Customer; // aca estaba User
  userCustomerName?: string;
  amountPaid?: number;
  changeReturned?: number;
  orderNumber: number;
  orderStatus: OrderStatusEnum;
  orderType: OrderTypeEnum;
  payInvoice?: boolean;
  tenantId: number;
  total: number;
  paymentType: PaymentTypeEnum;
  table: number;
  salePaid?: boolean;
  orderStatusName?: string;
  createdAt: Date;
  updatedAt: Date;
  state: boolean;
}