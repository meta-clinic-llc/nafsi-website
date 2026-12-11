import { resolve } from 'node:path';
import { buildConfig } from 'payload';
import { sqliteAdapter } from '@payloadcms/db-sqlite';
import { lexicalEditor } from '@payloadcms/richtext-lexical';
import { administrator, editor, publishedOrEditor, reviewPublication, validateRoute } from './cms/access.mjs';

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET || '',
  serverURL: process.env.NAFSI_CMS_ORIGIN || 'http://127.0.0.1:3228',
  routes: { admin: '/admin', api: '/api/cms' },
  admin: { user: 'users', importMap: { baseDir: process.cwd(), importMapFile: resolve('app/(payload)/admin/importMap.js') } },
  db: sqliteAdapter({ client: { url: process.env.PAYLOAD_DATABASE_URL || 'file:.cms/nafsi.sqlite' } }),
  editor: lexicalEditor(),
  graphQL: { disable: true },
  telemetry: false,
  typescript: { autoGenerate: false },
  collections: [
    {
      slug: 'users',
      auth: { tokenExpiration: 7200, maxLoginAttempts: 5, lockTime: 600000, cookies: { secure: process.env.NAFSI_HTTPS_DEPLOYMENT === 'true', sameSite: 'Lax' } },
      admin: { useAsTitle: 'name' },
      access: {
        admin: editor,
        create: administrator,
        delete: administrator,
        read: ({ req }) => administrator({ req }) || (req.user ? { id: { equals: req.user.id } } : false),
        update: ({ req }) => administrator({ req }) || (req.user ? { id: { equals: req.user.id } } : false),
      },
      hooks: { beforeChange: [async ({ data, operation, req }) => {
        if (operation === 'create' && (await req.payload.count({ collection: 'users', overrideAccess: true, req })).totalDocs === 0) return { ...data, roles: ['admin'] };
        return data;
      }] },
      fields: [
        { name: 'name', type: 'text', required: true, label: 'Real display name' },
        { name: 'roles', type: 'select', hasMany: true, required: true, defaultValue: ['editor'], options: ['admin', 'editor', 'clinical-reviewer'], access: { create: administrator, update: administrator } },
      ],
    },
    {
      slug: 'pages',
      admin: { useAsTitle: 'title', defaultColumns: ['title', 'locale', 'kind', '_status', 'reviewerName'] },
      versions: { drafts: true, maxPerDoc: 30 },
      access: { create: editor, read: publishedOrEditor, update: editor, delete: administrator },
      hooks: { beforeChange: [reviewPublication] },
      fields: [
        { name: 'route', type: 'text', required: true, unique: true, index: true, validate: validateRoute },
        { name: 'locale', type: 'select', required: true, options: ['en', 'ar'], defaultValue: 'en' },
        { name: 'kind', type: 'select', required: true, options: ['profile', 'article', 'service', 'news', 'legal'] },
        { name: 'title', type: 'text', required: true, label: 'SEO title' },
        { name: 'description', type: 'textarea', label: 'Meta description' },
        { name: 'heading', type: 'text', label: 'Page H1' },
        { name: 'body', type: 'richText', admin: { condition: data => data.kind !== 'profile' } },
        { name: 'biography', type: 'textarea', admin: { condition: data => data.kind === 'profile' } },
        { name: 'authorName', type: 'text', label: 'Real article author' },
        { name: 'sources', type: 'array', fields: [
          { name: 'label', type: 'text', required: true },
          { name: 'url', type: 'text', required: true, validate: value => { try { return new URL(value).protocol === 'https:' || 'Use an HTTPS source URL.'; } catch { return 'Use a valid HTTPS source URL.'; } } },
        ] },
        { name: 'reviewerName', type: 'text', admin: { readOnly: true }, access: { create: () => false, update: () => false } },
        { name: 'reviewedAt', type: 'date', admin: { readOnly: true }, access: { create: () => false, update: () => false } },
      ],
    },
  ],
});
