import React from 'react';
import { X } from 'lucide-react';
import { CURRENCY_POLICY } from '../game/monetizationConfig';
import { Language } from '../game/types';
import { Translations } from '../services/i18n';
import { RubiLogoLockup } from './LogoEmblem';

export type LegalModalKind = 'privacy' | 'terms' | 'about';

interface LegalModalProps {
  kind: LegalModalKind;
  language: Language;
  t: Translations;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ kind, language, t, onClose }) => {
  const title =
    kind === 'privacy'
      ? t.privacyPolicy
      : kind === 'terms'
      ? t.termsAndConditions
      : t.aboutGame;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg max-h-[82vh] overflow-y-auto rounded-3xl p-6 bg-[#131628] border border-slate-700/80 text-slate-200 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="font-display font-bold text-lg text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-300">
          {kind === 'about' && (
            <div className="flex flex-col items-center text-center py-2 space-y-3">
              <RubiLogoLockup />
              <p
                className={`text-amber-300 font-semibold text-xs ${
                  language === 'en' ? 'tracking-wider' : 'tracking-normal'
                }`}
              >
                {t.tagline}
              </p>
              <p className="text-slate-300">
                {language === 'ta'
                  ? 'RUBI TECH PARK வழங்கும் 1,000 சவாலான நிலைகள், 100 அத்தியாயங்கள் மற்றும் 20 போனஸ் பெட்டக புதிர்கள் கொண்ட படிகச் சுரங்கப் புதிர் விளையாட்டு.'
                  : 'Crafted by RUBI TECH PARK — dig, match luminous crystal pairs, and explore 100 chapters with 1,000 progressive puzzle levels plus 20 Bonus Vault challenges.'}
              </p>
            </div>
          )}

          {kind === 'privacy' && (
            <>
              <p>
                {language === 'ta'
                  ? 'RUBI MINE உங்கள் தனியுரிமையை மதிக்கிறது. Google உள்நுழைவு மூலம் உங்கள் 1,000 நிலை முன்னேற்றம், நட்சத்திரங்கள், அறிவிப்பு விருப்பங்கள் மற்றும் ரூபி காயின்களைப் பாதுகாப்பாகச் சேமிக்க மட்டுமே கணக்கு அடையாளம் பயன்படுத்தப்படுகிறது.'
                  : 'RUBI MINE respects your privacy. Google Sign-In is used solely to authenticate your player account and synchronize your 1,000-level puzzle progress, star ratings, notification preferences, and RUBI COINS safely across sessions.'}
              </p>
              <p>
                {language === 'ta'
                  ? 'உங்கள் தனிப்பட்ட தகவல்கள் மூன்றாம் தரப்பினருக்கு விற்கப்படாது. Google AdMob பரிசு விளம்பரங்கள், Google Play Billing வாங்குதல்கள் மற்றும் அறிவிப்புகள் அனைத்தும் உங்கள் விருப்பத்தின் பேரில் மட்டுமே இயங்கும்.'
                  : 'We do not sell personal information to third parties. Google AdMob rewarded ads, Google Play Billing optional purchases, and promotional notifications are strictly opt-in and user-controlled.'}
              </p>
            </>
          )}

          {kind === 'terms' && (
            <>
              <p>{language === 'ta' ? CURRENCY_POLICY.noticeTa : CURRENCY_POLICY.noticeEn}</p>
              <p>
                {language === 'ta'
                  ? 'அனைத்து 1,000 நிலைகளையும் விளையாடி இலவசமாக முடிக்கலாம். Google Play Store மூலம் செய்யப்படும் விருப்ப வாங்குதல்கள் Google Play Billing விதிமுறைகள் மற்றும் சர்வர் சரிபார்ப்பிற்கு உட்பட்டவை.'
                  : 'All 1,000 campaign levels are playable for free. Optional digital packs purchased on Android are processed exclusively through Google Play Billing subject to server-side receipt verification.'}
              </p>
              <p>
                {language === 'ta'
                  ? 'விருப்பப் பரிசு விளம்பரங்கள் முழுமையாகப் பார்க்கப்பட்ட பின்னரே காயின்கள், குறிப்புகள் அல்லது சாவிகள் வழங்கப்படும்.'
                  : 'Optional rewarded advertisements grant coins, hints, or keys only after full completion is verified by Google AdMob.'}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
