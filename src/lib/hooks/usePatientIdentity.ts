import { useCallback, useEffect, useState } from 'react';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { PatientIdentityDto } from '~/lib/api-client';
import { fromBirthDateInput, toBirthDateInput } from '~/lib/utils/ehr';

export interface PatientIdentityValues {
  personalNumber: string;
  birthDate: string;
  noNumber: boolean;
}

const EMPTY: PatientIdentityValues = { personalNumber: '', birthDate: '', noNumber: false };

function fromDto(data: PatientIdentityDto): PatientIdentityValues {
  return {
    personalNumber: data.personalNumber ?? '',
    birthDate: toBirthDateInput(data.birthDate),
    noNumber: data.hasNoPersonalNumber,
  };
}

/** Form state for a patient's identity. Pass `null` as clientId until the patient is known. */
export function usePatientIdentity(clientId: number | null) {
  const [values, setValues] = useState<PatientIdentityValues>(EMPTY);
  const [saved, setSaved] = useState<PatientIdentityValues>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(() => {
    if (clientId === null) return;
    setLoadFailed(false);
    api.visitRecords
      .getPatient(clientId)
      .then((data) => {
        setValues(fromDto(data));
        setSaved(fromDto(data));
        setLoaded(true);
      })
      .catch(() => setLoadFailed(true));
  }, [clientId]);

  useEffect(load, [load]);

  /** Saves only when something changed. Throws with a Georgian message on invalid input. */
  const save = async () => {
    const dirty =
      values.personalNumber !== saved.personalNumber ||
      values.birthDate !== saved.birthDate ||
      values.noNumber !== saved.noNumber;
    if (clientId === null || !loaded || !dirty) return;

    const birthDate = values.birthDate.trim() ? fromBirthDateInput(values.birthDate) : null;
    if (values.birthDate.trim() && !birthDate) throw new Error(ka.ehr.birthDateInvalid);

    const result = await api.visitRecords.savePatient(clientId, {
      personalNumber: values.noNumber ? null : values.personalNumber.trim() || null,
      birthDate,
      hasNoPersonalNumber: values.noNumber,
    });
    setValues(fromDto(result));
    setSaved(fromDto(result));
  };

  const update = (patch: Partial<PatientIdentityValues>) =>
    setValues((prev) => ({ ...prev, ...patch }));

  return { values, update, save, loaded, loadFailed, reload: load };
}

export type PatientIdentityState = ReturnType<typeof usePatientIdentity>;
