CREATE TABLE editorial_articles (
  slug TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  author TEXT NOT NULL,
  work_id TEXT,
  artist_id TEXT,
  cover_id TEXT,
  body TEXT NOT NULL,
  references_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('borrador', 'publicado')),
  updated_at TEXT NOT NULL,
  published_at TEXT,
  revision INTEGER NOT NULL CHECK (revision > 0),
  CHECK ((work_id IS NULL) != (artist_id IS NULL))
);
--> statement-breakpoint
CREATE TABLE editorial_revisions (
  slug TEXT NOT NULL REFERENCES editorial_articles(slug),
  revision INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('borrador', 'publicado')),
  saved_at TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  PRIMARY KEY (slug, revision)
);
