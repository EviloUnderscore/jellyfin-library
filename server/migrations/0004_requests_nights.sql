CREATE TABLE media_request (
    id SERIAL PRIMARY KEY,
    media_type TEXT NOT NULL CHECK (media_type IN ('movie', 'tv')),
    tmdb_id TEXT NOT NULL,
    name TEXT NOT NULL,
    year INT,
    overview TEXT,
    poster_path TEXT,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'available', 'rejected')),
    requested_by TEXT NOT NULL REFERENCES app_user (jellyfin_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    UNIQUE (media_type, tmdb_id)
);

CREATE TABLE media_request_vote (
    request_id INT NOT NULL REFERENCES media_request (id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES app_user (jellyfin_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (request_id, user_id)
);

CREATE TABLE movie_night (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    scheduled_at TIMESTAMPTZ,
    created_by TEXT NOT NULL REFERENCES app_user (jellyfin_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    winner_id TEXT REFERENCES title (id) ON DELETE SET NULL
);

CREATE TABLE movie_night_candidate (
    night_id INT NOT NULL REFERENCES movie_night (id) ON DELETE CASCADE,
    title_id TEXT NOT NULL REFERENCES title (id) ON DELETE CASCADE,
    added_by TEXT NOT NULL REFERENCES app_user (jellyfin_id) ON DELETE CASCADE,
    added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (night_id, title_id)
);

CREATE TABLE movie_night_vote (
    night_id INT NOT NULL,
    title_id TEXT NOT NULL,
    user_id TEXT NOT NULL REFERENCES app_user (jellyfin_id) ON DELETE CASCADE,
    PRIMARY KEY (night_id, title_id, user_id),
    FOREIGN KEY (night_id, title_id) REFERENCES movie_night_candidate (night_id, title_id) ON DELETE CASCADE
);
