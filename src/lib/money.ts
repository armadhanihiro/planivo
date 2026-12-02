import type { CurrencyCode } from "../types/money";

export const DEFAULT_CURRENCY: CurrencyCode = "AUD";
export const MINOR_UNIT_FACTOR = 100;

export function isValidMinorAmount(amountMinor: number): boolean {
    return Number.isSafeInteger(amountMinor);
}

export function isValidTransactionAmount(amountMinor: number): boolean {
    return (isValidMinorAmount(amountMinor) && amountMinor > 0);
}

function assertValidMinorAmount(amountMinor: number): void {
    if (!isValidMinorAmount(amountMinor)) {
        throw new Error("Amount must be a safe integer in minor units.");
    }
}

export function parseMoneyInput(input: string): number | null {
    const normalized = input.trim();

    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
        return null;
    }

    const [whole, fraction = ""] = normalized.split(".");
    const minorDigits = whole + fraction.padEnd(2, "0");
    const amountMinor = Number(minorDigits);

    if (!isValidTransactionAmount(amountMinor)) {
        return null;
    }

    return amountMinor;
}

export function formatMoney(amountMinor: number, currency: CurrencyCode = DEFAULT_CURRENCY, locale = "en-AU"): string {
    assertValidMinorAmount(amountMinor);
    return new Intl.NumberFormat(locale, {style: "currency", currency,}).format(amountMinor / MINOR_UNIT_FACTOR);
}

export function addMoney(first: number, second: number): number {
    assertValidMinorAmount(first);
    assertValidMinorAmount(second);

    const result = first + second;
    assertValidMinorAmount(result);

    return result;
}

export function subtractMoney(first: number, second: number): number {
    assertValidMinorAmount(first);
    assertValidMinorAmount(second);

    const result = first - second;
    assertValidMinorAmount(result);

    return result;
}

export function sumMoney(amounts: readonly number[]): number {
    return amounts.reduce((total, amount) => addMoney(total, amount), 0);
}