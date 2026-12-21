ALTER TABLE app_user RENAME COLUMN is_admin TO jellyfin_admin;
ALTER TABLE app_user ADD COLUMN site_admin BOOLEAN NOT NULL DEFAULT FALSE;
