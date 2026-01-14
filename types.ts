export interface Genre {
  id: number;
  name: string;
}

export interface Movie {
  id: number;
  title?: string;
  name?: string; // For TV shows
  backdrop_path?: string;
  poster_path?: string;
  overview: string;
  media_type: 'movie' | 'tv' | 'person';
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  popularity?: number;
  character?: string;
}

export interface Cast {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface PersonDetails {
  id: number;
  name: string;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  profile_path: string | null;
  known_for_department: string;
  images?: { profiles: { file_path: string }[] };
}

export interface Video {
  id: string;
  key: string;
  site: string;
  type: string;
}

export interface Episode {
  id: number;
  name: string;
  overview: string;
  still_path: string | null;
  air_date: string;
  episode_number: number;
  season_number: number;
  vote_average: number;
  runtime?: number;
}

export interface EpisodeDetails extends Episode {
  guest_stars?: Cast[];
  crew?: any[];
}

export interface SeasonDetails {
  _id: string;
  air_date: string;
  name: string;
  overview: string;
  id: number;
  poster_path: string | null;
  season_number: number;
  episodes: Episode[];
}

export interface Collection {
  id: number;
  name: string;
  poster_path: string;
  backdrop_path: string;
  parts: Movie[];
}

export interface MovieDetails extends Movie {
  runtime?: number;
  tagline?: string;
  genres?: Genre[];
  videos?: { results: Video[] };
  credits?: { cast: Cast[]; crew: any[] };
  created_by?: { id: number; name: string; profile_path: string | null }[];
  similar?: { results: Movie[] };
  recommendations?: { results: Movie[] };
  belongs_to_collection?: {
    id: number;
    name: string;
    poster_path: string;
    backdrop_path: string;
  };
  seasons?: {
    air_date: string;
    episode_count: number;
    id: number;
    name: string;
    overview: string;
    poster_path: string;
    season_number: number;
  }[];
  number_of_seasons?: number;
}

export interface TMDBResponse {
  page: number;
  results: Movie[];
  total_pages: number;
  total_results: number;
}

export interface VidFastProgressItem {
  id: number;
  type: 'movie' | 'tv';
  title: string;
  poster_path: string;
  backdrop_path: string;
  progress: {
    watched: number;
    duration: number;
  };
  last_season_watched?: number;
  last_episode_watched?: number;
  episode_still_path?: string | null; // New: Specific episode image
  episode_name?: string;              // New: Specific episode title
  updated_at: number;
}

export interface OMDBData {
  Title: string;
  Year: string;
  Rated: string;
  Released: string;
  Runtime: string;
  Genre: string;
  Director: string;
  Writer: string;
  Actors: string;
  Plot: string;
  Language: string;
  Country: string;
  Awards: string;
  Poster: string;
  Ratings: { Source: string; Value: string }[];
  Metascore: string;
  imdbRating: string;
  imdbVotes: string;
  imdbID: string;
  Type: string;
  DVD: string;
  BoxOffice: string;
  Production: string;
  Website: string;
  Response: string;
}

export interface OMDBResponse {
    data: OMDBData | null;
    error: string | null;
}