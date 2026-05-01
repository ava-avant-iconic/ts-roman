/**
 * @module ts-roman
 * Type-safe Roman numeral utility for TypeScript.
 *
 * Parse, format, validate, and perform arithmetic on Roman numerals.
 * Zero dependencies.
 *
 * @example
 * ```ts
 * import { toRoman, fromRoman, RomanNumeral } from 'ts-roman';
 *
 * toRoman(2024);   // 'MMXXIV'
 * fromRoman('MCMXC'); // 1990
 *
 * const r = new RomanNumeral('XLII');
 * r.add(8).toString(); // 'L'
 * ```
 */

// ─── Symbol map ────────────────────────────────────────────────────────────────

/** Roman numeral symbol and its decimal value. */
const SYMBOL_MAP: ReadonlyArray<[string, number]> = [
  ['M', 1000],
  ['CM', 900],
  ['D', 500],
  ['CD', 400],
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
] as const;

/** Set of valid single Roman numeral characters. */
const VALID_CHARS = new Set(['I', 'V', 'X', 'L', 'C', 'D', 'M']);

// ─── Types ─────────────────────────────────────────────────────────────────────

/** Configuration options for Roman numeral operations. */
export interface RomanOptions {
  /** Whether to use Unicode overline characters for values > 3999 (vinculum notation). Default: false */
  vinculum?: boolean;
  /** Whether to allow additive-only forms (e.g., 'IIII' instead of 'IV'). Default: false */
  additiveOnly?: boolean;
}

/** Result of a validation check. */
export interface ValidationResult {
  /** Whether the Roman numeral string is valid. */
  valid: boolean;
  /** If invalid, a human-readable reason. */
  reason?: string;
}

/** Arithmetic operation result that preserves Roman numeral context. */
export interface ArithmeticResult {
  /** The computed decimal value. */
  value: number;
  /** The Roman numeral representation. */
  roman: string;
}

// ─── Validation ────────────────────────────────────────────────────────────────

/**
 * Validate a Roman numeral string.
 *
 * Checks for valid characters and proper subtractive / additive conventions
 * (max three consecutive identical symbols, proper subtractive pairs, etc.).
 *
 * @param input - The Roman numeral string to validate.
 * @returns A {@link ValidationResult} indicating validity and optional reason.
 *
 * @example
 * ```ts
 * validate('MMXXIV'); // { valid: true }
 * validate('ABC');    // { valid: false, reason: 'Invalid character: A' }
 * validate('IIII');   // { valid: false, reason: 'Too many consecutive I (max 3)' }
 * ```
 */
export function validate(input: string): ValidationResult {
  if (!input || input.length === 0) {
    return { valid: false, reason: 'Input is empty' };
  }

  const upper = input.toUpperCase();

  // Check for invalid characters
  for (const ch of upper) {
    if (!VALID_CHARS.has(ch)) {
      return { valid: false, reason: `Invalid character: ${ch}` };
    }
  }

  // Check for too many consecutive identical symbols
  const repeatableSymbols = new Set(['M']);
  const maxRepeat = 3;

  let count = 1;
  for (let i = 1; i < upper.length; i++) {
    if (upper[i] === upper[i - 1]) {
      count++;
      if (!repeatableSymbols.has(upper[i]) && count > maxRepeat) {
        return {
          valid: false,
          reason: `Too many consecutive ${upper[i]} (max ${maxRepeat})`,
        };
      }
    } else {
      count = 1;
    }
  }

  // Check for invalid subtractive combinations
  const subtractivePairs = new Set(['CM', 'CD', 'XC', 'XL', 'IX', 'IV']);
  for (let i = 0; i < upper.length - 1; i++) {
    const pair = upper[i] + upper[i + 1];

    const firstVal = symbolValue(upper[i]);
    const secondVal = symbolValue(upper[i + 1]);

    if (firstVal < secondVal) {
      // This is a subtractive pair — must be a valid one
      if (!subtractivePairs.has(pair)) {
        return {
          valid: false,
          reason: `Invalid subtractive pair: ${pair}`,
        };
      }
      // Subtractive pair must be followed by a smaller or equal value
      if (i + 2 < upper.length) {
        const nextVal = symbolValue(upper[i + 2]);
        if (nextVal >= firstVal) {
          return {
            valid: false,
            reason: `Invalid sequence after subtractive pair: ${pair}${upper[i + 2]}`,
          };
        }
      }
    } else if (firstVal === secondVal) {
      // V, L, D cannot repeat
      if (['V', 'L', 'D'].includes(upper[i])) {
        return {
          valid: false,
          reason: `${upper[i]} cannot be repeated`,
        };
      }
    }
  }

  // Verify the value parses back to the canonical form
  const value = parseUnsafe(upper);
  const canonical = formatUnsafe(value);
  if (canonical !== upper) {
    return {
      valid: false,
      reason: `Non-canonical form: expected ${canonical}, got ${upper}`,
    };
  }

  return { valid: true };
}

