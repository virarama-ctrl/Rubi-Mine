import { ECONOMY_CONFIG } from '../game/rules';
import { DEFAULT_ADMOB_TEST_CONFIG } from './adService';

export interface RemoteGameConfig {
  version: string;
  unlockedMaxChapter: number;
  announcementEn: string;
  announcementTa: string;
  rewards: {
    levelComplete: number;
    threeStarBonus: number;
    dailyLogin: number;
    dailyChallenge: number;
    rewardedAd: number;
  };
  boosterPrices: {
    hint: number;
    undo: number;
    shuffle: number;
    extraMoves: number;
  };
  adUnits: {
    rewardedInterstitialUnitId: string;
    rewardedUnitId: string;
    interstitialUnitId: string;
    bannerUnitId: string;
  };
}

export const DEFAULT_GAME_CONFIG: RemoteGameConfig = {
  version: '1.0.0',
  unlockedMaxChapter: 20,
  announcementEn: 'All 20 Chapters & 200 Levels Unlocked · Daily Crystal Trial Live',
  announcementTa: '20 அத்தியாயங்கள் & 200 நிலைகள் தயார் · தினசரி புதிர் சவால்',
  rewards: {
    levelComplete: ECONOMY_CONFIG.LEVEL_COMPLETE_COINS,
    threeStarBonus: ECONOMY_CONFIG.THREE_STAR_BONUS_COINS,
    dailyLogin: ECONOMY_CONFIG.DAILY_LOGIN_COINS,
    dailyChallenge: ECONOMY_CONFIG.DAILY_CHALLENGE_COINS,
    rewardedAd: ECONOMY_CONFIG.REWARDED_AD_COINS,
  },
  boosterPrices: { ...ECONOMY_CONFIG.BOOSTER_PRICES },
  adUnits: {
    rewardedInterstitialUnitId: DEFAULT_ADMOB_TEST_CONFIG.rewardedInterstitialUnitId,
    rewardedUnitId: DEFAULT_ADMOB_TEST_CONFIG.rewardedUnitId,
    interstitialUnitId: DEFAULT_ADMOB_TEST_CONFIG.interstitialUnitId,
    bannerUnitId: DEFAULT_ADMOB_TEST_CONFIG.bannerUnitId,
  },
};
