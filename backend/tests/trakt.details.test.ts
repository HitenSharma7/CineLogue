import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/integrations/trakt/trakt.client", () => ({
  traktGet: vi.fn(),
}));

import { traktGet } from "../src/integrations/trakt/trakt.client";
import { traktDetailsService } from "../src/integrations/trakt/trakt.details";

const mockedTraktGet = vi.mocked(traktGet);

describe("Trakt details service", () => {
  beforeEach(() => mockedTraktGet.mockReset());

  it("fetches movie details with full extended data", async () => {
    mockedTraktGet.mockResolvedValue({ found: true } as never);
    await traktDetailsService.movie("123");

    expect(mockedTraktGet).toHaveBeenCalledWith("/movies/123", {
      extended: "full",
    });
  });

  it("fetches show credits from the people endpoint", async () => {
    mockedTraktGet.mockResolvedValue({ found: true } as never);
    await traktDetailsService.showCredits("some-show");

    expect(mockedTraktGet).toHaveBeenCalledWith(
      "/shows/some-show/people",
      { extended: "full" },
    );
  });

  it("URL-encodes title identifiers", async () => {
    mockedTraktGet.mockResolvedValue({ found: true } as never);
    await traktDetailsService.movie("slug with spaces");

    expect(mockedTraktGet).toHaveBeenCalledWith(
      "/movies/slug%20with%20spaces",
      { extended: "full" },
    );
  });

  it("rejects empty identifiers", async () => {
    await expect(traktDetailsService.show("  ")).rejects.toThrow(
      "Invalid Trakt title identifier.",
    );
    expect(mockedTraktGet).not.toHaveBeenCalled();
  });
});
