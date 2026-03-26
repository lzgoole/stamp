import { Ripple } from '@/components/magicui/ripple';
import { useTranslations } from 'next-intl';
import StampEditorClient from '@/stamp-editor/StampEditorClient';

export default function HeroSection() {
  const t = useTranslations('HomePage.hero');

  return (
    <>
      <main id="hero" className="overflow-hidden relative">
        {/* 操作区后面的背景：浅紫六边形蜂窝纹，贴合印章寓意 */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            backgroundColor: 'var(--hero-bg, #ffffff)',
            backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 41.57">' +
                '<path d="M24 10.39L18 17.79 6 17.79 0 10.39 6 3 18 3z" fill="none" stroke="rgba(180,165,220,0.35)" stroke-width="0.5"/>' +
                '<path d="M36 31.18L30 38.57 18 38.57 12 31.18 18 23.79 30 23.79z" fill="none" stroke="rgba(180,165,220,0.35)" stroke-width="0.5"/>' +
                '</svg>'
            )}")`,
            backgroundSize: '48px 41.57px',
            backgroundPosition: '0 0',
          }}
        />
        {/* background, light shadows on top of the hero section */}
        <div
          aria-hidden
          className="absolute inset-0 isolate hidden opacity-65 contain-strict lg:block pointer-events-none"
        >
          <div className="w-140 h-320 -translate-y-87.5 absolute left-0 top-0 -rotate-45 rounded-full bg-[radial-gradient(68.54%_68.72%_at_55.02%_31.46%,hsla(0,0%,85%,.08)_0,hsla(0,0%,55%,.02)_50%,hsla(0,0%,45%,0)_80%)]" />
          <div className="h-320 absolute left-0 top-0 w-60 -rotate-45 rounded-full bg-[radial-gradient(50%_50%_at_50%_50%,hsla(0,0%,85%,.06)_0,hsla(0,0%,45%,.02)_80%,transparent_100%)] [translate:5%_-50%]" />
          <div className="h-320 -translate-y-87.5 absolute left-0 top-0 w-60 -rotate-45 bg-[radial-gradient(50%_50%_at_50%_50%,hsla(0,0%,85%,.04)_0,hsla(0,0%,45%,.02)_80%,transparent_100%)]" />
        </div>

        <section>
          <div className="relative pt-2">
            {/* 大标题 + 操作区域 整体 90% 缩放，等效浏览器 90% 缩放 */}
            <div
              className="origin-top scale-90"
              style={{ marginBottom: '-6vh' }}
            >
              <div className="mx-auto max-w-7xl px-6">
                <Ripple />

                <div className="text-center sm:mx-auto lg:mr-auto lg:mt-0">
                  <h1 className="mt-0 font-sans text-2xl font-bold tracking-tight text-balance text-foreground sm:text-3xl lg:text-4xl xl:text-[2.75rem]">
                    {t('title')}
                  </h1>
                </div>
              </div>

              <div className="relative mt-2 px-2">
                <StampEditorClient />
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
