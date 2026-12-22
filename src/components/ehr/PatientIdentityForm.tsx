import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { PatientIdentityDto } from '~/lib/api-client';
import { fromBirthDateInput, toBirthDateInput } from '~/lib/utils/ehr';

interface PatientIdentityFormProps {
  clientId: number;
  /** Already loaded values; when omitted the form loads them itself. */
  initial?: PatientIdentityDto;
  onSaved?: () => void;
}

export function PatientIdentityForm({ clientId, initial, onSaved }: PatientIdentityFormProps) {
  const [loaded, setLoaded] = useState(Boolean(initial));
  const [personalNumber, setPersonalNumber] = useState(initial?.personalNumber ?? '');
  const [birthDate, setBirthDate] = useState(toBirthDateInput(initial?.birthDate ?? null));
  const [noNumber, setNoNumber] = useState(initial?.hasNoPersonalNumber ?? false);
  const [birthDateError, setBirthDateError] = useState<string>();
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) return;
    let active = true;
    api.visitRecords
      .getPatient(clientId)
      .then((data) => {
        if (!active) return;
        setPersonalNumber(data.personalNumber ?? '');
        setBirthDate(toBirthDateInput(data.birthDate));
        setNoNumber(data.hasNoPersonalNumber);
        setLoaded(true);
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : ka.common.error));
    return () => {
      active = false;
    };
  }, [clientId, initial]);

  const save = async () => {
    const isoDate = birthDate.trim() ? fromBirthDateInput(birthDate) : null;
    if (birthDate.trim() && !isoDate) {
      setBirthDateError(ka.ehr.birthDateInvalid);
      return;
    }
    setBirthDateError(undefined);
    setError(undefined);
    setSaving(true);
    try {
      await api.visitRecords.savePatient(clientId, {
        personalNumber: noNumber ? null : personalNumber.trim() || null,
        birthDate: isoDate,
        hasNoPersonalNumber: noNumber,
      });
      toast.success(ka.ehr.saved);
      onSaved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : ka.common.error);
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <div className="h-24 rounded-lg bg-cream-100 animate-pulse" />;

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          id={`personal-number-${clientId}`}
          label={ka.ehr.personalNumber}
          value={noNumber ? '' : personalNumber}
          onChange={(e) => setPersonalNumber(e.target.value.replace(/\D/g, '').slice(0, 11))}
          inputMode="numeric"
          autoComplete="off"
          disabled={noNumber}
        />
        <Input
          id={`birth-date-${clientId}`}
          label={ka.ehr.birthDate}
          placeholder={ka.ehr.birthDatePlaceholder}
          value={birthDate}
          onChange={(e) => setBirthDate(e.target.value)}
          error={birthDateError}
          autoComplete="off"
        />
      </div>
      <label className="flex min-h-11 items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={noNumber}
          onChange={(e) => setNoNumber(e.target.checked)}
          className="h-4 w-4 accent-primary-500"
        />
        {ka.ehr.noPersonalNumber}
      </label>
      {noNumber && <p className="text-xs text-gray-500">{ka.ehr.noPersonalNumberHint}</p>}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <Button variant="secondary" onClick={save} isLoading={saving}>
        {ka.ehr.savePatient}
      </Button>
    </div>
  );
}