// ─── Conversion ────────────────────────────────────────────────────────────────

/**
 * Convert a positive integer (1–3,999) to a Roman numeral string.
 *
 * @param value - A positive integer between 1 and 3999 (inclusive).
 * @returns The Roman numeral representation.
 * @throws {RangeError} If the value is outside the 1–3999 range.
 *
 * @example
 * ```ts
 * toRoman(1);     // 'I'
 * toRoman(4);     // 'IV'
 * toRoman(1990);  // 'MCMXC'
 * toRoman(2024);  // 'MMXXIV'
 * ```
 */
export function toRoman(value: number): string {
  if (!Number.isInteger(value) || value < 1 || value > 3999) {
    throw new RangeError(
      `Value must be an integer between 1 and 3999, got ${value}`
    );
  }
  return formatUnsafe(value);
}

/**
 * Parse a Roman numeral string into its decimal value.
 *
 * Accepts both uppercase and lowercase input.
 *
 * @param input - The Roman numeral string.
 * @returns The decimal value.
 * @throws {Error} If the string is not a valid Roman numeral.
 *
 * @example
 * ```ts
 * fromRoman('I');      // 1
 * fromRoman('iv');      // 4
 * fromRoman('MCMXC');   // 1990
 * ```
 */
export function fromRoman(input: string): number {
  const result = validate(input);
  if (!result.valid) {
    throw new Error(`Invalid Roman numeral "${input}": ${result.reason}`);
  }
  return parseUnsafe(input.toUpperCase());
}

/**
 * Check if a string is a valid Roman numeral.
 *
 * @param input - The string to check.
 * @returns `true` if the string is a valid Roman numeral.
 *
 * @example
 * ```ts
 * isRoman('MMXXIV'); // true
 * isRoman('hello');  // false
 * ```
 */
export function isRoman(input: string): boolean {
  return validate(input).valid;
}

// ─── RomanNumeral class ───────────────────────────────────────────────────────

/**
 * An object-oriented wrapper for Roman numeral operations.
 *
 * Immutable — all arithmetic methods return a new {@link RomanNumeral} instance.
 *
 * @example
 * ```ts
 * const a = new RomanNumeral('X');
 * const b = RomanNumeral.from(20);
 *
 * a.add(b).toString();    // 'XXX'
 * a.subtract(5).toInt();  // 5
 * b.multiply(2).toInt();  // 40
 * ```
 */
export class RomanNumeral {
  private readonly decimal_: number;

  /**
   * Create a RomanNumeral from a Roman numeral string.
   *
   * @param input - A valid Roman numeral string (case-insensitive).
   * @throws {Error} If the string is not a valid Roman numeral.
   */
  constructor(input: string) {
    this.decimal_ = fromRoman(input);
  }

  /**
   * Create a RomanNumeral from a decimal integer (1–3999).
   *
   * @param value - A positive integer.
   * @returns A new RomanNumeral instance.
   * @throws {RangeError} If the value is out of range.
   */
  static from(value: number): RomanNumeral {
    const str = toRoman(value);
    return new RomanNumeral(str);
  }

  /** The decimal (integer) value. */
  toInt(): number {
    return this.decimal_;
  }

  /** The Roman numeral string (uppercase). */
  toString(): string {
    return formatUnsafe(this.decimal_);
  }

  /** Serialize to JSON as the Roman numeral string. */
  toJSON(): string {
    return this.toString();
  }

  /**
   * Add another value.
   *
   * @param other - A RomanNumeral instance or a positive integer.
   * @returns A new RomanNumeral with the sum.
   */
  add(other: RomanNumeral | number): RomanNumeral {
    const otherVal = typeof other === 'number' ? other : other.decimal_;
    return RomanNumeral.from(this.decimal_ + otherVal);
  }

  /**
   * Subtract a value.
   *
   * @param other - A RomanNumeral instance or a positive integer.
   * @returns A new RomanNumeral with the difference.
   * @throws {RangeError} If the result would be less than 1.
   */
  subtract(other: RomanNumeral | number): RomanNumeral {
    const otherVal = typeof other === 'number' ? other : other.decimal_;
    return RomanNumeral.from(this.decimal_ - otherVal);
  }

