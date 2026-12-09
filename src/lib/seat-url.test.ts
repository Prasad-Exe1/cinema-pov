import assert from "node:assert/strict";
import test from "node:test";
import { buildSeatViewUrl, readSeatIdFromLocation } from "./seat-url.ts";

test("reads and normalizes a shared seat identifier", () => {
  assert.equal(readSeatIdFromLocation({ search: "?seat=f8" }), "F8");
  assert.equal(readSeatIdFromLocation({ search: "?other=1" }), null);
});

test("builds a seat URL without discarding unrelated query or hash state", () => {
  assert.equal(
    buildSeatViewUrl(
      { pathname: "/room", search: "?mode=demo", hash: "#view" },
      "F8",
    ),
    "/room?mode=demo&seat=F8#view",
  );
});

test("removes only the seat parameter when returning to the map", () => {
  assert.equal(
    buildSeatViewUrl(
      { pathname: "/room", search: "?seat=F8&mode=demo", hash: "" },
      null,
    ),
    "/room?mode=demo",
  );
});
