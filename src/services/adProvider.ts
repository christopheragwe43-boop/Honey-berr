/**
 * Bear Money Watch Ads Architecture & Ad Provider Abstraction
 * Supports two sources:
 * - Source A: External Ad Network
 * - Source B: Bear Money Direct Advertiser-submitted Video Ads
 * 
 * Watch Ads is decoupled from MicroWorkers microtasks and uses its own
 * deterministic ad-view verification and completion rules.
 */

export type VideoAdSource = 'external_network' | 'bear_money_direct';

export interface VideoAdItem {
  id: string;
  source: VideoAdSource;
  title: string;
  advertiserName: string;
  category: string;
  durationSeconds: number;
  rewardCoins: number; // Deterministic ad-reward
  videoUrl?: string;
  brandColor?: string;
  description: string;
  landingUrl?: string;
  campaignId?: string;
}

export interface AdProvider {
  name: string;
  source: VideoAdSource;
  isAvailable(): Promise<boolean>;
  requestVideoAd(): Promise<VideoAdItem | null>;
  trackImpression(adId: string): void;
  verifyCompletion(adId: string, watchDurationSeconds: number): Promise<boolean>;
}

// Configured deterministic ad reward (independent of MicroWorkers task interpolation)
export const WATCH_AD_CONFIG = {
  rewardCoins: 40, // 40 Honey Coins ($0.04 USD)
  defaultDurationSeconds: 15,
  cooldownSeconds: 30,
};

/**
 * Source A: External Ad Network Provider Abstraction
 * Ready to connect third-party video ad network SDK/API later.
 */
export class ExternalAdNetworkProvider implements AdProvider {
  public name = 'External Video Ad Network';
  public source: VideoAdSource = 'external_network';

  public async isAvailable(): Promise<boolean> {
    // Ready for external ad SDK initialization check
    return true;
  }

  public async requestVideoAd(): Promise<VideoAdItem | null> {
    return {
      id: `ext_ad_${Date.now()}`,
      source: 'external_network',
      title: 'Partner Showcase Video Ad',
      advertiserName: 'Premium Network Sponsor',
      category: 'Eco Living',
      durationSeconds: WATCH_AD_CONFIG.defaultDurationSeconds,
      rewardCoins: WATCH_AD_CONFIG.rewardCoins,
      brandColor: '#2D4739',
      description: 'Discover eco-certified sustainable products from verified global network partners.',
      landingUrl: 'https://partner-network.org',
    };
  }

  public trackImpression(adId: string): void {
    // Will notify external network impression endpoint
  }

  public async verifyCompletion(adId: string, watchDurationSeconds: number): Promise<boolean> {
    return watchDurationSeconds >= WATCH_AD_CONFIG.defaultDurationSeconds;
  }
}

/**
 * Source B: Bear Money Direct Advertiser Video Ads Abstraction
 * Stored and served through Bear Money's direct advertiser inventory.
 */
export class DirectAdvertiserAdProvider implements AdProvider {
  public name = 'Bear Money Direct Advertiser Ads';
  public source: VideoAdSource = 'bear_money_direct';

  // Sample curated direct advertiser inventory
  private directInventory: Omit<VideoAdItem, 'source' | 'rewardCoins'>[] = [
    {
      id: 'bm_ad_nordic',
      title: 'Nordic Forest Supply Canvas Gear',
      advertiserName: 'Nordic Forest Supply',
      category: 'Outdoors',
      durationSeconds: 15,
      brandColor: '#2D4739',
      description: 'Handcrafted waxed canvas rucksacks and bushcraft essentials made for cold wilderness trails.',
      landingUrl: 'https://nordic-forest.org',
    },
    {
      id: 'bm_ad_ecoroast',
      title: 'EcoRoast Highland Organic Coffee',
      advertiserName: 'EcoRoast Co.',
      category: 'Eco Living',
      durationSeconds: 15,
      brandColor: '#4A3B32',
      description: 'Shade-grown, organic certified single-origin Arabica roasted with solar-powered roasters.',
      landingUrl: 'https://ecoroast.coffee',
    },
    {
      id: 'bm_ad_auranotes',
      title: 'AuraNotes Mindful Writing App',
      advertiserName: 'Aura Tech Lab',
      category: 'Productivity',
      durationSeconds: 15,
      brandColor: '#C96E56',
      description: 'A distraction-free writing environment with natural typography and end-to-end encryption.',
      landingUrl: 'https://auranotes.io',
    },
  ];

  public async isAvailable(): Promise<boolean> {
    return this.directInventory.length > 0;
  }

  public async requestVideoAd(): Promise<VideoAdItem | null> {
    if (this.directInventory.length === 0) return null;
    const randomAd = this.directInventory[Math.floor(Math.random() * this.directInventory.length)];
    return {
      ...randomAd,
      source: 'bear_money_direct',
      rewardCoins: WATCH_AD_CONFIG.rewardCoins,
    };
  }

  public trackImpression(adId: string): void {
    // Will log impression into advertiser campaign metrics
  }

  public async verifyCompletion(adId: string, watchDurationSeconds: number): Promise<boolean> {
    return watchDurationSeconds >= WATCH_AD_CONFIG.defaultDurationSeconds;
  }
}

/**
 * Ad Serving Manager
 * Coordinates ad requests between External Ad Network and Direct Advertiser sources.
 */
class AdServingService {
  private providers: AdProvider[] = [
    new DirectAdvertiserAdProvider(),
    new ExternalAdNetworkProvider(),
  ];

  private currentProviderIndex = 0;
  private lastWatchTimestamp: number = 0;

  /**
   * Request an available video ad from the prioritized sources.
   * Returns null if no advertisement is available.
   */
  public async requestVideoAd(): Promise<VideoAdItem | null> {
    for (const provider of this.providers) {
      try {
        const available = await provider.isAvailable();
        if (available) {
          const ad = await provider.requestVideoAd();
          if (ad) {
            provider.trackImpression(ad.id);
            return ad;
          }
        }
      } catch {
        // Try next provider
      }
    }
    return null;
  }

  /**
   * Verified completion logic.
   * Section 11: Button click != reward. Full watch view + attention verification required.
   */
  public async verifyAndClaimAdReward(
    ad: VideoAdItem,
    elapsedSeconds: number,
    attentionCheckPassed: boolean
  ): Promise<{ approved: boolean; rewardCoins: number; reason?: string }> {
    if (!attentionCheckPassed) {
      return { approved: false, rewardCoins: 0, reason: 'Attention verification was not completed.' };
    }

    if (elapsedSeconds < ad.durationSeconds * 0.9) {
      return { approved: false, rewardCoins: 0, reason: 'Ad was not viewed for the required full duration.' };
    }

    this.lastWatchTimestamp = Date.now();
    return { approved: true, rewardCoins: ad.rewardCoins };
  }

  public getLastWatchTimestamp(): number {
    return this.lastWatchTimestamp;
  }
}

export const adServingService = new AdServingService();
