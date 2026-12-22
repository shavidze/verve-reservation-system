import { useState } from 'react';
import toast from 'react-hot-toast';
import { PatientIdentityFields } from '~/components/ehr/PatientIdentityFields';
import { Button } from '~/components/ui/Button';
import { ka } from '~/i18n/ka';
import { usePatientIdentity } from '~/lib/hooks/usePatientIdentity';
import { errorText } from '~/lib/utils/ehr';

interface PatientIdentityFormProps {
  clientId: number;
}

export function PatientIdentityForm({ clientId }: PatientIdentityFormProps) {
  const identity = usePatientIdentity(clientId);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setError(undefined);
    setSaving(true);
    try {
      await identity.save();
      toast.success(ka.ehr.saved);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-3">
      <PatientIdentityFields identity={identity} />
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      {identity.loaded && (
        <Button variant="secondary" onClick={save} isLoading={saving}>
          {ka.ehr.savePatient}
        </Button>
      )}
    </div>
  );
}
