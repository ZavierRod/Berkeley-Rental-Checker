CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION brc_normalize_search_address(input text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
AS $$
  SELECT trim(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(
                regexp_replace(
                  regexp_replace(
                    regexp_replace(
                      regexp_replace(
                        regexp_replace(
                          regexp_replace(lower(input), '[.,]', ' ', 'g'),
                          '\mavenue\M', 'ave', 'g'
                        ),
                        '\mboulevard\M', 'blvd', 'g'
                      ),
                      '\mcourt\M', 'ct', 'g'
                    ),
                    '\mdrive\M', 'dr', 'g'
                  ),
                  '\mlane\M', 'ln', 'g'
                ),
                '\mplace\M', 'pl', 'g'
              ),
              '\mroad\M', 'rd', 'g'
            ),
            '\mstreet\M', 'st', 'g'
          ),
          '\mterrace\M', 'ter', 'g'
        ),
        '\mcalifornia\M', 'ca', 'g'
      ),
      '\s+', ' ', 'g'
    )
  );
$$;

CREATE INDEX properties_search_address_trgm_idx
ON properties
USING gin (brc_normalize_search_address(normalized_address) gin_trgm_ops);

CREATE INDEX address_aliases_search_address_trgm_idx
ON address_aliases
USING gin (brc_normalize_search_address(normalized_address) gin_trgm_ops)
WHERE status = 'ACTIVE';

CREATE TABLE unmatched_search_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  normalized_query varchar(240) NOT NULL,
  search_count integer NOT NULL DEFAULT 1,
  first_searched_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_searched_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT unmatched_search_logs_search_count_check CHECK (search_count > 0),
  CONSTRAINT unmatched_search_logs_normalized_query_format_check CHECK (
    normalized_query = brc_normalize_search_address(normalized_query)
    AND normalized_query <> ''
  )
);

CREATE UNIQUE INDEX unmatched_search_logs_normalized_query_key
ON unmatched_search_logs(normalized_query);

CREATE INDEX unmatched_search_logs_last_searched_at_idx
ON unmatched_search_logs(last_searched_at);

COMMENT ON TABLE unmatched_search_logs IS
'Aggregate unmatched fictional/demo address queries only. Deliberately has no user, session, IP, or user-agent columns.';
