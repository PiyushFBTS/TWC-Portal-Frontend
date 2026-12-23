'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MultiSelect } from '@/components/ui/multi-select';
import { SearchSelect } from '@/components/ui/search-select';
import { type Resolver, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/loading';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { api, ApiError } from '@/lib/api';
import { useOptions } from '@/lib/hooks';

type Values = Record<string, unknown>;

export interface FieldSpec {
  name: string;
  label: string;
  /** 'multiselect' is a dropdown with search and Select all; 'checklist' is a plain list of checkboxes. */
  type?: 'text' | 'email' | 'tel' | 'date' | 'time' | 'number' | 'select' | 'checkbox' | 'checklist' | 'multiselect';
  hint?: string;
  /** Fixed choices for a select. */
  choices?: { value: string | number; label: string }[];
  /** Master that supplies the choices for a select or checklist, e.g. 'regions'. */
  from?: string;
  showIf?: (values: Values) => boolean;
}

interface Props<R> {
  endpoint: string;
  /** The record being edited; absent when adding. */
  record?: { id: number };
  schema: z.ZodType;
  fields: FieldSpec[];
  defaults?: Values;
  onSaved: (result: R) => void;
  onCancel: () => void;
}

export function MasterForm<R>({ endpoint, record, schema, fields, defaults, onSaved, onCancel }: Props<R>) {
  const queryClient = useQueryClient();
  const source: Values = { ...defaults, ...record };
  const form = useForm<Values>({
    resolver: zodResolver(schema as z.ZodType<Values, Values>) as Resolver<Values>,
    defaultValues: Object.fromEntries(
      fields.map((f) => [
        f.name,
        source[f.name] ?? (f.type === 'checkbox' ? false : f.type === 'checklist' || f.type === 'multiselect' ? [] : ''),
      ]),
    ),
  });
  const fieldErrors = (error: unknown) =>
    error instanceof ApiError ? error.details.filter(({ path }) => fields.some((f) => f.name === path)) : [];
  const save = useMutation({
    mutationFn: (body: Values) =>
      record ? api<R>(`/${endpoint}/${record.id}`, { method: 'PATCH', body }) : api<R>(`/${endpoint}`, { method: 'POST', body }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries();
      onSaved(result);
    },
    onError: (error) => {
      // Focus brings the field into view, as a long form may be scrolled away from it.
      for (const { path, message } of fieldErrors(error)) form.setError(path, { message }, { shouldFocus: true });
    },
  });
  const values = form.watch();

  return (
    <form method="post" noValidate className="space-y-4" onSubmit={form.handleSubmit((body) => save.mutate(body))}>
      {fields.map((field) => {
        if (field.showIf && !field.showIf(values)) return null;
        const error = form.formState.errors[field.name]?.message as string | undefined;
        switch (field.type) {
          case 'select':
            return (
              <SelectField
                key={field.name}
                field={field}
                error={error}
                value={values[field.name]}
                onChange={(next) => form.setValue(field.name, next, { shouldDirty: true, shouldValidate: true })}
              />
            );
          case 'checkbox':
            return (
              <div key={field.name}>
                <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
                  <input type="checkbox" className="size-5 accent-brand" {...form.register(field.name)} /> {field.label}
                </label>
                <Notes hint={field.hint} error={error} />
              </div>
            );
          case 'multiselect':
            return (
              <MultiSelectField
                key={field.name}
                field={field}
                error={error}
                value={values[field.name] as number[]}
                onChange={(next) => form.setValue(field.name, next, { shouldDirty: true, shouldValidate: true })}
              />
            );
          case 'checklist':
            return (
              <CheckList
                key={field.name}
                field={field}
                error={error}
                value={values[field.name] as number[]}
                onChange={(next) => form.setValue(field.name, next, { shouldDirty: true })}
              />
            );
          default:
            return (
              <div key={field.name}>
                <Field label={field.label} type={field.type ?? 'text'} error={error} autoComplete="off" {...form.register(field.name)} />
                <Notes hint={field.hint} />
              </div>
            );
        }
      })}
      {save.error && fieldErrors(save.error).length === 0 && <Alert>{save.error.message}</Alert>}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </form>
  );
}

function Notes({ id, hint, error }: { id?: string; hint?: string; error?: string }) {
  return (
    <div id={id}>
      {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
      {error && <p className="mt-1 text-sm text-red-800">{error}</p>}
    </div>
  );
}

function SelectField({ field, value, error, onChange }: { field: FieldSpec; value: unknown; error?: string; onChange: (next: string) => void }) {
  const options = useOptions(field.from);
  const choices =
    field.choices ??
    // Inactive items can't be chosen, but one already in use stays visible.
    (options.data ?? [])
      .filter((o) => o.isActive || String(o.id) === String(value))
      .map((o) => ({ value: o.id, label: o.isActive ? o.label : `${o.label} (inactive)` }));
  return (
    <SearchSelect
      label={field.label}
      placeholder={options.isLoading ? 'Loading…' : '– Select –'}
      options={choices.map((c) => ({ value: String(c.value), label: c.label }))}
      value={value == null ? '' : String(value)}
      onChange={onChange}
      error={error ?? options.error?.message}
      hint={field.hint}
    />
  );
}

function MultiSelectField({ field, value, error, onChange }: { field: FieldSpec; value: number[]; error?: string; onChange: (ids: number[]) => void }) {
  const options = useOptions(field.from);
  // Inactive items can't be chosen, but one already picked stays visible.
  const choices = (options.data ?? [])
    .filter((o) => o.isActive || value.includes(o.id))
    .map((o) => ({ id: o.id, label: o.isActive ? o.label : `${o.label} (inactive)` }));
  return (
    <MultiSelect
      label={field.label}
      options={choices}
      value={value ?? []}
      onChange={onChange}
      loading={options.isLoading}
      hint={field.hint}
      error={error ?? options.error?.message}
    />
  );
}

function CheckList({ field, value, error, onChange }: { field: FieldSpec; value: number[]; error?: string; onChange: (ids: number[]) => void }) {
  const options = useOptions(field.from);
  const shown = (options.data ?? []).filter((o) => o.isActive || value.includes(o.id));
  return (
    <fieldset>
      <legend className="text-sm font-medium">{field.label}</legend>
      <div className="mt-1.5 max-h-44 overflow-y-auto rounded-md border border-slate-300 px-3 py-1">
        {options.isLoading && (
          <div className="py-2">
            <Spinner label="Loading choices" />
          </div>
        )}
        {options.data && shown.length === 0 && <p className="py-2 text-sm text-slate-600">Nothing to choose from yet.</p>}
        {shown.map((o) => (
          <label key={o.id} className="flex min-h-10 items-center gap-3 text-sm">
            <input
              type="checkbox"
              className="size-5 accent-brand"
              checked={value.includes(o.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((id) => id !== o.id))}
            />
            {o.label}
          </label>
        ))}
      </div>
      <Notes hint={field.hint} error={error ?? options.error?.message} />
    </fieldset>
  );
}
