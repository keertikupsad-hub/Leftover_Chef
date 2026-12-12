import { describe, expect, it } from "vitest";
import { foodImage } from "@/lib/food-image.server";
import { foodNamePhotoKey } from "@/lib/local-food-photos";

describe("curated pantry photos", () => {
  it.each([
    ["Apple", "photo-1630563451961-ac2ff27616ab"],
    ["milk", "photo-1634141510639-d691d86f47be"],
    ["raw rice", "photo-1723475158232-819e29803f4d"],
    ["fish", "photo-1510130387422-82bed34b37e9"],
  ])("returns the matching image for %s without a search", async (name, imageId) => {
    expect(await foodImage(name)).toContain(imageId);
  });

  it("refreshes cached fish photos without invalidating other food photos", () => {
    expect(foodNamePhotoKey("fish")).toBe("food-name:curated-v3:fish");
    expect(foodNamePhotoKey("apple")).toBe("food-name:curated-v2:apple");
  });
});
