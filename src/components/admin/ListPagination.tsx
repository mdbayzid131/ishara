export default function ListPagination({ page, totalPages, total, loading, onPage }: { page: number; totalPages: number; total: number; loading: boolean; onPage: (page: number) => void }) {
  return <nav aria-label="List pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm">
    <span role="status" className="text-muted">{loading ? 'Updating list…' : `${total} results · Page ${page} of ${totalPages}`}</span>
    <div className="flex gap-2"><button disabled={loading || page <= 1} onClick={() => onPage(page - 1)} className="px-4 py-2 rounded-xl border border-line bg-surface disabled:opacity-40">Previous</button><button disabled={loading || page >= totalPages} onClick={() => onPage(page + 1)} className="px-4 py-2 rounded-xl border border-line bg-surface disabled:opacity-40">Next</button></div>
  </nav>;
}
