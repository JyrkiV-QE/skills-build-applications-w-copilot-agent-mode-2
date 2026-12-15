import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Suggestion = Record<string, unknown>;

export default function Workouts() {
  const [suggestions, setSuggestions] = useState<Suggestion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getJson<{ suggestions?: unknown[] }>(
      '/api/workouts/suggestions/mona%40example.com'
    )
      .then((data) => {
        if (active) {
          const values = data.suggestions;
          setSuggestions(
            Array.isArray(values)
              ? values.filter(
                  (item): item is Suggestion =>
                    typeof item === 'object' && item !== null
                )
              : []
          );
        }
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : 'Unknown error'
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">Workout suggestions</h2>
        <p>Recommend workouts from activity patterns.</p>

        {error ? (
          <p role="alert">Unable to load workout suggestions: {error}</p>
        ) : suggestions === null ? (
          <p role="status">Loading workout suggestions...</p>
        ) : suggestions.length === 0 ? (
          <p>No workout suggestions found.</p>
        ) : (
          <ul className="mb-0">
            {suggestions.map((suggestion, index) => (
              <li key={index}>
                {String(suggestion.title)}
                {suggestion.reason
                  ? ` - ${String(suggestion.reason)}`
                  : ''}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
