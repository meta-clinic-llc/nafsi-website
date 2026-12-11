import copy from '../../content/site/home-faq.json';
import Icon from './Icon.jsx';

export default function Faq({ locale, directory = false }) {
  const ar = locale === 'ar';
  return <section className="nf-faq nf-container" aria-labelledby="nf-faq-heading">
    <div className="nf-faq-intro"><h2 id="nf-faq-heading">{ar ? 'كل ما تحتاج إلى معرفته' : 'Everything you need to know'}</h2>
      <div className="nf-faq-contact"><h3>{ar ? 'هل لديك أي أسئلة أخرى؟' : 'Still Have Questions ?'}</h3><p>{ar ? 'لا تتردد في التواصل مع فريقنا في أي وقت، فنحن هنا لمساعدتك.' : 'Feel free to chat with our friendly team anytime —we’re here to help!'}</p><a className="nf-button" href={ar ? '/ar/#download' : '/#download'}>{ar ? (directory ? 'احجز الآن' : 'تواصل معنا') : directory ? 'Book Now' : 'Get in Touch'}<Icon name="arrow" /></a></div>
    </div>
    <div className="nf-faq-questions">{copy[locale].map((item, index) => <details key={item.question} name="nafsi-questions" open={index === 0}><summary>{item.question.trim()}<span aria-hidden="true">+</span></summary><p>{item.answer.trim()}</p></details>)}</div>
  </section>;
}
