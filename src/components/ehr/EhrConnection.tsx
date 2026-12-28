import { type FormEvent, useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { EhrClassificationRow, EhrConnectionDto } from '~/lib/api-client';
import { formatDateTimeGe } from '~/lib/utils/date';

const message = (err: unknown) => (err instanceof Error ? err.message : ka.common.error);

/** The service does not document its field names, so the id is the first whole-number value. */
function findClassId(row: EhrClassificationRow): number | null {
  const id = Object.values(row).find((value) => /^\d+$/.test(value));
  return id === undefined ? null : Number(id);
}

function downloadJson(data: unknown, fileName: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function EhrConnection() {
  const [connection, setConnection] = useState<EhrConnectionDto | null>(null);
  const [failed, setFailed] = useState(false);
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState('');

  const load = useCallback(() => {
    setFailed(false);
    api.ehrConnection
      .get()
      .then((data) => {
        setConnection(data);
        setUserName(data.userName ?? '');
      })
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      setConnection(await api.ehrConnection.save(userName.trim(), password));
      setPassword('');
      setTestError('');
      toast.success(ka.ehr.saved);
    } catch (err) {
      toast.error(message(err));
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setTestError('');
    try {
      const list = await api.ehrConnection.classificationList();
      const values: Record<string, EhrClassificationRow[]> = {};
      const errors: Record<string, string> = {};
      for (const row of list) {
        const id = findClassId(row);
        if (id === null) continue;
        try {
          values[id] = await api.ehrConnection.classification(id);
        } catch (err) {
          errors[id] = message(err);
        }
      }
      if (Object.keys(values).length === 0) {
        const reply = Object.values(errors)[0] ?? list.flatMap(Object.values).join(' ');
        setTestError(`${ka.ehr.connectionNoLists}: ${reply}`);
        return;
      }
      downloadJson({ list, values, errors }, 'ehr-classifiers.json');

      const missing = Object.keys(errors).length;
      if (missing > 0) toast.error(ka.ehr.connectionPartial.replace('{count}', String(missing)));
      else
        toast.success(ka.ehr.connectionOk.replace('{count}', String(Object.keys(values).length)));
    } catch (err) {
      setTestError(message(err));
    } finally {
      setTesting(false);
    }
  };

  if (failed)
    return (
      <Button variant="outline" onClick={load}>
        {ka.ehr.retry}
      </Button>
    );
  if (!connection) return <div className="h-40 rounded-xl bg-cream-100 animate-pulse" />;

  return (
    <div className="max-w-xl space-y-4">
      <form
        onSubmit={save}
        className="space-y-4 rounded-xl border border-cream-200 bg-white p-4"
        autoComplete="off"
      >
        <p className="text-sm text-gray-500">{ka.ehr.connectionHint}</p>
        <Input
          id="ehr-user"
          label={ka.ehr.connectionUser}
          value={userName}
          maxLength={100}
          autoComplete="off"
          onChange={(e) => setUserName(e.target.value)}
        />
        <Input
          id="ehr-password"
          type="password"
          label={ka.ehr.connectionPassword}
          value={password}
          maxLength={200}
          autoComplete="new-password"
          placeholder={connection.hasPassword ? ka.ehr.connectionPasswordSaved : undefined}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="text-xs text-gray-500">{ka.ehr.connectionExpiry}</p>
        <Button type="submit" isLoading={saving}>
          {ka.common.save}
        </Button>
        {connection.updatedAt && (
          <p className="text-xs text-gray-500">
            {ka.ehr.connectionUpdated}: {connection.updatedByName} ·{' '}
            {formatDateTimeGe(connection.updatedAt)}
          </p>
        )}
      </form>

      {connection.hasPassword && (
        <div className="space-y-3 rounded-xl border border-cream-200 bg-white p-4">
          <p className="text-sm text-gray-500">{ka.ehr.connectionTestHint}</p>
          <Button variant="outline" onClick={test} isLoading={testing}>
            {ka.ehr.connectionTest}
          </Button>
          {testError && (
            <p role="alert" className="text-sm text-red-600">
              {testError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
