import Shell from './Shell.jsx';
import RichText from './RichText.jsx';
import { nativeLegal } from '../../lib/native-content.mjs';

export default function Legal({ page }) {
  const content = nativeLegal(page);
  return <Shell locale={page.locale} alternate={page.facts.langHref || '/ar/'}><main id="main" className="nf-legal nf-container"><h1>{content.heading}</h1><div className="nf-rich-text"><RichText blocks={content.blocks} /></div></main></Shell>;
}
