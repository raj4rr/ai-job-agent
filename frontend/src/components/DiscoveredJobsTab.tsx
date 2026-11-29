import { useEffect, useRef, useState } from 'react';
import { Job } from '../types';

type Props = {
  jobs: Job[];
  onFilter: (keywords: string, locations: string) => void;
  onPrepare: (jobId: number) => void;
};

export function DiscoveredJobsTab({ jobs, onFilter, onPrepare }: Props) {
  const [localKeywords, setLocalKeywords] = useState('');
  const [localLocations, setLocalLocations] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(20);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(20);
  }, [jobs]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(prev + 20, jobs.length));
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [jobs.length]);

  return (
    <section>
      <div className="panel">
        <h2>Search local discovered jobs</h2>
        <div className="row">
          <input
            aria-label="Filter local jobs by keywords"
            placeholder="Keywords (e.g. Java, Spring Boot, React)"
            value={localKeywords}
            onChange={(e) => setLocalKeywords(e.target.value)}
          />
          <input
            aria-label="Filter local jobs by locations"
            placeholder="Locations (e.g. Germany, Remote)"
            value={localLocations}
            onChange={(e) => setLocalLocations(e.target.value)}
          />
          <button type="button" onClick={() => onFilter(localKeywords, localLocations)}>
            Search local jobs
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              setLocalKeywords('');
              setLocalLocations('');
              onFilter('', '');
            }}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="sectionhead">
        <h2>Discovered jobs</h2>
        <span>Showing {Math.min(visibleCount, jobs.length)} of {jobs.length} stored</span>
      </div>
      <div className="cards">
        {jobs.slice(0, visibleCount).map((j) => (
          <article className="job" key={j.id}>
            <div className="jobtop">
              <span className="pill">{j.source}</span>
              <b>{Math.round(j.matchScore || 0)}% match</b>
            </div>
            <h3>{j.title}</h3>
            <p>{j.company} · {j.location}</p>
            <p className="muted">{j.matchReason}</p>
            <div className="row">
              <a href={j.url} target="_blank" rel="noreferrer">View original posting ↗</a>
              <button type="button" onClick={() => onPrepare(j.id)}>Prepare application</button>
            </div>
          </article>
        ))}
      </div>
      {visibleCount < jobs.length && (
        <div ref={loadMoreRef} style={{ textAlign: 'center', padding: '24px 0' }}>
          <button
            type="button"
            className="secondary"
            onClick={() => setVisibleCount((prev) => Math.min(prev + 20, jobs.length))}
          >
            Load next 20 jobs ({jobs.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </section>
  );
}
