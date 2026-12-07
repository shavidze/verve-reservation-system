import { useEffect, useState } from 'react';
import { api } from '~/lib/api';

interface AppSettings {
  workStartHour: number;
  workEndHour: number;
  slotInterval: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  workStartHour: 10,
  workEndHour: 20,
  slotInterval: 30,
};

// Simple cache so we don't re-fetch on every mount
let cachedSettings: AppSettings | null = null;

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(cachedSettings || DEFAULT_SETTINGS);

  useEffect(() => {
    if (cachedSettings) return;
    api.settings
      .getAll()
      .then((data) => {
        const parsed: AppSettings = {
          workStartHour: Number(data.workStartHour) || DEFAULT_SETTINGS.workStartHour,
          workEndHour: Number(data.workEndHour) || DEFAULT_SETTINGS.workEndHour,
          slotInterval: Number(data.slotInterval) || DEFAULT_SETTINGS.slotInterval,
        };
        cachedSettings = parsed;
        setSettings(parsed);
      })
      .catch((err) => console.error(err));
  }, []);

  return settings;
}
