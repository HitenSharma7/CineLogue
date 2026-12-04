export interface TitleIds {
  imdb: string | null;
  tmdb: number | null;

  /**
   * Legacy compatibility field.
   * Trakt does not provide MDBList IDs, so this will remain null
   * until the frontend contract is deliberately migrated.
   */
  mdblist: string | null;
}

export type TitleType = "movie" | "show" | "series" | null;

export interface TitleSummary {
  ids: TitleIds;
  title: string;
  year: number | null;
  type: TitleType;
  poster: string | null;

  /**
   * Provider search score.
   * This is NOT a movie rating.
   */
  score: number | null;
}

export interface CrewMember {
  /**
   * TMDB person ID, when Trakt provides a TMDB mapping.
   * This is not the Trakt person ID.
   */
  tmdb_id: number | null;

  name: string;
  role: string | null;
  profile: string | null;
}

export interface CreditsCounts {
  cast_count: number;
  crew_count: number;
  guest_count: number;
  total_count: number;
  writer_count: number;
  director_count: number;
}

export interface Credits {
  directors: CrewMember[];
  writers: CrewMember[];
  actors: CrewMember[];
  guests: CrewMember[];
  counts: CreditsCounts | null;
}

export interface TitleDetails {
  ids: TitleIds;
  title: string;
  year: number | null;
  type: TitleType;
  poster: string | null;
  plot: string | null;
  genres: string[];
  runtime: number | null;
  releaseDate: string | null;

  /**
   * Legacy/simple frontend fields.
   * Keep them for backward compatibility.
   */
  director: string[];
  cast: string[];

  /**
   * Full Trakt-derived cast and crew data.
   */
  credits: Credits | null;

  backdrop: string | null;
  rating: number | null;
  /** Optional official trailer URL supplied by Trakt. */
  trailer?: string | null;
}

export interface Pagination {
  page: number | null;
  pages: number | null;
  total: number | null;
}

export interface SearchResult {
  results: TitleSummary[];
  pagination: Pagination;
}