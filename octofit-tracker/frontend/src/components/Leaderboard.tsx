import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type LeaderboardEntry = Record<string, unknown>;

export default function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getJson<{ leaderboard?: unknown[] }>('/api/leaderboard')
      .then((data) => {
        if (active) {
          const values = data.leaderboard;
          setEntries(
            Array.isArray(values)
              ? values.filter(
                  (item): item is LeaderboardEntry =>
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
        <h2 className="h4">Leaderboard</h2>
        <p>Compare team point totals.</p>

        {error ? (
          <p role="alert">Unable to load leaderboard: {error}</p>
        ) : entries === null ? (
          <p role="status">Loading leaderboard...</p>
        ) : entries.length === 0 ? (
          <p>No leaderboard scores found.</p>
        ) : (
          <ul className="mb-0">
            {entries.map((entry, index) => (
              <li key={index}>
                #{String(entry.rank)} {String(entry.teamName)} -{' '}
                {String(entry.totalPoints)} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
