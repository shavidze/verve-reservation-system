import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '~/lib/api';
import type { BackendAdminReviewDto } from '~/lib/api-client';
import { cn } from '~/lib/utils';
import { formatDateGe } from '~/lib/utils/date';

const PAGE_SIZE = 12;

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={16}
          className={cn(
            star <= rating ? 'fill-accent-400 text-accent-400' : 'fill-transparent text-cream-300',
          )}
        />
      ))}
    </div>
  );
}

export function ReviewsPage() {
  const [reviews, setReviews] = useState<BackendAdminReviewDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    api.reviews
      .listPaged(page, PAGE_SIZE)
      .then((res) => {
        setReviews(res.items);
        setTotalCount(res.totalCount);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [page]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const firstShown = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min(page * PAGE_SIZE, totalCount);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">შეფასებები</h1>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {['a', 'b', 'c', 'd', 'e', 'f'].map((k) => (
            <div key={`skeleton-${k}`} className="h-32 animate-pulse rounded-xl bg-cream-100" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-8 text-center text-gray-400">შეფასებები ჯერ არ არის</div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <div key={r.id} className="space-y-3 rounded-xl border border-cream-200 bg-white p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">{r.clientName}</h3>
                    <p className="text-xs text-gray-400">{r.serviceName}</p>
                  </div>
                  <Stars rating={r.rating} />
                </div>

                {r.comment && <p className="text-sm text-gray-600">{r.comment}</p>}

                <p className="text-xs text-gray-400">{formatDateGe(r.submittedAt)}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-xs text-gray-500">
            <span className="tabular-nums">
              {firstShown}–{lastShown} / {totalCount}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="rounded-md p-1.5 hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="წინა გვერდი"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="px-2 tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="rounded-md p-1.5 hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-30"
                aria-label="შემდეგი გვერდი"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
