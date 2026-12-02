import {
  CampaignAudience,
  InboxNotificationItem,
  Language,
  NotificationCampaign,
  NotificationCategory,
  NotificationPreferences,
} from '../game/types';

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  'game_updates',
  'new_games',
  'new_apps',
  'new_websites',
  'offers',
  'announcements',
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  masterEnabled: false,
  categories: {
    game_updates: true,
    new_games: true,
    new_apps: true,
    new_websites: true,
    offers: true,
    announcements: true,
  },
  permissionAsked: false,
  permissionState: 'default',
};

export interface CampaignTemplate {
  key: string;
  label: string;
  category: NotificationCategory;
  targetAudience: CampaignAudience;
  titleEn: string;
  titleTa: string;
  bodyEn: string;
  bodyTa: string;
  destinationUrl: string;
}

export const NOTIFICATION_TEMPLATES: CampaignTemplate[] = [
  {
    key: 'new_game',
    label: 'New Game Alert',
    category: 'new_games',
    targetAudience: 'new_games',
    titleEn: 'NEW GAME ALERT! 🎮',
    titleTa: 'புதிய கேம் அறிவிப்பு! 🎮',
    bodyEn: 'A brand-new game from RUBI TECH PARK is now available. Play now!',
    bodyTa: 'தற்போது RUBI TECH PARK-ன் புதிய கேம் அறிமுகமாகியுள்ளது! இன்றே விளையாடுங்கள்.',
    destinationUrl: '/?screen=inbox',
  },
  {
    key: 'new_app',
    label: 'New App Launch',
    category: 'new_apps',
    targetAudience: 'new_apps',
    titleEn: 'NEW APP LAUNCH 🚀',
    titleTa: 'புதிய மொபைல் செயலி 🚀',
    bodyEn: 'Discover our latest mobile application.',
    bodyTa: 'RUBI TECH PARK-ன் புதிய மொபைல் செயலியை இன்றே முயற்சித்துப் பாருங்கள்.',
    destinationUrl: '/?screen=inbox',
  },
  {
    key: 'special_offer',
    label: 'Special Offer',
    category: 'offers',
    targetAudience: 'offers',
    titleEn: 'SPECIAL OFFER 🎁',
    titleTa: 'சிறப்பு சலுகை 🎁',
    bodyEn: 'Check out our latest offers and promotions.',
    bodyTa: 'எங்களின் புதிய சலுகைகள் மற்றும் போனஸ் வாய்ப்புகளைப் பாருங்கள்!',
    destinationUrl: '/?screen=rewards',
  },
  {
    key: 'game_update',
    label: 'RUBI MINE Update',
    category: 'game_updates',
    targetAudience: 'game_updates',
    titleEn: 'RUBI MINE UPDATE 💎',
    titleTa: 'RUBI MINE புதிய பதிப்பு 💎',
    bodyEn: 'New levels and exciting challenges are now available!',
    bodyTa: 'புதிய நிலைகளும் சவாலான புதிர்களும் இப்போது தயாராக உள்ளன!',
    destinationUrl: '/?screen=map',
  },
];

export function isCampaignEligibleForPlayer(
  campaign: NotificationCampaign,
  prefs: NotificationPreferences,
  playerLang: Language
): boolean {
  if (campaign.status !== 'sent') return false;

  // Respect promotional unsubscribe & master toggle; keep critical account/security notices separate
  if (!prefs.masterEnabled && campaign.category !== 'announcements') {
    return false;
  }

  if (campaign.category !== 'announcements') {
    if (!prefs.categories[campaign.category]) {
      return false;
    }
    if (
      campaign.targetAudience !== 'all_opted_in' &&
      !prefs.categories[campaign.targetAudience]
    ) {
      return false;
    }
  }

  if (campaign.languageTarget !== 'all' && campaign.languageTarget !== playerLang) {
    return false;
  }

  return true;
}

export function hasDuplicateCampaign(
  existing: NotificationCampaign[],
  dedupeKey: string,
  ignoreId?: string
): boolean {
  const normalized = dedupeKey.trim().toLowerCase();
  if (!normalized) return false;
  return existing.some(
    (c) =>
      c.id !== ignoreId &&
      c.status === 'sent' &&
      c.dedupeKey.trim().toLowerCase() === normalized
  );
}

export function buildInboxEntries(
  campaigns: NotificationCampaign[],
  prefs: NotificationPreferences,
  playerLang: Language,
  readIds: string[],
  clearedBeforeTs = 0
): InboxNotificationItem[] {
  const readSet = new Set(readIds);
  return campaigns
    .filter((c) => {
      const ts = c.sentAt || c.createdAt;
      if (ts <= clearedBeforeTs) return false;
      return isCampaignEligibleForPlayer(c, prefs, playerLang);
    })
    .sort((a, b) => (b.sentAt || b.createdAt) - (a.sentAt || a.createdAt))
    .map((c) => ({
      id: c.id,
      title: playerLang === 'ta' && c.titleTa ? c.titleTa : c.titleEn,
      body: playerLang === 'ta' && c.bodyTa ? c.bodyTa : c.bodyEn,
      imageUrl: c.imageUrl,
      destinationUrl: c.destinationUrl,
      category: c.category,
      timestamp: c.sentAt || c.createdAt,
      read: readSet.has(c.id),
    }));
}
