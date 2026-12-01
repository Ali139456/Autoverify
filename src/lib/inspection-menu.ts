export type InspectionMenuItem =
  | {
      label: string;
      status: "coming_soon";
    }
  | {
      label: string;
      href: string;
      external?: boolean;
    };

export const INSPECTION_MENU_ITEMS: InspectionMenuItem[] = [
  {
    label: "Lender Asset Verification",
    href: "/inspections/lender-asset-verification",
  },
  {
    label: "Pre Purchase Inspection",
    href: "/inspections/pre-purchase",
  },
  {
    label: "Mobile Pink Slip",
    href: "https://mobilepinkslip.com.au",
    external: true,
  },
  { label: "EV Battery Health Check", status: "coming_soon" },
];
