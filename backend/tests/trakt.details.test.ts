
import { beforeEach, describe, expect, it, vi } from "vitest";

const { traktGet } = vi.hoisted(() => ({
  traktGet: vi.fn(),
}));

vi.mock("../src/integrations/trakt/trakt.client", () => ({
  traktGet,
}));

import { traktDetailsService } from "../src/integrations/trakt/trakt.details";

describe("Trakt details service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches movie details with full extended data and images", async () => {
    const movie = {
      title: "The Matrix",
      year: 1999,
      ids: {
        trakt: 123,
        slug: "the-matrix-1999",
      },
    };

    traktGet.mockResolvedValue({
      found: true,
      response: {
        data: movie,
        headers: {},
      },
    });

    const result = await traktDetailsService.movie("the-matrix-1999");

    expect(traktGet).toHaveBeenCalledWith(
      "/movies/the-matrix-1999",
      {
        extended: "full,images",
      },
    );

    expect(result).toEqual({
      found: true,
      response: {
        data: movie,
        headers: {},
      },
    });
  });

  it("fetches show credits from the people endpoint", async () => {
    const credits = {
      cast: [],
      crew: {},
    };

    traktGet.mockResolvedValue({
      found: true,
      response: {
        data: credits,
        headers: {},
      },
    });

    const result = await traktDetailsService.showCredits("game-of-thrones");

    expect(traktGet).toHaveBeenCalledWith(
      "/shows/game-of-thrones/people",
      {
        extended: "full",
      },
    );

    expect(result).toEqual({
      found: true,
      response: {
        data: credits,
        headers: {},
      },
    });
  });

  it("rejects identifiers containing spaces", () => {
    expect(() =>
      traktDetailsService.movie("slug with spaces"),
    ).toThrow(
      "A valid movie or show identifier is required.",
    );

    expect(traktGet).not.toHaveBeenCalled();
  });

  it("rejects empty identifiers", () => {
    expect(() =>
      traktDetailsService.show(""),
    ).toThrow(
      "A valid movie or show identifier is required.",
    );

    expect(traktGet).not.toHaveBeenCalled();
  });
});
