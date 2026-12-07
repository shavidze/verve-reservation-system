import { CheckCircle2, Star } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router-dom';
import { Button } from '~/components/ui/Button';
import { Textarea } from '~/components/ui/Textarea';
import { api } from '~/lib/api';
import type { BackendPublicReviewDto } from '~/lib/api-client';
import { cn } from '~/lib/utils';

const COMMENT_MAX = 1000;

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);

  return (
    <fieldset
      className="flex items-center justify-center gap-1.5 border-0 p-0 sm:gap-2"
      onMouseLeave={() => setHover(0)}
    >
      <legend className="sr-only">შეფასება</legend>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = (hover || value) >= star;
        return (
          <button
            key={star}
            type="button"
            aria-pressed={value === star}
            aria-label={`${star} ვარსკვლავი`}
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            className="rounded-full p-1.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            <Star
              className={cn(
                'h-9 w-9 transition-colors sm:h-10 sm:w-10',
                active ? 'fill-accent-400 text-accent-400' : 'fill-transparent text-cream-300',
              )}
            />
          </button>
        );
      })}
    </fieldset>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-cream-50 px-4 py-8 sm:py-10">
      <div className="w-full max-w-md rounded-2xl border border-cream-200 bg-white p-5 shadow-sm sm:p-8">
        {children}
      </div>
    </div>
  );
}

export function PublicReviewPage() {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [review, setReview] = useState<BackendPublicReviewDto | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const load = useCallback(() => {
    if (!token) {
      setError(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    api.reviews
      .getPublic(token)
      .then((data) => setReview(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!token || rating < 1) return;
    setSubmitting(true);
    try {
      await api.reviews.submitPublic(token, { rating, comment: comment.trim() || undefined });
      toast.success('გმადლობთ შეფასებისთვის!');
      setDone(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'შეცდომა მოხდა');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Shell>
        <div className="space-y-4">
          <div className="mx-auto h-6 w-40 animate-pulse rounded bg-cream-100" />
          <div className="mx-auto h-4 w-56 animate-pulse rounded bg-cream-100" />
          <div className="mx-auto mt-6 h-12 w-64 animate-pulse rounded bg-cream-100" />
        </div>
      </Shell>
    );
  }

  if (error || !review) {
    return (
      <Shell>
        <div className="text-center">
          <h1 className="text-lg font-semibold text-gray-900">ბმული არასწორია ან ვადაგასულია</h1>
          <p className="mt-2 text-sm text-gray-500">
            გთხოვთ დაუკავშირდეთ ცენტრს ახალი ბმულის მისაღებად.
          </p>
        </div>
      </Shell>
    );
  }

  if (done || review.alreadySubmitted) {
    const shownRating = done ? rating : review.rating;
    return (
      <Shell>
        <div className="text-center">
          <CheckCircle2 size={48} className="mx-auto text-primary-500" />
          <h1 className="mt-4 text-lg font-semibold text-gray-900">თქვენ უკვე შეაფასეთ</h1>
          <p className="mt-2 text-sm text-gray-500">გმადლობთ, რომ დაგვეხმარეთ გაუმჯობესებაში.</p>
          {shownRating ? (
            <div className="mt-5 flex items-center justify-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  size={24}
                  className={cn(
                    star <= shownRating
                      ? 'fill-accent-400 text-accent-400'
                      : 'fill-transparent text-cream-300',
                  )}
                />
              ))}
            </div>
          ) : null}
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="text-center">
        <h1 className="text-lg font-bold leading-snug text-primary-700 sm:text-xl">
          {review.clientFirstName} გთხოვთ შეაფასოთ თქვენი ვიზიტი ვერვეში
        </h1>
      </div>

      <div className="mt-6">
        <StarRating value={rating} onChange={setRating} />
      </div>

      <div className="mt-6">
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
          placeholder="კომენტარი (არასავალდებულო)"
          maxLength={COMMENT_MAX}
          rows={4}
        />
        <p className="mt-1 text-right text-xs text-gray-400">
          {comment.length}/{COMMENT_MAX}
        </p>
      </div>

      <Button
        onClick={handleSubmit}
        isLoading={submitting}
        disabled={rating < 1}
        size="lg"
        className="mt-4 w-full"
      >
        გაგზავნა
      </Button>
    </Shell>
  );
}
