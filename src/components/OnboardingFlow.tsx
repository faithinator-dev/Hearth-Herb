import React, { useState } from 'react';
import { ArrowRight, Check, Cloud, WifiOff, BookOpen } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const SLIDES = [
  {
    step: '01',
    title: 'Seasonal recipes crafted for home kitchens',
    description:
      'Browse curated mains, handmade pastas, bright salads, and artisan bakes with clear step-by-step instructions and adjustable serving yields.',
    image: '/src/assets/images/hero_herb_salmon_1794998000324.jpg',
    icon: BookOpen,
  },
  {
    step: '02',
    title: 'Cook anywhere, even without Wi-Fi',
    description:
      'Pin your favorite recipes for offline kitchen access. Images and ingredients stay cached locally so nothing interrupts dinner prep.',
    image: '/src/assets/images/breakfast_shakshuka_skillet_1794997999102.jpg',
    icon: WifiOff,
  },
  {
    step: '03',
    title: 'Create, organize, and sync seamlessly',
    description:
      'Add your own recipes with URL photography, queue edits while offline, and let Firebase automatically merge updates when connectivity returns.',
    image: '/src/assets/images/pasta_mushroom_tagliatelle_1794997999356.jpg',
    icon: Cloud,
  },
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({ onComplete }) => {
  const [index, setIndex] = useState(0);
  const current = SLIDES[index];
  const Icon = current.icon;
  const isLast = index === SLIDES.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex items-center justify-center p-4 md:p-8 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[520px] bg-slate-100">
          <ResilientImage
            src={current.image}
            alt={current.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-white text-xs font-mono tabular-nums">
            <span>Hearth &amp; Herb</span>
            <span>
              {current.step} / 0{SLIDES.length}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <button
              type="button"
              onClick={onComplete}
              className="min-h-[44px] px-3 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Skip
            </button>
          </div>

          <div className="space-y-4">
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 leading-tight text-balance">
              {current.title}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-md">
              {current.description}
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-2" role="tablist" aria-label="Onboarding steps">
              {SLIDES.map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setIndex(idx)}
                  aria-label={`Go to step ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === index ? 'w-8 bg-emerald-800' : 'w-2 bg-slate-200 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center justify-between gap-4">
              {index > 0 ? (
                <button
                  type="button"
                  onClick={() => setIndex((i) => i - 1)}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Back
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => (isLast ? onComplete() : setIndex((i) => i + 1))}
                className="min-h-[44px] inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
              >
                {isLast ? (
                  <>
                    <Check className="w-4 h-4" />
                    Start Cooking
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
