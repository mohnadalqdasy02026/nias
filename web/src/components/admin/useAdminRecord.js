import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api/client.js';

/**
 * Loads a single record for an admin edit screen.
 * `id` of null/undefined means "create", so nothing is fetched.
 * `url` overrides the default `${path}/${id}` when the endpoint has another
 * shape (e.g. `/admin/roles/5/record`).
 * `fallbackFetch` covers the entities that have no GET /:id endpoint: it loads
 * the collection and picks the row out of it.
 */
export function useAdminRecord({ id, path, url, fallbackFetch, onNotFound }) {
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) {
      setRecord(null);
      setLoading(false);
      return undefined;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    (fallbackFetch
      ? api.get(fallbackFetch, { auth: true }).then((rows) => {
          const list = Array.isArray(rows) ? rows : rows?.items ?? [];
          const found = list.find((r) => String(r.id) === String(id));
          if (!found) throw new Error('العنصر غير موجود');
          return found;
        })
      : api.get(url ?? `${path}/${id}`, { auth: true })
    )
      .then((data) => {
        if (alive) setRecord(data);
      })
      .catch((e) => {
        if (!alive) return;
        setError(e.message);
        onNotFound?.(e);
        // A deleted/missing record must not render an empty edit form that
        // looks saveable: send the user back to the list instead.
        if (e?.status === 404 && path) navigate(path, { replace: true });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, path, url, fallbackFetch]);

  return { record, loading, error };
}
