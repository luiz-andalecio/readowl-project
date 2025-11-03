"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { BOOK_GENRES_MASTER, BOOK_STATUS_LABEL, type BookStatus } from '@/types/book';
import { Search as SearchIcon, Filter as FilterIcon, Tags } from 'lucide-react';

type SortOption = 'alpha' | 'popularity' | 'rating' | 'newest' | 'genre';

const sortLabels: Record<SortOption, string> = {
  alpha: 'Nome',
  popularity: 'Popularidade',
  rating: 'Avaliação',
  newest: 'Data',
  genre: 'Gênero literário',
};

export default function SearchFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const queryParam = (params?.get('q') || params?.get('query') || '').trim();
  const statusParam = (params?.get('status') || '').trim().toUpperCase() as BookStatus | '';
  const sortParam = ((params?.get('sort') || '') as SortOption) || 'popularity';
  const genresParam = (params?.get('genres') || '').trim();

  const [q, setQ] = useState(queryParam);
  const [status, setStatus] = useState<BookStatus | ''>(statusParam || '');
  const [sort, setSort] = useState<SortOption>(sortParam);
  const [genreFilter, setGenreFilter] = useState('');
  const [selectedGenres, setSelectedGenres] = useState<string[]>(() => genresParam ? genresParam.split(',').filter(Boolean) : []);

  useEffect(() => {
    setQ(queryParam);
  }, [queryParam]);
  useEffect(() => { setStatus(statusParam || ''); }, [statusParam]);
  useEffect(() => { setSort(sortParam); }, [sortParam]);
  useEffect(() => { setSelectedGenres(genresParam ? genresParam.split(',').filter(Boolean) : []); }, [genresParam]);

  const filteredGenres = useMemo(
    () => BOOK_GENRES_MASTER.filter(g => g.toLowerCase().includes(genreFilter.toLowerCase())),
    [genreFilter]
  );

  // Debounced push/replace for search
  useEffect(() => {
    const id = setTimeout(() => {
      const sp = new URLSearchParams(params?.toString());
      if (q.trim()) {
        sp.set('query', q.trim());
        sp.delete('q'); // normalize to `query`
      } else {
        sp.delete('query');
        sp.delete('q');
      }
      sp.delete('cursor');
      router.replace(`${pathname}?${sp.toString()}`);
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const updateParam = useCallback((key: string, value?: string) => {
    const sp = new URLSearchParams(params?.toString());
    if (value && value.length) sp.set(key, value); else sp.delete(key);
    sp.delete('cursor');
    router.replace(`${pathname}?${sp.toString()}`);
  }, [params, pathname, router]);

  const toggleGenre = (g: string) => {
    setSelectedGenres(prev => {
      const next = prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g];
      updateParam('genres', next.join(','));
      return next;
    });
  };

  const onStatusChange = (v: string) => {
    const norm = (v || '').toUpperCase();
    setStatus((norm as BookStatus) || '');
    updateParam('status', norm || undefined);
  };

  const onSortChange = (v: SortOption) => {
    setSort(v);
    updateParam('sort', v);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 mt-4">
      <div className="bg-readowl-purple-medium/90 backdrop-blur border border-white/10 rounded-xl shadow-xl overflow-hidden">
        {/* Top search bar */}
        <div className="p-3 sm:p-4 border-b border-white/10">
          <form role="search" onSubmit={(e) => e.preventDefault()} className="group flex items-center bg-white/95 focus-within:ring-2 ring-offset-0 ring-readowl-purple-light/60 overflow-hidden transition-all duration-300 w-full shadow-sm">
            <input
              name="q"
              placeholder="Pesquisar pelo título..."
              className="bg-transparent px-4 py-2 sm:py-2.5 text-sm sm:text-base text-readowl-purple-dark placeholder:text-readowl-purple-dark/60 focus:outline-none w-full"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className="px-3 text-readowl-purple-dark/70">
              <SearchIcon className="w-5 h-5" />
            </div>
          </form>
        </div>

        {/* Bottom area: dropdowns + genres */}
        <div className="p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Status */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-white flex items-center gap-2">
              <FilterIcon className="w-4 h-4 opacity-80" aria-hidden />
              Status
            </label>
            <select
              value={status || ''}
              onChange={(e) => onStatusChange(e.target.value)}
              className="bg-white text-readowl-purple-dark px-3 py-2 text-sm border-2 border-white/60 focus:ring-2 focus:ring-readowl-purple-dark"
            >
              <option value="">Todos</option>
              {/* Order: COMPLETED, ONGOING, HIATUS, PAUSED with labels */}
              {(['COMPLETED','ONGOING','HIATUS','PAUSED'] as BookStatus[]).map((s) => (
                <option key={s} value={s}>{BOOK_STATUS_LABEL[s]}</option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-white flex items-center gap-2">
              <FilterIcon className="w-4 h-4 opacity-80" aria-hidden />
              Ordenação
            </label>
            <select
              value={sort}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="bg-white text-readowl-purple-dark px-3 py-2 text-sm border-2 border-white/60 focus:ring-2 focus:ring-readowl-purple-dark"
            >
              {(Object.keys(sortLabels) as SortOption[]).map((k) => (
                <option key={k} value={k}>{sortLabels[k]}</option>
              ))}
            </select>
          </div>

          {/* Genres */}
          <div className="lg:col-span-1">
            <label className="text-sm font-semibold text-white mb-1 flex items-center gap-2">
              <Tags className="w-4 h-4 opacity-80" aria-hidden />
              Gêneros
            </label>
            <div className="w-full bg-readowl-purple-extradark/70 border border-white/10 p-3 max-h-48 overflow-y-auto">
              <div className="relative">
                <input
                  type="text"
                  value={genreFilter}
                  onChange={e => setGenreFilter(e.target.value)}
                  placeholder="Buscar gênero..."
                  className="w-full bg-white border-2 border-white/60 focus:ring-2 focus:ring-readowl-purple-dark pl-4 pr-4 py-2 text-sm text-readowl-purple placeholder-readowl-purple/50 mb-3"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {filteredGenres.map(g => {
                  const id = `genre-${g}`;
                  const checked = selectedGenres.includes(g);
                  return (
                    <label key={g} htmlFor={id} className={`flex items-center justify-center px-2 py-1 cursor-pointer text-[11px] font-medium select-none transition border border-white/10 whitespace-pre-line text-center leading-tight min-h-[34px] ${checked ? 'bg-readowl-purple-extradark text-white ring-2 ring-white/30' : 'bg-readowl-purple-light text-white/90 hover:bg-readowl-purple-dark'}`}>
                      <input id={id} type="checkbox" checked={checked} onChange={() => toggleGenre(g)} className="hidden" />
                      {g}
                    </label>
                  );
                })}
                {filteredGenres.length === 0 && (<span className="text-xs text-white/80 col-span-full">Nenhum gênero encontrado</span>)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
