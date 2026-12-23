import { formatDate, sentence } from './format';
import { isBusinessDate } from './shared';

const STATUS_LABELS: Record<string, string> = { DONE: 'Done', PENDING: 'Pending', NA: 'Not applicable' };

const show = (value: unknown): string => {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) return '(empty)';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(show).join(', ');
  if (typeof value === 'object') return JSON.stringify(value);
  const text = String(value);
  return isBusinessDate(text) ? formatDate(text) : (STATUS_LABELS[text] ?? text);
};
const record = (value: unknown) => (value && typeof value === 'object' ? (value as Record<string, unknown>) : {});

/** "goLiveDate" -> "Go live date", "isPrimary" -> "Primary" */
function label(key: string) {
  if (/^[A-Z_]+$/.test(key)) return sentence(key);
  const words = key.replace(/^is(?=[A-Z])/, '').replace(/([A-Z])/g, ' $1').trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Ids are left out where the record also carries the name or code: regionId next to regionName. */
function isRepeated(key: string, data: Record<string, unknown>) {
  const stem = /^(.+)Ids?$/.exec(key)?.[1];
  return key === 'id' || (!!stem && (`${stem}Name` in data || `${stem}Names` in data));
}

/** What an audit row changed. For a new record: its filled-in fields. */
export function changedFields(oldData: unknown, newData: unknown): { field: string; before?: string; after: string }[] {
  const before = record(oldData);
  const after = record(newData);
  const isNew = !oldData;
  return Object.keys(after)
    .filter((key) => !isRepeated(key, after))
    .filter((key) => (isNew ? show(after[key]) !== '(empty)' : show(before[key]) !== show(after[key])))
    .map((key) => ({ field: label(key), before: isNew ? undefined : show(before[key]), after: show(after[key]) }));
}

/** The code or email people know the record by, when the row has it. */
export function recordName(newData: unknown): string {
  const data = record(newData);
  if (data.storeCode && data.consultantCode) return `${data.storeCode} / ${data.consultantCode}`;
  if (data.store && data.activity) return `${data.store} / ${data.activity} / ${show(data.businessDate)}`;
  return String(data.code ?? data.email ?? '');
}
