import { notFound } from 'next/navigation';
import Profile from '../../../../../components/native/Profile.jsx';
import { getNativeProfile } from '../../../../../lib/native-therapist-data.mjs';
import { nativeMetadata } from '../../../../../lib/native-profile.mjs';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const result = await getNativeProfile((await params).slug, 'ar');
  return result ? nativeMetadata(result.page) : { title: 'الصفحة غير موجودة | نفسي', robots: { index: false } };
}

export default async function Page({ params }) {
  const result = await getNativeProfile((await params).slug, 'ar');
  if (!result) notFound();
  return <Profile profile={result.profile} />;
}
