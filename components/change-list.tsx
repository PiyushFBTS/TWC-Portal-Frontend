import { changedFields } from '@/lib/audit';

export function ChangeList({ oldData, newData }: { oldData: unknown; newData: unknown }) {
  const changes = changedFields(oldData, newData);
  if (changes.length === 0) return '–';
  return (
    <ul className="space-y-0.5">
      {changes.map(({ field, before, after }) => (
        <li key={field} className="break-words">
          <span className="text-slate-600">{field}:</span>{' '}
          {before !== undefined && (
            <>
              <del className="text-slate-500">{before}</del> →{' '}
            </>
          )}
          {after}
        </li>
      ))}
    </ul>
  );
}
