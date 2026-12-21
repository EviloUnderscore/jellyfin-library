CREATE TABLE title (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK (kind IN ('movie', 'series')),
    name TEXT NOT NULL,
    original_name TEXT,
    year INT,
    overview TEXT,
    genres TEXT[] NOT NULL DEFAULT '{}',
    directors TEXT[] NOT NULL DEFAULT '{}',
    actors TEXT[] NOT NULL DEFAULT '{}',
    rating NUMERIC(4, 2),
    official_rating TEXT,
    original_language TEXT,
    tmdb_id TEXT,
    added_on DATE,
    runtime INT,
    poster TEXT,
    backdrop TEXT,
    height INT,
    hdr TEXT,
    audio_langs TEXT[] NOT NULL DEFAULT '{}',
    subtitle_langs TEXT[] NOT NULL DEFAULT '{}',
    check_status TEXT NOT NULL DEFAULT 'ok',
    end_year INT,
    series_status TEXT,
    episode_count INT,
    details JSONB NOT NULL DEFAULT '{}',
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX title_tmdb_idx ON title (kind, tmdb_id);

CREATE TABLE catalog_import (
    id SERIAL PRIMARY KEY,
    generated_at TIMESTAMPTZ NOT NULL,
    imported_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    movie_count INT NOT NULL,
    series_count INT NOT NULL
);
