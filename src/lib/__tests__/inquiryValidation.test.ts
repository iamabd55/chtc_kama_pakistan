import test from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, isValidLocalPhone } from "../validation/inquiry.ts";

test("isValidLocalPhone accepts valid Pakistani mobile and landline numbers", () => {
    assert.equal(isValidLocalPhone(normalizePhone("0300-1234567")), true);
    assert.equal(isValidLocalPhone(normalizePhone("+92 321 2466047")), true);
    assert.equal(isValidLocalPhone(normalizePhone("042-35712345")), true);
    assert.equal(isValidLocalPhone(normalizePhone("0213581234")), true);
});

test("isValidLocalPhone rejects fake, repeated, and sequential numbers", () => {
    assert.equal(isValidLocalPhone(normalizePhone("00000000")), false);
    assert.equal(isValidLocalPhone(normalizePhone("0000000000")), false);
    assert.equal(isValidLocalPhone(normalizePhone("00000000000")), false);
    assert.equal(isValidLocalPhone(normalizePhone("03333333333")), false);
    assert.equal(isValidLocalPhone(normalizePhone("03000000000")), false);
    assert.equal(isValidLocalPhone(normalizePhone("0123456789")), false);
    assert.equal(isValidLocalPhone(normalizePhone("01234567890")), false);
    assert.equal(isValidLocalPhone(normalizePhone("0987654321")), false);
});
