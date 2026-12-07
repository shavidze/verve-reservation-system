import 'react-day-picker/style.css';

import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, type DayPickerProps } from 'react-day-picker';

const GE_MONTHS = [
  'იანვარი',
  'თებერვალი',
  'მარტი',
  'აპრილი',
  'მაისი',
  'ივნისი',
  'ივლისი',
  'აგვისტო',
  'სექტემბერი',
  'ოქტომბერი',
  'ნოემბერი',
  'დეკემბერი',
];

const GE_WEEKDAYS_SHORT = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვი'];

const geFormatters: DayPickerProps['formatters'] = {
  formatMonthDropdown: (date) => GE_MONTHS[date.getMonth()],
  formatYearDropdown: (date) => String(date.getFullYear()),
  formatMonthCaption: (date) => GE_MONTHS[date.getMonth()],
  formatWeekdayName: (date) => {
    const d = date.getDay();
    return GE_WEEKDAYS_SHORT[d === 0 ? 6 : d - 1];
  },
};

function CalendarChevron({ orientation }: { orientation?: string }) {
  if (orientation === 'left') return <ChevronLeft className="h-4 w-4 text-primary-600" />;
  if (orientation === 'right') return <ChevronRight className="h-4 w-4 text-primary-600" />;
  return <ChevronDown className="h-3 w-3 text-primary-500" />;
}

/**
 * Verve Calendar — react-day-picker wrapper with Georgian locale and project theme.
 *
 * Uses the `.rdp-verve` CSS class defined in globals.css for styling.
 * Supports all DayPicker props — pass `mode`, `selected`, `onSelect`, etc.
 *
 * @example
 * // Single date selection
 * <Calendar mode="single" selected={date} onSelect={setDate} />
 *
 * // With booked-day dot indicators
 * <Calendar
 *   mode="single"
 *   selected={date}
 *   onSelect={setDate}
 *   modifiers={{ booked: bookedDates }}
 *   modifiersClassNames={{ booked: 'rdp-day--booked' }}
 * />
 */
export function Calendar(props: DayPickerProps) {
  const {
    className,
    weekStartsOn = 1,
    captionLayout = 'dropdown',
    startMonth = new Date(2024, 0),
    endMonth = new Date(2030, 11),
    fixedWeeks = true,
    showOutsideDays = true,
    formatters,
    components,
    ...rest
  } = props;

  return (
    <DayPicker
      weekStartsOn={weekStartsOn}
      captionLayout={captionLayout}
      startMonth={startMonth}
      endMonth={endMonth}
      fixedWeeks={fixedWeeks}
      showOutsideDays={showOutsideDays}
      className={className ?? 'rdp-verve'}
      formatters={{ ...geFormatters, ...formatters }}
      components={{ Chevron: CalendarChevron, ...components }}
      {...rest}
    />
  );
}
