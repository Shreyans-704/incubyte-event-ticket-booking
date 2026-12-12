import { useState } from 'react';

export interface SearchFilters {
  name: string;
  venue: string;
  category: string;
  dateFrom: string;
  dateTo: string;
  minPrice: string;
  maxPrice: string;
}

export const emptyFilters: SearchFilters = {
  name: '', venue: '', category: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '',
};

interface Props {
  onSearch: (filters: SearchFilters) => void;
  onClear: () => void;
}

export function SearchBar({ onSearch, onClear }: Props) {
  const [filters, setFilters] = useState<SearchFilters>(emptyFilters);
  const set = (key: keyof SearchFilters) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const inputClass =
    'w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-900 focus:ring-2 focus:ring-stone-200';
  const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-500';

  return (
    <form
      className="mb-6 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
      onSubmit={(e) => { e.preventDefault(); onSearch(filters); }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={labelClass} htmlFor="search-name">Event name</label>
          <input id="search-name" className={inputClass} placeholder="e.g. Music"
            value={filters.name} onChange={set('name')} />
        </div>
        <div>
          <label className={labelClass} htmlFor="search-venue">Venue</label>
          <input id="search-venue" className={inputClass} placeholder="e.g. Amphitheatre"
            value={filters.venue} onChange={set('venue')} />
        </div>
        <div>
          <label className={labelClass} htmlFor="search-category">Category</label>
          <input id="search-category" className={inputClass} placeholder="e.g. Conference"
            value={filters.category} onChange={set('category')} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelClass} htmlFor="search-min">Min price</label>
            <input id="search-min" className={inputClass} type="number" min="0" placeholder="₹"
              value={filters.minPrice} onChange={set('minPrice')} />
          </div>
          <div>
            <label className={labelClass} htmlFor="search-max">Max price</label>
            <input id="search-max" className={inputClass} type="number" min="0" placeholder="₹"
              value={filters.maxPrice} onChange={set('maxPrice')} />
          </div>
        </div>
        <div>
          <label className={labelClass} htmlFor="search-from">From date</label>
          <input id="search-from" className={inputClass} type="date"
            value={filters.dateFrom} onChange={set('dateFrom')} />
        </div>
        <div>
          <label className={labelClass} htmlFor="search-to">To date</label>
          <input id="search-to" className={inputClass} type="date"
            value={filters.dateTo} onChange={set('dateTo')} />
        </div>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button type="submit"
            className="rounded-lg bg-stone-900 px-5 py-2 text-sm font-semibold text-white hover:bg-stone-700">
            Search
          </button>
          <button type="button"
            onClick={() => { setFilters(emptyFilters); onClear(); }}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-50">
            Clear
          </button>
        </div>
      </div>
    </form>
  );
}
