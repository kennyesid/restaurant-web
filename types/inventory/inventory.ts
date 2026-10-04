export interface Inventory {
  id: number;
  groupId: number | null;
  ingredientid: number;
  ingredientname: string;
  unitmeasurementid: number;
  unitmeasurementname: string;
  currentstock: number;
  cost: number;
  quantity: number;
  minstock: number | null;
  maxstock: number | null;
  lastpurchaseprice: number | null;
  updatedAt: string;
  createdAt: string;
  state: boolean;
}
