import test from "node:test";
import assert from "node:assert/strict";
import {
    isSafeLink,
    isSafeLinkOrStoragePath,
    sanitizeDashesDeep,
    findUnsafeLinkField,
    moveItem,
    isLongTextField,
    humanizeKey,
} from "../validation/siteLinks.ts";
import { parseMediaRow } from "../validation/media.ts";

test("isSafeLink accepts empty, site paths and http(s)", () => {
    for (const ok of ["", "/", "/products", "https://example.com/a?b=1", "http://x.pk"]) assert.equal(isSafeLink(ok), true, ok);
});

test("isSafeLink rejects protocol-relative, scripts and junk", () => {
    for (const bad of ["//evil.com", "javascript:alert(1)", "data:text/html,x", "ftp://x.com", "products", "/a\\b", "https://"]) {
        assert.equal(isSafeLink(bad), false, bad);
    }
});

test("storage paths are valid only where allowed", () => {
    assert.equal(isSafeLinkOrStoragePath("gallery/x.jpg"), true);
    assert.equal(isSafeLinkOrStoragePath("javascript:alert(1)"), false);
    assert.equal(isSafeLinkOrStoragePath("../secret"), false);
    assert.equal(isSafeLinkOrStoragePath("//evil.com/x.jpg"), false);
});

test("sanitizeDashesDeep cleans nested strings only", () => {
    const out = sanitizeDashesDeep({ a: "x\u2014y", list: [{ b: "1\u20132" }, "z\u2014"], n: 3 });
    assert.deepEqual(out, { a: "x-y", list: [{ b: "1-2" }, "z-"], n: 3 });
});

test("findUnsafeLinkField names the offending field", () => {
    assert.equal(findUnsafeLinkField({ tiles: [{ title: "a", link: "javascript:x" }] }), "link");
    assert.equal(findUnsafeLinkField({ logo: "//x.com" }), "logo");
    assert.equal(findUnsafeLinkField({ title: "javascript:x", link: "/ok" }), null);
});

test("moveItem moves within range and ignores the rest", () => {
    assert.deepEqual(moveItem([1, 2, 3], 0, 1), [2, 1, 3]);
    assert.deepEqual(moveItem([1, 2, 3], 2, 1), [1, 3, 2]);
    assert.deepEqual(moveItem([1, 2, 3], 0, -1), [1, 2, 3]);
    assert.deepEqual(moveItem([1, 2, 3], 2, 3), [1, 2, 3]);
});

test("field helpers", () => {
    assert.equal(isLongTextField("title", "short"), false);
    assert.equal(isLongTextField("heroText", "short"), true);
    assert.equal(isLongTextField("title", "x".repeat(71)), true);
    assert.equal(humanizeKey("heroLineOne"), "Hero line one");
});

test("parseMediaRow whitelists columns, validates and strips dashes", () => {
    const ok = parseMediaRow("gallery_items", { title: "A\u2014B", image_url: "gallery/x.jpg", category: "event", evil: 1 }, false);
    assert.ok(ok.ok);
    if (ok.ok) {
        assert.equal(ok.data.title, "A-B");
        assert.equal("evil" in ok.data, false);
        assert.equal(ok.data.is_active, true);
    }
    assert.equal(parseMediaRow("gallery_items", { title: "A", image_url: "x.jpg", category: "nope" }, false).ok, false);
    assert.equal(parseMediaRow("client_logos", { name: "N", logo_url: "a.png", website_url: "javascript:x" }, false).ok, false);
    const patch = parseMediaRow("certifications", { is_active: false }, true);
    assert.ok(patch.ok);
    if (patch.ok) assert.deepEqual(patch.data, { is_active: false });
});
