import ContentPage from '../../../../components/native/ContentPage.jsx';
import { getNativePage } from '../../../../lib/native-content.mjs';
import { nativeMetadata } from '../../../../lib/native-profile.mjs';

export const dynamic = 'force-dynamic';
const pathname = params => '/ar/' + (params.slug?.join('/') || '') + (params.slug?.length ? '/' : '');
export async function generateMetadata({ params }) { const page = await getNativePage(pathname(await params)); return page ? nativeMetadata(page) : {}; }
export default async function Page({ params }) { return <ContentPage path={pathname(await params)} />; }
