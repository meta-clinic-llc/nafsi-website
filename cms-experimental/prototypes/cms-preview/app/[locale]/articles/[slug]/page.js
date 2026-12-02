import React from 'react';
import { notFound } from 'next/navigation';
import Article from '../../../../lib/Article.mjs';
import { toPublishedArticle } from '../../../../lib/published-adapter.mjs';
import { readPublished } from '../../../../lib/read-published.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function generateMetadata({params}) {
  const {locale,slug} = await params;
  const row = readPublished(locale,slug);
  return row ? {title:row.content.title,description:row.content.metadata?.seoDescription || row.content.summary || undefined,robots:{index:false,follow:false}} : {robots:{index:false,follow:false}};
}
export default async function Page({params}) {
  const {locale,slug} = await params;
  const row = readPublished(locale,slug);
  if (!row) notFound();
  let article;
  try { article=toPublishedArticle(row); } catch { notFound(); }
  return React.createElement(Article,{article});
}
