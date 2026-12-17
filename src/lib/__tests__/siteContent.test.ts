import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SITE_CONTENT, fillTokens, formatList, mergeContent } from "../siteContent.ts";

const tokens = { models: "18", categories: "7", brands: "3", dealers: "3", cities: "2", cityList: "Lahore and Karachi" };

test("mergeContent keeps defaults when nothing is saved or the row is malformed", () => {
    assert.deepEqual(mergeContent(DEFAULT_SITE_CONTENT.home, undefined), DEFAULT_SITE_CONTENT.home);
    assert.deepEqual(mergeContent(DEFAULT_SITE_CONTENT.home, "broken"), DEFAULT_SITE_CONTENT.home);
    const merged = mergeContent(DEFAULT_SITE_CONTENT.home, { heroText: 42, whyStats: "nope" });
    assert.equal(merged.heroText, DEFAULT_SITE_CONTENT.home.heroText);
    assert.deepEqual(merged.whyStats, DEFAULT_SITE_CONTENT.home.whyStats);
});

test("mergeContent applies edits, cleared text, and shorter or longer lists", () => {
    const merged = mergeContent(DEFAULT_SITE_CONTENT.brands, {
        items: [{ slug: "kama", name: "Kama" }, { slug: "new", highlights: ["A", "", "B"] }],
    });
    assert.equal(merged.items.length, 2);
    assert.equal(merged.items[0].title, "");
    assert.deepEqual(merged.items[0].highlights, []);
    assert.deepEqual(merged.items[1].highlights, ["A", "B"]);
    assert.equal(mergeContent(DEFAULT_SITE_CONTENT.home, { heroText: "" }).heroText, "");
    assert.deepEqual(mergeContent(DEFAULT_SITE_CONTENT.brands, { items: [] }).items, []);
});

test("mergeContent keeps saved bullets even though the first default section has none", () => {
    const merged = mergeContent(DEFAULT_SITE_CONTENT.privacy, {
        sections: [{ title: "T", paragraphs: ["p"], bullets: ["one"] }],
    });
    assert.deepEqual(merged.sections, [{ title: "T", paragraphs: ["p"], bullets: ["one"] }]);
});

test("fillTokens replaces known tokens deeply and leaves unknown ones alone", () => {
    assert.deepEqual(fillTokens({ a: ["{models} of {cities}"], b: { c: "{unknown} {cityList}" } }, tokens), {
        a: ["18 of 2"],
        b: { c: "{unknown} Lahore and Karachi" },
    });
});

test("formatList reads naturally", () => {
    assert.equal(formatList([]), "");
    assert.equal(formatList(["Lahore"]), "Lahore");
    assert.equal(formatList(["Lahore", "Karachi", "Faisalabad"]), "Lahore, Karachi and Faisalabad");
});
