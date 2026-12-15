import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Activity = Record<string, unknown>;

export default function Activities() {
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    getJson<{ activities?: unknown[] }>('/api/activities')
      .then((data) => {
        if (active) {
          const values = data.activities;
          setActivities(
            Array.isArray(values)
              ? values.filter(
                  (item): item is Activity =>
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
        <h2 className="h4">Activities</h2>
        <p>Track student activity minutes and points.</p>

        {error ? (
          <p role="alert">Unable to load activities: {error}</p>
        ) : activities === null ? (
          <p role="status">Loading activities...</p>
        ) : activities.length === 0 ? (
          <p>No activities found.</p>
        ) : (
          <ul className="mb-0">
            {activities.map((activity, index) => (
              <li key={index}>
                {String(activity.type)} - {String(activity.minutes)} minutes -{' '}
                {String(activity.points)} points
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}