type Props = {
  keywords: string;
  locations: string;
  onKeywordsChange: (v: string) => void;
  onLocationsChange: (v: string) => void;
  onSearch: () => void;
  onRunWebAgent: () => void;
};

export function WebsearchTab({
  keywords,
  locations,
  onKeywordsChange,
  onLocationsChange,
  onSearch,
  onRunWebAgent,
}: Props) {
  return (
    <section className="panel">
      <h2>Websearch</h2>
      <label htmlFor="search-keywords">Keywords</label>
      <input id="search-keywords" value={keywords} onChange={(e) => onKeywordsChange(e.target.value)} />
      <label htmlFor="search-locations">Locations</label>
      <input id="search-locations" value={locations} onChange={(e) => onLocationsChange(e.target.value)} />
      <div className="row">
        <button type="button" onClick={onSearch}>Search jobs</button>
        <button type="button" className="secondary" onClick={onRunWebAgent}>Run Web Search Agent</button>
      </div>
    </section>
  );
}