  /**
   * Multiply by a value.
   *
   * @param other - A RomanNumeral instance or a positive integer.
   * @returns A new RomanNumeral with the product.
   */
  multiply(other: RomanNumeral | number): RomanNumeral {
    const otherVal = typeof other === 'number' ? other : other.decimal_;
    return RomanNumeral.from(this.decimal_ * otherVal);
  }

  /**
   * Divide by a value (integer division, truncating toward zero).
   *
   * @param other - A RomanNumeral instance or a positive integer.
   * @returns A new RomanNumeral with the quotient.
   */
  divide(other: RomanNumeral | number): RomanNumeral {
    const otherVal = typeof other === 'number' ? other : other.decimal_;
    return RomanNumeral.from(Math.trunc(this.decimal_ / otherVal));
  }

  /** Compare two RomanNumerals for equality. */
  equals(other: RomanNumeral): boolean {
    return this.decimal_ === other.decimal_;
  }

  /** Check if this value is greater than another. */
  greaterThan(other: RomanNumeral): boolean {
    return this.decimal_ > other.decimal_;
  }

  /** Check if this value is less than another. */
  lessThan(other: RomanNumeral): boolean {
    return this.decimal_ < other.decimal_;
  }
}

// ─── Utility functions ─────────────────────────────────────────────────────────

/**
 * Get the list of all valid Roman numeral symbols in descending order.
 *
 * @returns An array of symbol-value tuples.
 *
 * @example
 * ```ts
 * getSymbolMap();
 * // [['M', 1000], ['CM', 900], ['D', 500], ... ]
 * ```
 */
export function getSymbolMap(): ReadonlyArray<readonly [string, number]> {
  return SYMBOL_MAP;
}

/**
 * Convert an array of integers to their Roman numeral equivalents.
 *
 * @param values - An array of positive integers (1–3999).
 * @returns An array of Roman numeral strings.
 *
 * @example
 * ```ts
 * batchToRoman([1, 4, 9, 40, 90, 400, 1000]);
 * // ['I', 'IV', 'IX', 'XL', 'XC', 'CD', 'M']
 * ```
 */
export function batchToRoman(values: number[]): string[] {
  return values.map(toRoman);
}

/**
 * Convert an array of Roman numeral strings to their decimal values.
 *
 * @param inputs - An array of Roman numeral strings.
 * @returns An array of decimal integers.
 *
 * @example
 * ```ts
 * batchFromRoman(['I', 'IV', 'IX', 'XL']);
 * // [1, 4, 9, 40]
 * ```
 */
export function batchFromRoman(inputs: string[]): number[] {
  return inputs.map(fromRoman);
}

/**
 * Find the Roman numeral range between two values (inclusive).
 *
 * @param start - Starting Roman numeral string.
 * @param end - Ending Roman numeral string.
 * @returns An array of Roman numeral strings in ascending order.
 *
 * @example
 * ```ts
 * romanRange('I', 'X');
 * // ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
 * ```
 */
export function romanRange(start: string, end: string): string[] {
  const startVal = fromRoman(start);
  const endVal = fromRoman(end);
  const result: string[] = [];
  for (let i = startVal; i <= endVal; i++) {
    result.push(formatUnsafe(i));
  }
  return result;
}

// ─── Internal helpers ──────────────────────────────────────────────────────────

/** Convert a single Roman symbol to its value. Returns 0 for unknown. */
function symbolValue(ch: string): number {
  const values: Record<string, number> = {
    I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000,
  };
  return values[ch] ?? 0;
}

/** Parse a validated uppercase Roman numeral string to a number. */
function parseUnsafe(input: string): number {
  let total = 0;
  let i = 0;
  while (i < input.length) {
    const current = symbolValue(input[i]);
    const next = i + 1 < input.length ? symbolValue(input[i + 1]) : 0;
    if (next > current) {
      total += next - current;
      i += 2;
    } else {
      total += current;
      i += 1;
    }
  }
  return total;
}

/** Format a positive integer (1–3999) as a Roman numeral string. */
function formatUnsafe(value: number): string {
  let remaining = value;
  let result = '';
  for (const [symbol, symVal] of SYMBOL_MAP) {
    while (remaining >= symVal) {
      result += symbol;
      remaining -= symVal;
    }
  }
  return result;
}
