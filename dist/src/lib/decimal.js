import { Decimal } from "decimal.js";
export const toDecimal = (value) => new Decimal(value);
export const fromDecimal = (d) => d.toFixed(4); // For API responses
//# sourceMappingURL=decimal.js.map