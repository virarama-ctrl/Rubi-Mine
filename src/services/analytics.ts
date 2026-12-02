export type AnalyticsEventName =
  | 'game_opened'
  | 'level_started'
  | 'level_completed'
  | 'level_failed'
  | 'hint_used'
  | 'rewarded_ad_completed'
  | 'coins_earned'
  | 'coins_spent'
  | 'chapter_completed';

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  params?: Record<string, string | number | boolean>;
  timestamp: number;
}

class AnalyticsService {
  private events: AnalyticsEvent[] = [];

  track(name: AnalyticsEventName, params?: Record<string, string | number | boolean>) {
    const evt: AnalyticsEvent = {
      name,
      params,
      timestamp: Date.now(),
    };
    this.events.push(evt);
    if (this.events.length > 200) {
      this.events.shift();
    }
  }

  getSessionEventCount(): number {
    return this.events.length;
  }

  getEvents(): readonly AnalyticsEvent[] {
    return this.events;
  }
}

export const analytics = new AnalyticsService();
