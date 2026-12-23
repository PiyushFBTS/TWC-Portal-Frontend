import { notFound } from 'next/navigation';

/** Any address inside the app that is not a screen. */
export default function UnknownPage() {
  notFound();
}
