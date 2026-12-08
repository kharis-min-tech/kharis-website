import { describe, expect, it } from "vitest";
import { duplicateDayMessage, isDuplicateDayError } from "./content-repo";

describe("isDuplicateDayError", () => {
  it("recognises the index by name", () => {
    expect(
      isDuplicateDayError(
        'duplicate key value violates unique constraint "daily_entries_one_per_day"',
      ),
    ).toBe(true);
  });

  it("recognises a unique violation whatever the constraint is called", () => {
    expect(isDuplicateDayError("duplicate key value violates unique constraint")).toBe(true);
  });

  it("leaves other failures alone", () => {
    expect(isDuplicateDayError("The Kharis API returned an error (502). Try again.")).toBe(false);
    expect(isDuplicateDayError("Add a title.")).toBe(false);
    expect(isDuplicateDayError("")).toBe(false);
  });
});

describe("duplicateDayMessage", () => {
  it("names what is already there", () => {
    expect(duplicateDayMessage("reading")).toBe(
      "There is already a reading on that date. Open that day to change it.",
    );
    expect(duplicateDayMessage("prayer")).toBe(
      "There is already a prayer on that date. Open that day to change it.",
    );
  });
});
