import DirectoryPage from '../../../../components/native/DirectoryPage.jsx';
import { getNativeDirectory } from '../../../../lib/native-therapist-data.mjs';
import { nativeMetadata } from '../../../../lib/native-profile.mjs';

export const dynamic = 'force-dynamic';
export async function generateMetadata() { return nativeMetadata((await getNativeDirectory('ar')).page); }
export default function Page({ searchParams }) { return <DirectoryPage locale="ar" searchParams={searchParams} />; }
