import { notFound } from 'next/navigation';
import Profile from '../../../../components/native/Profile.jsx';
import { getNativeProfile } from '../../../../lib/native-therapist-data.mjs';
import { nativeMetadata } from '../../../../lib/native-profile.mjs';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const result = await getNativeProfile((await params).slug, 'en');
  return result ? nativeMetadata(result.page) : { title: 'Page not found | Nafsi Health', robots: { index: false } };
}

export default async function Page({ params }) {
  const result = await getNativeProfile((await params).slug, 'en');
  if (!result) notFound();
  return <Profile profile={result.profile} />;
}
