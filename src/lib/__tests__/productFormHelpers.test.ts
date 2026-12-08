import test from "node:test";
import assert from "node:assert/strict";
import {
    parseFeaturesText,
    normalizeFeatureRows,
    parseSpecsText,
    serializeSpecRowsToText,
    serializeSpecRowsToRecord,
} from "../productFormHelpers.ts";

test("parseFeaturesText trims, ignores empty lines, caps length, and removes em dashes", () => {
    const long = "A".repeat(250);
    const result = parseFeaturesText(`  First feature \n\n  Second \u2014 feature \n${long}`);
    assert.equal(result.length, 3);
    assert.equal(result[0], "First feature");
    assert.equal(result[1], "Second - feature");
    assert.equal(result[2].length, 200);
});

test("normalizeFeatureRows filters empty rows and trims", () => {
    assert.deepEqual(normalizeFeatureRows(["  ", " ABS Brakes ", ""]), ["ABS Brakes"]);
});

test("parseSpecsText preserves colons in values, handles unicode, and flags missing labels", () => {
    const input = [
        "Engine: Yuchai 375 HP: Euro III",
        "Clutch: \u00d8430mm diaphragm",
        "  ",
        "Line without colon",
    ].join("\n");

    const rows = parseSpecsText(input);
    assert.equal(rows.length, 3);
    assert.equal(rows[0].label, "Engine");
    assert.equal(rows[0].value, "Yuchai 375 HP: Euro III");
    assert.equal(rows[0].error, undefined);

    assert.equal(rows[1].label, "Clutch");
    assert.equal(rows[1].value, "\u00d8430mm diaphragm");

    assert.equal(rows[2].label, "");
    assert.equal(rows[2].value, "Line without colon");
    assert.ok(rows[2].error);
});

test("serializeSpecRowsToRecord rejects rows with value but no label", () => {
    const res = serializeSpecRowsToRecord([
        { id: "1", label: "Fuel tank", value: "600 L" },
        { id: "2", label: "", value: "Orphan value" },
    ]);
    assert.equal(res.hasError, true);
    assert.ok(res.validatedRows[1].error);
});

test("serializeSpecRowsToText round-trips cleanly", () => {
    const text = serializeSpecRowsToText([
        { id: "1", label: "Gearbox", value: "6-speed manual" },
        { id: "2", label: "", value: "" },
    ]);
    assert.equal(text, "Gearbox: 6-speed manual");
});
