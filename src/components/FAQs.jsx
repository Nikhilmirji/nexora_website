import { useContent } from '@/lib/content';
import FaqPanel from './FaqPanel';
import { Heading } from './Section';

export default function FAQs() {
  const { faqs } = useContent();
  if (!faqs.length) return null;
  return (
    <section id="faqs" className="shell py-16">
      <Heading title="FAQs" />
      <FaqPanel items={faqs} />
    </section>
  );
}
