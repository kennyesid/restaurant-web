import { RoleType } from "@/types";
import {
  BarChart3,
  Beef,
  Clock,
  Gift,
  Package,
  Settings,
  Tag,
  Users,
  ShoppingCart,
  ChefHat,
  File,
  Wallet,
  Store,
  Building2,
} from "lucide-react";

export type MenuItem = {
  label: string;
  icon: any;
  href: string;
};

export type MenuConfig = {
  first: MenuItem[];
  second: MenuItem[];
  third?: MenuItem[];
};

export const MENU_BY_ROL: Record<RoleType, MenuConfig> = {
  SUPERADMIN: {
    first: [
      { label: "Dashboard", icon: BarChart3, href: "/dashboard" },
      { label: "Carrito de Compras", icon: ShoppingCart, href: "/cart" },
      { label: "Ventas", icon: Beef, href: "/sales" },
      { label: "Productos", icon: Package, href: "/product" },
      { label: "Reportes", icon: File, href: "/report2" },
      { label: "Cocina", icon: ChefHat, href: "/kitchen" },
    ],
    second: [
      { label: "Ingredientes", icon: Package, href: "/ingredient" },
      { label: "Gastos", icon: Package, href: "/inventory" },
      { label: "Caja Chica", icon: Wallet, href: "/cash" },
      { label: "Usuarios", icon: Users, href: "/admin/users" },
    ],
    third: [
      { label: "Empresas", icon: Building2, href: "/companies" },
      { label: "Sucursales", icon: Store, href: "/branches" },
    ],
  },
  ADMIN: {
    first: [
      { label: "Dashboard", icon: BarChart3, href: "/dashboard" },
      { label: "Carrito de Compras", icon: ShoppingCart, href: "/cart" },
      { label: "Ventas", icon: Beef, href: "/sales" },
      { label: "Productos", icon: Package, href: "/product" },
      { label: "Reportes", icon: File, href: "/report2" },
      { label: "Cocina", icon: ChefHat, href: "/kitchen" },
      // lucide lucide-chef-hat
    ],
    second: [
      // { label: "Empresas", icon: Building2, href: "/companies" },
      // { label: "Sucursales", icon: Store, href: "/branches" },
      { label: "Ingredientes", icon: Package, href: "/ingredient" },
      { label: "Gastos", icon: Package, href: "/inventory" },
      { label: "Caja Chica", icon: Wallet, href: "/cash" },
      { label: "Usuarios", icon: Users, href: "/admin/users" },
      // { label: "Categorías", icon: Tag, href: "/dashboard/admin/categories" },
      // { label: "Promociones", icon: Gift, href: "/dashboard/admin/promotions" },
      // { label: "Turnos", icon: Clock, href: "/dashboard/admin/shifts" },
    ],
  },
  // SALES_MANAGER: {
  CASHIER: {
    first: [
      { label: "Dashboard", icon: BarChart3, href: "/dashboard" },
      { label: "Carrito de Compras", icon: ShoppingCart, href: "/cart" },
      { label: "Ventas", icon: Beef, href: "/sales" },
    ],
    second: [],
  },
  CHEF: {
    first: [
      { label: "Cocina", icon: ChefHat, href: "/kitchen" },
    ],

    second: [],
  },
  VISITOR: {
    first: [
      { label: "Dashboard", icon: BarChart3, href: "/dashboard" },
      { label: "Carrito de Compras", icon: ShoppingCart, href: "/cart" },
      { label: "Ventas", icon: Beef, href: "/sales" },
      { label: "Productos", icon: Package, href: "/product" },
      { label: "Reportes", icon: File, href: "/report2" },
      { label: "Cocina", icon: ChefHat, href: "/kitchen" },
    ],
    second: [
      { label: "Ingredientes", icon: Package, href: "/ingredient" },
      { label: "Gastos", icon: Package, href: "/inventory" },
      { label: "Caja Chica", icon: Wallet, href: "/cash" },
      { label: "Usuarios", icon: Users, href: "/admin/users" },
    ],
  },
};
