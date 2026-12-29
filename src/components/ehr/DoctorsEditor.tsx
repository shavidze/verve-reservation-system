import { type FormEvent, useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { DoctorIdentityDto } from '~/lib/api-client';
import { errorText, fromBirthDateInput, toBirthDateInput } from '~/lib/utils/ehr';

export function DoctorsEditor() {
  const [doctors, setDoctors] = useState<DoctorIdentityDto[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    api.visitRecords
      .doctors()
      .then(setDoctors)
      .catch((err) => {
        setFailed(true);
        toast.error(errorText(err));
      });
  }, []);

  useEffect(load, [load]);

  if (failed) {
    return (
      <Button variant="outline" onClick={load}>
        {ka.ehr.retry}
      </Button>
    );
  }
  if (!doctors) return <div className="h-40 rounded-xl bg-cream-100 animate-pulse" />;

  return (
    <div className="space-y-3">
      <p className="text-sm text-gray-500">{ka.ehr.doctorsHint}</p>
      {doctors.length === 0 ? (
        <div className="bg-white rounded-xl border border-cream-200 p-8 text-center text-gray-400">
          {ka.ehr.doctorsEmpty}
        </div>
      ) : (
        <ul className="bg-white rounded-xl border border-cream-200 divide-y divide-cream-100">
          {doctors.map((doctor) => (
            <DoctorRow key={doctor.specialistId} doctor={doctor} />
          ))}
        </ul>
      )}
    </div>
  );
}

interface DoctorRowProps {
  doctor: DoctorIdentityDto;
}

function DoctorRow({ doctor }: DoctorRowProps) {
  const [saved, setSaved] = useState(doctor);
  const [personalNumber, setPersonalNumber] = useState(doctor.personalNumber ?? '');
  const [birthDate, setBirthDate] = useState(toBirthDateInput(doctor.birthDate));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const dirty =
    personalNumber !== (saved.personalNumber ?? '') ||
    birthDate !== toBirthDateInput(saved.birthDate);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const date = birthDate.trim() ? fromBirthDateInput(birthDate) : null;
    if (birthDate.trim() && !date) {
      setError(ka.ehr.birthDateInvalid);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const result = await api.visitRecords.saveDoctor(doctor.specialistId, {
        personalNumber: personalNumber || null,
        birthDate: date,
      });
      setSaved(result);
      setPersonalNumber(result.personalNumber ?? '');
      setBirthDate(toBirthDateInput(result.birthDate));
      toast.success(ka.ehr.saved);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="p-4">
      <form onSubmit={save} className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <p className="min-w-0 flex-1 text-sm font-medium text-gray-900 lg:pb-2">
          {doctor.name}
          {!doctor.isActive && (
            <span className="ml-2 font-normal text-gray-500">({ka.ehr.doctorInactive})</span>
          )}
        </p>
        <div className="grid grid-cols-2 gap-3 lg:w-96">
          <Input
            id={`doctor-number-${doctor.specialistId}`}
            label={ka.ehr.personalNumber}
            value={personalNumber}
            onChange={(e) => {
              setPersonalNumber(e.target.value.replace(/\D/g, '').slice(0, 11));
              setError(undefined);
            }}
            inputMode="numeric"
            autoComplete="off"
          />
          <Input
            id={`doctor-birth-${doctor.specialistId}`}
            label={ka.ehr.birthDate}
            placeholder={ka.ehr.birthDatePlaceholder}
            value={birthDate}
            onChange={(e) => {
              setBirthDate(e.target.value);
              setError(undefined);
            }}
            autoComplete="off"
          />
        </div>
        <Button type="submit" variant="outline" isLoading={busy} disabled={!dirty}>
          {ka.common.save}
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}
