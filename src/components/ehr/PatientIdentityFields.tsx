import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import type { PatientIdentityState } from '~/lib/hooks/usePatientIdentity';

interface PatientIdentityFieldsProps {
  identity: PatientIdentityState;
}

export function PatientIdentityFields({ identity }: PatientIdentityFieldsProps) {
  const { values, update, loaded, loadFailed, reload } = identity;

  if (loadFailed) {
    return (
      <Button variant="outline" onClick={reload}>
        {ka.ehr.retry}
      </Button>
    );
  }
  if (!loaded) return <div className="h-24 rounded-lg bg-cream-100 animate-pulse" />;

  return (
    <div className="space-y-3">
      {!values.noNumber && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            id="patient-personal-number"
            label={ka.ehr.personalNumber}
            value={values.personalNumber}
            onChange={(e) =>
              update({ personalNumber: e.target.value.replace(/\D/g, '').slice(0, 11) })
            }
            inputMode="numeric"
            autoComplete="off"
          />
          <Input
            id="patient-birth-date"
            label={ka.ehr.birthDate}
            placeholder={ka.ehr.birthDatePlaceholder}
            value={values.birthDate}
            onChange={(e) => update({ birthDate: e.target.value })}
            autoComplete="off"
          />
        </div>
      )}
      <label className="flex min-h-11 items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={values.noNumber}
          onChange={(e) => update({ noNumber: e.target.checked })}
          className="h-4 w-4 accent-primary-500"
        />
        {ka.ehr.noPersonalNumber}
      </label>
      {values.noNumber && <p className="text-xs text-gray-500">{ka.ehr.noPersonalNumberHint}</p>}
    </div>
  );
}
