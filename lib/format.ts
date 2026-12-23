import { todayIn, toDbDate } from './shared';

const day = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const moment = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const formatDate = (date: string | null) => (date ? day.format(toDbDate(date)) : '–');
export const formatDateTime = (iso: string | null) => (iso ? moment.format(new Date(iso)) : '–');
export const today = () => todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);
/** "PENDING_REASON" -> "Pending reason" */
export const sentence = (value: string) => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase().replaceAll('_', ' ');
