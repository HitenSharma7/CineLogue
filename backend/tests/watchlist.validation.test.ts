import { describe, expect, it } from "vitest";
import { addWatchlistBodySchema, watchlistItemParamsSchema, watchlistQuerySchema } from "../src/modules/watchlist/watchlist.validation";

describe("watchlist validation", () => {
  it.each(["tt0111161", "123", "9876543210"])("accepts supported provider ID %s", id => {
    expect(addWatchlistBodySchema.safeParse({ id, type: "movie" }).success).toBe(true);
  });

  it.each(["", "tt123", "ttabcdefgh", "12abc", "-12", "  "])("rejects invalid provider ID %s", id => {
    expect(addWatchlistBodySchema.safeParse({ id, type: "movie" }).success).toBe(false);
  });

  it("accepts movie and series types only", () => {
    expect(addWatchlistBodySchema.safeParse({ id: "tt0111161", type: "series" }).success).toBe(true);
    expect(addWatchlistBodySchema.safeParse({ id: "tt0111161", type: "show" }).success).toBe(false);
  });

  it("rejects unknown body properties", () => {
    expect(addWatchlistBodySchema.safeParse({ id: "tt0111161", type: "movie", userId: "attacker" }).success).toBe(false);
  });

  it("coerces and bounds pagination", () => {
    expect(watchlistQuerySchema.parse({ page: "2", limit: "50" })).toEqual({ page: 2, limit: 50 });
    expect(watchlistQuerySchema.safeParse({ page: "0", limit: "51" }).success).toBe(false);
  });

  it("requires a UUID for removal", () => {
    expect(watchlistItemParamsSchema.safeParse({ mediaItemId: "550e8400-e29b-41d4-a716-446655440000" }).success).toBe(true);
    expect(watchlistItemParamsSchema.safeParse({ mediaItemId: "not-a-uuid" }).success).toBe(false);
  });
});
