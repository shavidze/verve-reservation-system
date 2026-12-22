export interface Icd10Suggestion {
  code: string;
  label: string;
  /** Short name for the one-tap button in the visit record form; without it there is no button. */
  short?: string;
}

/** Common dental ICD-10 codes offered as suggestions. Any valid code can still be typed. */
export const DENTAL_ICD10: Icd10Suggestion[] = [
  { code: 'K01.1', label: 'იმპაქტური კბილი', short: 'იმპაქტური კბილი' },
  { code: 'K02.0', label: 'მინანქრის კარიესი' },
  { code: 'K02.1', label: 'დენტინის კარიესი', short: 'კარიესი' },
  { code: 'K02.2', label: 'ცემენტის კარიესი' },
  { code: 'K03.1', label: 'კბილების აბრაზია' },
  { code: 'K03.6', label: 'ნადები კბილებზე', short: 'ნადები' },
  { code: 'K04.0', label: 'პულპიტი', short: 'პულპიტი' },
  { code: 'K04.1', label: 'პულპის ნეკროზი' },
  { code: 'K04.4', label: 'მწვავე აპიკალური პერიოდონტიტი' },
  { code: 'K04.5', label: 'ქრონიკული აპიკალური პერიოდონტიტი', short: 'პერიოდონტიტი' },
  { code: 'K05.0', label: 'მწვავე გინგივიტი' },
  { code: 'K05.1', label: 'ქრონიკული გინგივიტი', short: 'გინგივიტი' },
  { code: 'K05.2', label: 'მწვავე პაროდონტიტი' },
  { code: 'K05.3', label: 'ქრონიკული პაროდონტიტი', short: 'პაროდონტიტი' },
  { code: 'K07.3', label: 'კბილების პოზიციის ანომალიები' },
  { code: 'K08.1', label: 'კბილების დაკარგვა', short: 'კბილის დაკარგვა' },
  { code: 'K08.3', label: 'დარჩენილი ფესვი' },
  { code: 'S02.5', label: 'კბილის მოტეხილობა' },
  { code: 'Z01.2', label: 'სტომატოლოგიური გასინჯვა' },
];
