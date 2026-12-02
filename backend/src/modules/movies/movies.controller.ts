import type { RequestHandler } from "express";

import { getValidated } from "../../middleware/validate";

import {
  searchTitles,
  getTitleDetails,
  getDiscovery,
} from "./movies.service";

import type {
  SearchQuery,
  TitleDetailsQuery,
  TitleIdParams,
  DiscoveryQuery,
  GenreQuery,
  GenreParams,
} from "./movies.validation";

import { getTraktGenres } from "../../integrations/trakt/trakt.genres";
import { getGenreTitles } from "./genres/genres.service";

export const searchMovies: RequestHandler = async (_req, res) => {
  const query = getValidated<SearchQuery>(res, "query");

  const result = await searchTitles(query);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const getMovieDetails: RequestHandler = async (_req, res) => {
  const params = getValidated<TitleIdParams>(res, "params");
  const query = getValidated<TitleDetailsQuery>(res, "query");

  const result = await getTitleDetails(params, query);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const getGenres: RequestHandler = async (_req, res) => {
  const query = getValidated<GenreQuery>(res, "query");
  const [movies, shows] = await Promise.all([
    query.type === "series"
      ? Promise.resolve([])
      : getTraktGenres("movies"),
    query.type === "movie"
      ? Promise.resolve([])
      : getTraktGenres("shows"),
  ]);

  res.status(200).json({
    success: true,
    data: {
      movies,
      shows,
    },
  });
};

export const getTitlesByGenre: RequestHandler = async (_req, res) => {
  const params = getValidated<GenreParams>(res, "params");
  const query = getValidated<GenreQuery>(res, "query");
  const result = await getGenreTitles(params, query);
  res.status(200).json({ success: true, data: result });
};

export const getTrending: RequestHandler = async (_req, res) => {
  const query = getValidated<DiscoveryQuery>(res, "query");
  const result = await getDiscovery("trending", query);
  res.status(200).json({ success: true, data: result });
};

export const getPopular: RequestHandler = async (_req, res) => {
  const query = getValidated<DiscoveryQuery>(res, "query");
  const result = await getDiscovery("popular", query);
  res.status(200).json({ success: true, data: result });
};

export const getAnticipated: RequestHandler = async (_req, res) => {
  const query = getValidated<DiscoveryQuery>(res, "query");
  const result = await getDiscovery("anticipated", query);
  res.status(200).json({ success: true, data: result });
};
