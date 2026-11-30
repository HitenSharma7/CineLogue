
import { AppError } from "../../utils/AppError";
import type {
  SearchQuery,
  TitleDetailsQuery,
  TitleIdParams,
} from "./movies.validation";

function catalogueProviderPending(): AppError {
  return new AppError(
    503,
    "CATALOGUE_PROVIDER_PENDING",
    "Catalogue provider integration is pending.",
  );
}

export async function searchTitles(_query: SearchQuery): Promise<never> {
  throw catalogueProviderPending();
}

export async function getTitleDetails(
  params: TitleIdParams,
  query: TitleDetailsQuery,
): Promise<never> {
  const isImdbId = params.id.startsWith("tt");

  if (!isImdbId && !query.type) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Request validation failed.",
      [
        {
          location: "query",
          path: "type",
          message:
            "type (movie or series) is required when using a TMDb id",
        },
      ],
    );
  }

  throw catalogueProviderPending();
}
