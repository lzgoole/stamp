import Container from '@/components/layout/container';
import { getTranslations } from 'next-intl/server';

export default async function PricingPage() {
  const t = await getTranslations('PricingPage');
  return (
    <Container className="mt-8 max-w-6xl px-4 flex flex-col gap-16">
      <section className="py-16 text-center">
        <h1 className="text-2xl font-semibold text-muted-foreground">
          {t('unavailable')}
        </h1>
      </section>
    </Container>
  );
}
