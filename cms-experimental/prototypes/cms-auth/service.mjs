// Server-only adapter. Never export auth/store instances to a client or bind these methods to HTTP without middleware.
const exactKeys = (value, required) => value && typeof value === 'object' && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype && required.every(key => Object.hasOwn(value, key)) && Object.keys(value).length === required.length;
function validate(value, required) { if (!exactKeys(value, required)) throw new Error('Invalid request'); }
function forbidden() { throw new Error('Forbidden'); }

export function createCmsService({ auth, store }) {
  if (!auth || !store) throw new Error('Missing dependencies');
  // `context` must be constructed by trusted server middleware from the incoming cookie, Origin and CSRF header.
  // Role and write status are always chosen here; they cannot be supplied by a request.
  async function requireWrite(context, role) {
    validate(context, ['token', 'csrf', 'requestOrigin']);
    const actor = await auth.authorize({ token: context.token, csrf: context.csrf, requestOrigin: context.requestOrigin, role, write: true });
    if (!actor) forbidden();
    return actor.username;
  }
  async function requireReader(context) {
    validate(context, ['token']);
    for (const role of ['editor', 'reviewer', 'publisher']) {
      const actor = await auth.authorize({ token: context.token, role, write: false });
      if (actor) return actor.username;
    }
    forbidden();
  }
  return Object.freeze({
    async createDocument(context, input) {
      validate(input, ['slug', 'type']);
      await requireWrite(context, 'editor');
      // All content defaults to requiring an independent medical review. There is no client-controlled bypass.
      return store.createDocument({ slug: input.slug, type: input.type, medical: true });
    },
    async saveDraft(context, input) {
      validate(input, ['slug', 'locale', 'content', 'expectedRevision']);
      const editor = await requireWrite(context, 'editor');
      return store.saveDraft({ slug: input.slug, locale: input.locale, content: input.content, expectedRevision: input.expectedRevision, editor });
    },
    async approve(context, input) {
      validate(input, ['slug', 'locale', 'revision']);
      const reviewer = await requireWrite(context, 'reviewer');
      // Store verifies independent reviewer and latest exact revision atomically.
      return store.approve({ slug: input.slug, locale: input.locale, revision: input.revision, reviewer });
    },
    async publish(context, input) {
      validate(input, ['slug', 'locale', 'revision']);
      const publisher = await requireWrite(context, 'publisher');
      // Store checks approval for this exact revision and locale inside its transaction.
      return store.publish({ slug: input.slug, locale: input.locale, revision: input.revision, publisher });
    },
    async unpublish(context, input) {
      validate(input, ['slug', 'locale']);
      const publisher = await requireWrite(context, 'publisher');
      return store.unpublish({ slug: input.slug, locale: input.locale, publisher });
    },
    async listDocuments(context, input) {
      validate(input, ['limit', 'offset']);
      await requireReader(context);
      return store.listDocuments({ limit: input.limit, offset: input.offset });
    },
    async listRevisions(context, input) {
      validate(input, ['slug', 'locale', 'limit', 'offset']);
      await requireReader(context);
      return store.listRevisions({ slug: input.slug, locale: input.locale, limit: input.limit, offset: input.offset });
    },
    async getRevision(context, input) {
      validate(input, ['slug', 'locale', 'revision']);
      await requireReader(context);
      return store.getRevision({ slug: input.slug, locale: input.locale, revision: input.revision });
    },
    async getDraft(context, input) {
      validate(input, ['slug', 'locale']);
      await requireReader(context);
      return store.getDraft({ slug: input.slug, locale: input.locale });
    },
    getPublished(input) {
      validate(input, ['slug', 'locale']);
      return store.getPublished({ slug: input.slug, locale: input.locale });
    },
  });
}
