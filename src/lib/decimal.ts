import { Decimal } from "decimal.js";

export const toDecimal = (value: string | number | Decimal): Decimal =>
  new Decimal(value);

export const fromDecimal = (d: Decimal): string => d.toFixed(4); // For API responses
