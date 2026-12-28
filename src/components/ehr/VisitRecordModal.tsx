import { Copy, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { DeadlineBadge } from '~/components/ehr/DeadlineBadge';
import { PatientIdentityFields } from '~/components/ehr/PatientIdentityFields';
import { Button } from '~/components/ui/Button';
import { Input } from '~/components/ui/Input';
import { Modal } from '~/components/ui/Modal';
import { Textarea } from '~/components/ui/Textarea';
import { ka } from '~/i18n/ka';
import { api } from '~/lib/api';
import type { VisitRecordDetailDto } from '~/lib/api-client';
import { usePatientIdentity } from '~/lib/hooks/usePatientIdentity';
import { cn } from '~/lib/utils';
import { formatDateTimeGe } from '~/lib/utils/date';
import { EHR_PORTAL_URL, errorText, parsePrice, visitRecordToText } from '~/lib/utils/ehr';
import { DENTAL_ICD10 } from '~/lib/utils/icd10';

interface VisitRecordModalProps {
  appointmentId: number;
  onClose: () => void;
  onChanged: () => void;
}

interface ProcedureRow {
  key: number;
  name: string;
  ncspCode: string;
  price: string;
}

let nextRowKey = 0;

export function VisitRecordModal({ appointmentId, onClose, onChanged }: VisitRecordModalProps) {
  const [record, setRecord] = useState<VisitRecordDetailDto | null>(null);
  const identity = usePatientIdentity(record?.clientId ?? null);
  const [primary, setPrimary] = useState('');
  const [secondary, setSecondary] = useState('');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<ProcedureRow[]>([]);
  const [externalNumber, setExternalNumber] = useState('');
  const [exemptReason, setExemptReason] = useState<string | null>(null);
  // Toasts sit under the native dialog, so action errors are shown inside it.
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const fill = useCallback((data: VisitRecordDetailDto) => {
    setRecord(data);
    setPrimary(data.primaryDiagnosis ?? '');
    setSecondary(data.secondaryDiagnoses.join(', '));
    setNotes(data.notes ?? '');
    setRows(
      data.procedures.map((p) => ({
        key: nextRowKey++,
        name: p.name,
        ncspCode: p.ncspCode ?? '',
        price: p.price?.toString() ?? '',
      })),
    );
  }, []);

  useEffect(() => {
    api.visitRecords
      .get(appointmentId)
      .then((data) => {
        fill(data);
        setExternalNumber(data.externalNumber ?? '');
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : ka.common.error);
        onClose();
      });
  }, [appointmentId, fill, onClose]);

  const saveDraft = async () => {
    const procedures = rows
      .filter((r) => r.name.trim() || r.ncspCode.trim() || r.price.trim())
      .map((r) => ({
        name: r.name.trim(),
        ncspCode: r.ncspCode.trim() || null,
        price: parsePrice(r.price),
      }));
    await identity.save();
    return api.visitRecords.save(appointmentId, {
      primaryDiagnosis: primary.trim() || null,
      secondaryDiagnoses: secondary
        .split(/[,\s]+/)
        .map((c) => c.trim())
        .filter(Boolean),
      notes: notes.trim() || null,
      procedures,
    });
  };

  const run = async (action: () => Promise<VisitRecordDetailDto>, close: boolean) => {
    setBusy(true);
    setError(undefined);
    try {
      fill(await action());
      toast.success(ka.ehr.saved);
      onChanged();
      if (close) onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!record) return;
    setBusy(true);
    setError(undefined);
    const text = (async () => {
      const saved = record.state === 'Pending' ? await saveDraft() : record;
      fill(saved);
      return visitRecordToText(saved);
    })();
    try {
      // Safari allows a clipboard write only when it starts inside the click, so it gets a promise.
      const blob = text.then((t) => new Blob([t], { type: 'text/plain' }));
      await Promise.all([
        text,
        navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]),
      ]);
      toast.success(ka.ehr.copied);
    } catch (err) {
      const saveError = await text.then(
        () => null,
        (e: unknown) => e,
      );
      setError(saveError ? errorText(saveError) : ka.ehr.copyFailed);
      if (!saveError) console.error(err);
    } finally {
      onChanged();
      setBusy(false);
    }
  };

  const savePatientOnly = async () => {
    await identity.save();
    return api.visitRecords.get(appointmentId);
  };

  const updateRow = (key: number, patch: Partial<ProcedureRow>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const diagnosisLabel = DENTAL_ICD10.find((d) => d.code === primary.trim().toUpperCase())?.label;
  const editable = record?.state === 'Pending';
  // Patients without a Georgian personal number are not reported, so only step 1 is shown.
  const isForeign = identity.values.noNumber;

  return (
    <Modal isOpen onClose={onClose} title={record?.clientName ?? ka.common.loading}>
      {!record ? (
        <div className="h-64 rounded-lg bg-cream-100 animate-pulse" />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <span>{formatDateTimeGe(record.visitStart)}</span>
            {record.specialistName && <span>· {record.specialistName}</span>}
            {editable && <DeadlineBadge daysLeft={record.daysLeft} />}
          </div>

          {record.state === 'Submitted' && record.submittedAt && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
              {ka.ehr.submittedAt}: {formatDateTimeGe(record.submittedAt)}
              {record.updatedByName && ` · ${record.updatedByName}`}
              {record.externalNumber && ` · ${record.externalNumber}`}
            </p>
          )}
          {record.exemptReason && (
            <p className="rounded-lg bg-cream-100 p-3 text-sm text-gray-700">
              {record.exemptReason}
            </p>
          )}

          <section className="space-y-3">
            <StepTitle number={1} title={ka.ehr.stepPatient} />
            <PatientIdentityFields identity={identity} />
            {!editable && identity.loaded && (
              <Button
                variant="secondary"
                disabled={busy}
                onClick={() => run(savePatientOnly, false)}
              >
                {ka.ehr.savePatient}
              </Button>
            )}
          </section>

          {!isForeign && (
            <fieldset
              disabled={!editable || busy}
              className="space-y-6 border-t border-cream-200 pt-6"
            >
              <div className="space-y-3">
                <StepTitle number={2} title={ka.ehr.stepDiagnosis} />
                <div className="flex flex-wrap gap-2">
                  {DENTAL_ICD10.filter((d) => d.short).map((d) => {
                    const active = primary.trim().toUpperCase() === d.code;
                    return (
                      <button
                        key={d.code}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPrimary(d.code)}
                        className={cn(
                          'min-h-11 rounded-lg border px-3 text-sm transition-colors sm:min-h-9',
                          'focus:outline-none focus:ring-2 focus:ring-primary-500',
                          'disabled:cursor-not-allowed disabled:opacity-50',
                          active
                            ? 'border-primary-500 bg-primary-500 text-white'
                            : 'border-cream-300 bg-white text-gray-700 hover:bg-cream-100',
                        )}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
                <Input
                  id="ehr-primary"
                  label={ka.ehr.diagnosis}
                  list="ehr-icd10"
                  placeholder="K02.1"
                  value={primary}
                  onChange={(e) => setPrimary(e.target.value)}
                  autoComplete="off"
                />
                {diagnosisLabel && <p className="mt-1 text-xs text-gray-500">{diagnosisLabel}</p>}
                <datalist id="ehr-icd10">
                  {DENTAL_ICD10.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </datalist>
              </div>
              <div className="space-y-2">
                <StepTitle number={3} title={ka.ehr.stepProcedures} />
                {rows.map((row) => (
                  <div key={row.key} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <div className="w-full min-w-0 sm:w-auto sm:flex-1">
                      <Input
                        id={`ehr-proc-${row.key}`}
                        aria-label={ka.ehr.procedureName}
                        placeholder={ka.ehr.procedureName}
                        value={row.name}
                        maxLength={200}
                        onChange={(e) => updateRow(row.key, { name: e.target.value })}
                      />
                    </div>
                    <div className="min-w-0 flex-1 sm:w-28 sm:flex-none">
                      <Input
                        id={`ehr-code-${row.key}`}
                        aria-label={ka.ehr.ncspCode}
                        placeholder="NCSP"
                        value={row.ncspCode}
                        maxLength={20}
                        autoComplete="off"
                        className="uppercase"
                        onChange={(e) => updateRow(row.key, { ncspCode: e.target.value })}
                      />
                    </div>
                    <div className="w-24 shrink-0">
                      <Input
                        id={`ehr-price-${row.key}`}
                        aria-label={ka.ehr.price}
                        placeholder={ka.ehr.price}
                        value={row.price}
                        inputMode="decimal"
                        maxLength={10}
                        autoComplete="off"
                        onChange={(e) => updateRow(row.key, { price: e.target.value })}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
                      disabled={rows.length === 1}
                      aria-label={ka.ehr.removeProcedure}
                      className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {editable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setRows((prev) => [
                        ...prev,
                        { key: nextRowKey++, name: '', ncspCode: '', price: '' },
                      ])
                    }
                  >
                    <Plus size={16} />
                    {ka.ehr.addProcedure}
                  </Button>
                )}
              </div>

              <details className="rounded-lg border border-cream-200">
                <summary className="flex min-h-11 cursor-pointer items-center px-3 text-sm font-medium text-primary-700">
                  {ka.ehr.more}
                </summary>
                <div className="space-y-4 border-t border-cream-200 p-3">
                  <div>
                    <Input
                      id="ehr-secondary"
                      label={ka.ehr.secondary}
                      placeholder="K05.1, K03.6"
                      value={secondary}
                      onChange={(e) => setSecondary(e.target.value)}
                      autoComplete="off"
                    />
                    <p className="mt-1 text-xs text-gray-500">{ka.ehr.secondaryHint}</p>
                  </div>
                  <Textarea
                    id="ehr-notes"
                    label={ka.ehr.notes}
                    value={notes}
                    maxLength={2000}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                  <Input
                    id="ehr-external"
                    label={ka.ehr.externalNumber}
                    value={externalNumber}
                    maxLength={100}
                    onChange={(e) => setExternalNumber(e.target.value)}
                    autoComplete="off"
                  />
                  {editable && exemptReason === null && (
                    <Button variant="outline" onClick={() => setExemptReason('')}>
                      {ka.ehr.markExempt}
                    </Button>
                  )}
                </div>
              </details>
            </fieldset>
          )}

          <div className="space-y-3 border-t border-cream-200 pt-4 empty:hidden">
            {error && (
              <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            {editable && isForeign && (
              <Button
                className="w-full"
                isLoading={busy}
                onClick={() => run(savePatientOnly, true)}
              >
                {ka.common.save}
              </Button>
            )}
            {!isForeign && <StepTitle number={4} title={ka.ehr.stepPortal} />}
            {!isForeign && (
              <div className="flex flex-wrap gap-2">
                {record.state !== 'Exempt' && (
                  <Button variant="outline" onClick={copy} disabled={busy}>
                    <Copy size={16} />
                    {ka.ehr.copy}
                  </Button>
                )}
                <a
                  href={EHR_PORTAL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-primary-600 transition-colors hover:bg-cream-100"
                >
                  <ExternalLink size={16} />
                  {ka.ehr.openPortal}
                </a>
              </div>
            )}

            {editable && !isForeign && exemptReason === null && (
              <>
                <Button
                  className="w-full"
                  isLoading={busy}
                  onClick={() =>
                    run(async () => {
                      await saveDraft();
                      return api.visitRecords.markSubmitted(appointmentId, externalNumber.trim());
                    }, true)
                  }
                >
                  {ka.ehr.markSubmitted}
                </Button>
                <Button
                  variant="ghost"
                  className="w-full"
                  onClick={() => run(saveDraft, true)}
                  disabled={busy}
                >
                  {ka.ehr.saveForLater}
                </Button>
              </>
            )}

            {editable && !isForeign && exemptReason !== null && (
              <>
                <Input
                  id="ehr-exempt-reason"
                  label={ka.ehr.exemptReason}
                  value={exemptReason}
                  maxLength={300}
                  onChange={(e) => setExemptReason(e.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setExemptReason(null)}
                    disabled={busy}
                  >
                    {ka.common.cancel}
                  </Button>
                  <Button
                    className="flex-1"
                    isLoading={busy}
                    disabled={!exemptReason.trim()}
                    onClick={() =>
                      run(() => api.visitRecords.markExempt(appointmentId, exemptReason), true)
                    }
                  >
                    {ka.common.confirm}
                  </Button>
                </div>
              </>
            )}

            {(record.state === 'Submitted' || record.exemptReason) && (
              <Button
                variant="outline"
                className="w-full"
                isLoading={busy}
                onClick={() => run(() => api.visitRecords.reopen(appointmentId), false)}
              >
                {ka.ehr.reopen}
              </Button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

interface StepTitleProps {
  number: number;
  title: string;
}

function StepTitle({ number, title }: StepTitleProps) {
  return (
    <h3 className="flex items-center gap-2 text-base font-semibold text-gray-900">
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-100 text-xs text-primary-700">
        {number}
      </span>
      {title}
    </h3>
  );
}
