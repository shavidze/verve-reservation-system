import { useEffect, useMemo, useRef, useState } from 'react';
import type { BusySlot } from '~/components/ui/TimePicker';
import { formatTimeGe, toInputDateValue } from '~/lib/utils/date';

const HOUR_HEIGHT = 80;
const PX_PER_MIN = HOUR_HEIGHT / 60;
const MIN_DURATION = 5;

interface BookingTimelineProps {
  date: string;
  workStartHour: number;
  workEndHour: number;
  busy: BusySlot[];
  draftStart: string | null;
  draftEnd: string | null;
  totalDuration: number;
  specialistColor?: string;
  onDraftChange: (start: string, end: string) => void;
}

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function fromMinutes(min: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, min));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

type DragMode = 'top' | 'bottom' | 'move' | 'create-pending' | 'create' | null;

const SNAP_THRESHOLD = 3;
const CREATE_DRAG_THRESHOLD = 4;

export function BookingTimeline({
  date,
  workStartHour,
  workEndHour,
  busy,
  draftStart,
  draftEnd,
  totalDuration,
  specialistColor,
  onDraftChange,
}: BookingTimelineProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const dragModeRef = useRef<DragMode>(null);
  const dragOffsetMinRef = useRef<number>(0);
  const createAnchorRef = useRef<number>(0);
  const justDraggedRef = useRef<boolean>(false);

  const [hoverMin, setHoverMin] = useState<number | null>(null);

  const workStartMin = workStartHour * 60;
  const workEndMin = workEndHour * 60;
  const totalMinutes = workEndMin - workStartMin;
  const containerHeight = totalMinutes * PX_PER_MIN;

  const hours = useMemo(
    () => Array.from({ length: workEndHour - workStartHour + 1 }, (_, i) => workStartHour + i),
    [workStartHour, workEndHour],
  );

  const isToday = useMemo(() => date === toInputDateValue(new Date()), [date]);

  const nowMinutes = useMemo(() => {
    if (!isToday) return null;
    return toMinutes(formatTimeGe(new Date()));
  }, [isToday]);

  const pastTopPx = useMemo(() => {
    if (nowMinutes === null) return 0;
    if (nowMinutes <= workStartMin) return 0;
    if (nowMinutes >= workEndMin) return containerHeight;
    return (nowMinutes - workStartMin) * PX_PER_MIN;
  }, [nowMinutes, workStartMin, workEndMin, containerHeight]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only react to date change
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (isToday && nowMinutes !== null) {
      const center = (nowMinutes - workStartMin) * PX_PER_MIN;
      el.scrollTop = Math.max(0, center - el.clientHeight / 3);
    } else {
      el.scrollTop = 0;
    }
  }, [date]);

  const sortedBusy = useMemo(
    () => [...busy].sort((a, b) => toMinutes(a.start) - toMinutes(b.start)),
    [busy],
  );

  const yToMinute = (clientY: number): number | null => {
    const body = bodyRef.current;
    if (!body) return null;
    const rect = body.getBoundingClientRect();
    const y = clientY - rect.top;
    if (y < 0 || y > rect.height) return null;
    const minuteFromStart = Math.max(0, Math.round(y / PX_PER_MIN));
    return workStartMin + minuteFromStart;
  };

  const inAnyBusy = (min: number): boolean => {
    for (const b of busy) {
      const bs = toMinutes(b.start);
      const be = toMinutes(b.end);
      if (min >= bs && min < be) return true;
    }
    return false;
  };

  const snapToEdges = (min: number): number => {
    const candidates: number[] = [workStartMin, workEndMin];
    if (nowMinutes !== null) candidates.push(nowMinutes);
    for (const b of busy) {
      candidates.push(toMinutes(b.start));
      candidates.push(toMinutes(b.end));
    }
    for (const c of candidates) {
      if (Math.abs(min - c) <= SNAP_THRESHOLD) return c;
    }
    return min;
  };

  const handleBodyMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if (dragModeRef.current) return;
    const totalMin = yToMinute(e.clientY);
    if (totalMin === null) return;
    if (nowMinutes !== null && totalMin < nowMinutes) return;
    if (totalMin >= workEndMin) return;
    if (inAnyBusy(totalMin)) return;
    const snapped = snapToEdges(totalMin);
    createAnchorRef.current = snapped;
    dragModeRef.current = 'create-pending';
    document.body.style.userSelect = 'none';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const m = yToMinute(e.clientY);
    if (m === null) {
      setHoverMin(null);
      return;
    }
    if (m >= workEndMin) {
      setHoverMin(null);
      return;
    }
    setHoverMin(m);
  };

  const handleMouseLeave = () => setHoverMin(null);

  // Drag handlers: create, resize (top/bottom), move
  // biome-ignore lint/correctness/useExhaustiveDependencies: yToMinute uses stable refs
  useEffect(() => {
    const onMove = (e: MouseEvent | TouchEvent) => {
      const mode = dragModeRef.current;
      if (!mode) return;
      const clientY = 'touches' in e ? e.touches[0]?.clientY : e.clientY;
      if (clientY == null) return;
      const m = yToMinute(clientY);
      if (m === null) return;

      // Create: drag from empty space — anchor = mousedown, end = cursor
      if (mode === 'create-pending' || mode === 'create') {
        const anchor = createAnchorRef.current;
        const diff = Math.abs(m - anchor);
        if (mode === 'create-pending') {
          if (diff < CREATE_DRAG_THRESHOLD) return;
          dragModeRef.current = 'create';
        }
        let newEnd = m > anchor ? Math.max(anchor + MIN_DURATION, m) : anchor + MIN_DURATION;
        newEnd = Math.min(workEndMin, newEnd);
        newEnd = snapToEdges(newEnd);
        for (const b of busy) {
          const bs = toMinutes(b.start);
          if (bs >= anchor && newEnd > bs) newEnd = bs;
        }
        onDraftChange(fromMinutes(anchor), fromMinutes(newEnd));
        return;
      }

      if (!draftStart || !draftEnd) return;
      const startM = toMinutes(draftStart);
      const endM = toMinutes(draftEnd);

      if (mode === 'top') {
        let newStart = Math.max(workStartMin, m);
        if (nowMinutes !== null) newStart = Math.max(newStart, nowMinutes);
        if (newStart > endM - MIN_DURATION) newStart = endM - MIN_DURATION;
        for (const b of busy) {
          const be = toMinutes(b.end);
          if (be <= startM && newStart < be) newStart = be;
        }
        newStart = snapToEdges(newStart);
        onDraftChange(fromMinutes(newStart), draftEnd);
      } else if (mode === 'bottom') {
        let newEnd = Math.min(workEndMin, m);
        if (newEnd < startM + MIN_DURATION) newEnd = startM + MIN_DURATION;
        for (const b of busy) {
          const bs = toMinutes(b.start);
          if (bs >= endM && newEnd > bs) newEnd = bs;
        }
        newEnd = snapToEdges(newEnd);
        onDraftChange(draftStart, fromMinutes(newEnd));
      } else if (mode === 'move') {
        const duration = endM - startM;
        let newStart = m - dragOffsetMinRef.current;
        newStart = Math.max(workStartMin, newStart);
        if (nowMinutes !== null) newStart = Math.max(newStart, nowMinutes);
        newStart = snapToEdges(newStart);
        let newEnd = newStart + duration;
        if (newEnd > workEndMin) {
          newEnd = workEndMin;
          newStart = newEnd - duration;
        }
        let overlap = false;
        for (const b of busy) {
          const bs = toMinutes(b.start);
          const be = toMinutes(b.end);
          if (newStart < be && newEnd > bs) {
            overlap = true;
            break;
          }
        }
        if (!overlap) {
          onDraftChange(fromMinutes(newStart), fromMinutes(newEnd));
        }
      }
    };

    const onUp = () => {
      if (dragModeRef.current === 'create-pending') {
        // No drag — treat as click: set draft from anchor + totalDuration
        const anchor = createAnchorRef.current;
        const defaultEnd = anchor + (totalDuration > 0 ? totalDuration : 30);
        let endMin = Math.min(workEndMin, defaultEnd);
        for (const b of busy) {
          const bs = toMinutes(b.start);
          if (bs >= anchor && endMin > bs) endMin = bs;
        }
        endMin = snapToEdges(endMin);
        if (endMin > anchor) {
          onDraftChange(fromMinutes(anchor), fromMinutes(endMin));
        }
      }
      if (dragModeRef.current) {
        justDraggedRef.current = true;
        setTimeout(() => {
          justDraggedRef.current = false;
        }, 50);
      }
      dragModeRef.current = null;
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [
    draftStart,
    draftEnd,
    busy,
    workStartMin,
    workEndMin,
    nowMinutes,
    onDraftChange,
    totalDuration,
  ]);

  const startHandleDrag = (mode: DragMode) => (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    e.preventDefault();
    dragModeRef.current = mode;
    document.body.style.userSelect = 'none';
  };

  const startMoveDrag = (e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation();
    if (!draftStart || !draftEnd) return;
    const clientY = 'touches' in e ? e.touches[0]?.clientY : (e as React.MouseEvent).clientY;
    if (clientY == null) return;
    const m = yToMinute(clientY);
    if (m === null) return;
    dragOffsetMinRef.current = m - toMinutes(draftStart);
    dragModeRef.current = 'move';
    document.body.style.userSelect = 'none';
  };

  const draftStartMin = draftStart ? toMinutes(draftStart) : null;
  const draftEndMin = draftEnd ? toMinutes(draftEnd) : null;

  return (
    <div
      ref={scrollRef}
      className="relative overflow-y-auto bg-white rounded-xl border border-cream-200 max-h-[60vh]"
    >
      <div
        className="relative grid"
        style={{
          gridTemplateColumns: '56px 1fr',
          height: containerHeight,
        }}
      >
        {/* Time axis */}
        <div className="relative border-r border-cream-100">
          {hours.slice(0, -1).map((hour) => (
            <div
              key={hour}
              className="absolute right-2 text-[11px] text-gray-400 tabular-nums"
              style={{ top: (hour - workStartHour) * 60 * PX_PER_MIN + 3 }}
            >
              {String(hour).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Body */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: timeline canvas-like surface */}
        <div
          ref={bodyRef}
          onMouseDown={handleBodyMouseDown}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative cursor-crosshair"
          style={{ height: containerHeight }}
        >
          {hours.map((hour) => (
            <div
              key={hour}
              className="absolute left-0 right-0 border-t border-cream-100/60 pointer-events-none"
              style={{ top: (hour - workStartHour) * 60 * PX_PER_MIN }}
            />
          ))}

          {/* Past overlay */}
          {pastTopPx > 0 && (
            <div
              className="absolute left-0 right-0 top-0 bg-cream-100/70 pointer-events-none"
              style={{ height: pastTopPx }}
            />
          )}

          {/* "Now" line */}
          {nowMinutes !== null && pastTopPx > 0 && pastTopPx < containerHeight && (
            <div
              className="absolute left-0 right-0 pointer-events-none z-10"
              style={{ top: pastTopPx }}
            >
              <div className="relative h-px bg-red-500">
                <div className="absolute left-0 top-1/2 w-2 h-2 -translate-x-1 -translate-y-1/2 rounded-full bg-red-500" />
              </div>
            </div>
          )}

          {/* Busy blocks */}
          {sortedBusy.map((b, i) => {
            const start = toMinutes(b.start);
            const end = toMinutes(b.end);
            const top = (start - workStartMin) * PX_PER_MIN;
            const height = Math.max(20, (end - start) * PX_PER_MIN);
            const text = b.clientName ? `${b.clientName} · ${b.label}` : b.label;
            return (
              <div
                key={`${b.start}-${i}`}
                className="absolute left-1 right-1 rounded-md border border-cream-200 overflow-hidden bg-white pointer-events-none"
                style={{
                  top,
                  height,
                  borderLeftColor: b.color || '#8b6f5c',
                  borderLeftWidth: 4,
                }}
              >
                <div className="px-2 py-1 text-xs">
                  <p className="font-medium text-gray-900 truncate">{text}</p>
                  {height >= 36 && (
                    <p className="text-[10px] text-gray-400 tabular-nums">
                      {b.start} — {b.end}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* Hover indicator */}
          {hoverMin !== null && draftStartMin === null && (
            <div
              className="absolute left-0 right-0 pointer-events-none z-5"
              style={{ top: (hoverMin - workStartMin) * PX_PER_MIN }}
            >
              <div className="relative h-px bg-primary-400">
                <div className="absolute -right-1 -top-2.5 text-[10px] bg-primary-500 text-white rounded px-1.5 py-0.5 tabular-nums">
                  {fromMinutes(hoverMin)}
                </div>
              </div>
            </div>
          )}

          {/* Draft block */}
          {draftStartMin !== null && draftEndMin !== null && (
            // biome-ignore lint/a11y/noStaticElementInteractions: drag-move handle
            <div
              onMouseDown={startMoveDrag}
              onTouchStart={startMoveDrag}
              className="absolute left-1 right-1 rounded-md bg-primary-50 border-2 border-primary-500 z-20 cursor-move"
              style={{
                top: (draftStartMin - workStartMin) * PX_PER_MIN,
                height: Math.max(24, (draftEndMin - draftStartMin) * PX_PER_MIN),
                borderLeftColor: specialistColor || '#8b6f5c',
                borderLeftWidth: 4,
              }}
            >
              <div className="px-2 py-1 text-xs pointer-events-none">
                <p className="font-medium text-primary-800">ახალი ჯავშანი</p>
                <p className="text-[10px] text-primary-700 tabular-nums">
                  {draftStart} — {draftEnd} · {draftEndMin - draftStartMin} წთ
                </p>
              </div>
              {/* Top resize handle */}
              {/* biome-ignore lint/a11y/noStaticElementInteractions: drag-resize handle */}
              <div
                onMouseDown={startHandleDrag('top')}
                onTouchStart={startHandleDrag('top')}
                className="absolute -top-2 left-0 right-0 h-4 cursor-ns-resize flex items-center justify-center"
              >
                <div className="h-1 w-8 rounded-full bg-primary-500" />
              </div>
              {/* Bottom resize handle */}
              {/* biome-ignore lint/a11y/noStaticElementInteractions: drag-resize handle */}
              <div
                onMouseDown={startHandleDrag('bottom')}
                onTouchStart={startHandleDrag('bottom')}
                className="absolute -bottom-2 left-0 right-0 h-4 cursor-ns-resize flex items-center justify-center"
              >
                <div className="h-1 w-8 rounded-full bg-primary-500" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
