import Container from '@/components/layout/container';
import { Button, buttonVariants } from '@/components/ui/button';
import Image from 'next/image';
import { websiteConfig } from '@/config/website';
import { constructMetadata } from '@/lib/metadata';
import { cn } from '@/lib/utils';
import { MailIcon, TwitterIcon } from 'lucide-react';
import type { Metadata } from 'next';
import type { Locale } from 'next-intl';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata | undefined> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });
  const pt = await getTranslations({ locale, namespace: 'AboutPage' });

  return constructMetadata({
    title: pt('title') + ' | ' + t('title'),
    description: pt('description'),
    locale,
    pathname: '/about',
  });
}

/**
 * inspired by https://astro-nomy.vercel.app/about
 */
export default async function AboutPage() {
  const t = await getTranslations('AboutPage');

  return (
    <Container className="py-12 md:py-16 px-4">
      <div className="max-w-3xl mx-auto">
        {/* about section：图片与文字紧凑左右排版 */}
        <div className="mx-auto mt-6 md:mt-10 mb-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-10 items-center">
            {/* 左侧：图片 + 标题/简介（整体水平居中） */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative w-full max-w-[200px] sm:max-w-[220px] aspect-square shrink-0">
                <Image
                  src="/edit-stamp.png"
                  alt={t('imageAlt')}
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div className="text-center">
                <h1 className="text-2xl sm:text-3xl font-semibold text-foreground">
                  {t('authorName')}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  {t('authorBio')}
                </p>
              </div>
            </div>

            {/* 右侧：介绍文案与按钮 */}
            <div className="min-w-0">
              <p className="text-base text-muted-foreground leading-relaxed mb-6">
                {t('introduction')}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {websiteConfig.metadata.social?.twitter && (
                  <a
                    href={websiteConfig.metadata.social.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: 'outline' }),
                      'rounded-lg cursor-pointer'
                    )}
                  >
                    <TwitterIcon className="mr-1 size-4" />
                    {t('followMe')}
                  </a>
                )}
                {websiteConfig.mail.supportEmail && (
                  <Button className="rounded-lg cursor-pointer" asChild>
                    <a href={`mailto:${websiteConfig.mail.supportEmail}`}>
                      <MailIcon className="mr-1 size-4" />
                      {t('talkWithMe')}
                    </a>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Container>
  );
}
