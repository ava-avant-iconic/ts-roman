# ts-roman

> Type-safe Roman numeral utility for TypeScript — parse, format, validate, and perform arithmetic on Roman numerals. Zero dependencies.

## Features

- **Convert** integers ↔ Roman numerals with strict validation
- **Validate** Roman numeral strings with detailed error reporting
- **Arithmetic** — add, subtract, multiply, divide via the `RomanNumeral` class
- **Batch operations** — convert arrays of values in one call
- **Range generation** — enumerate all Roman numerals between two values
- **Immutable API** — all operations return new instances
- **Zero dependencies** — lightweight and tree-shakeable
- **Full TypeScript strict mode** — 100% type-safe

## Install

```bash
npm install ts-roman
```

## Quick Start

```ts
import { toRoman, fromRoman, validate, isRoman, RomanNumeral } from 'ts-roman';

// Basic conversion
toRoman(2024);        // 'MMXXIV'
fromRoman('MCMXC');   // 1990

// Validation
validate('MMXXIV');   // { valid: true }
validate('IIII');     // { valid: false, reason: 'Non-canonical form: ...' }
isRoman('hello');     // false

// Object-oriented API
const a = new RomanNumeral('X');
const b = RomanNumeral.from(20);

a.add(b).toString();      // 'XXX'
a.subtract(5).toInt();    // 5
b.multiply(2).toInt();    // 40
```

## API

### `toRoman(value: number): string`

Convert an integer (1–3999) to a Roman numeral string. Throws `RangeError` for out-of-range values.

### `fromRoman(input: string): number`

Parse a Roman numeral string to its decimal value. Throws `Error` if invalid.

### `validate(input: string): ValidationResult`

Validate a Roman numeral string. Returns `{ valid: boolean; reason?: string }`.

### `isRoman(input: string): boolean`

Quick check whether a string is a valid Roman numeral.

### `class RomanNumeral`

Immutable wrapper with arithmetic methods:

| Method | Description |
|---|---|
| `RomanNumeral.from(n)` | Create from integer |
| `.toInt()` | Get decimal value |
| `.toString()` | Get Roman numeral string |
| `.add(other)` | Add (accepts `RomanNumeral` or `number`) |
| `.subtract(other)` | Subtract |
| `.multiply(other)` | Multiply |
| `.divide(other)` | Integer division |
| `.equals(other)` | Equality check |
| `.greaterThan(other)` | Comparison |
| `.lessThan(other)` | Comparison |

### `batchToRoman(values: number[]): string[]`

Convert an array of integers to Roman numeral strings.

### `batchFromRoman(inputs: string[]): number[]`

Convert an array of Roman numeral strings to integers.

### `romanRange(start: string, end: string): string[]`

Generate all Roman numerals between `start` and `end` (inclusive).

### `getSymbolMap(): ReadonlyArray<[string, number]>`

Get the internal symbol→value mapping table.

## License

MIT © AVA-ICONIC
