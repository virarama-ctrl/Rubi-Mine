import {
  BillingProductDefinition,
  PLAY_BILLING_CATALOG,
  getProductById,
} from '../game/monetizationConfig';
import { BillingPurchaseState } from '../game/types';

export interface PlayProductDetails {
  productId: string;
  formattedPrice: string;
  priceCurrencyCode: string;
  title?: string;
}

export interface NativeAndroidBillingBridge {
  isAvailable(): boolean;
  queryProductDetails(productIds: string[]): Promise<PlayProductDetails[]>;
  launchPurchaseFlow(productId: string): Promise<{
    status: 'purchased' | 'pending' | 'cancelled' | 'failed';
    purchaseToken?: string;
    orderId?: string;
    error?: string;
  }>;
  queryOwnedPurchases(): Promise<
    Array<{
      productId: string;
      purchaseToken: string;
      orderId?: string;
    }>
  >;
  acknowledgeOrConsume(
    productId: string,
    purchaseToken: string,
    consumable: boolean
  ): Promise<{ ok: boolean }>;
}

declare global {
  interface Window {
    RubiAndroidBilling?: NativeAndroidBillingBridge;
  }
}

export interface PurchaseExecutionResult {
  state: BillingPurchaseState;
  productId: string;
  verified: boolean;
  purchaseToken?: string;
  orderId?: string;
  message?: string;
}

export interface RestorePurchasesResult {
  state: BillingPurchaseState;
  restoredProducts: Array<{ productId: string; purchaseToken: string }>;
  message?: string;
}

export interface BillingService {
  isNativePlayBillingAvailable(): boolean;
  getCatalog(): BillingProductDefinition[];
  queryLivePrices(): Promise<Record<string, PlayProductDetails>>;
  purchaseProduct(
    productId: string,
    firebaseIdToken: string | null,
    onStateChange?: (state: BillingPurchaseState) => void
  ): Promise<PurchaseExecutionResult>;
  restorePurchases(
    firebaseIdToken: string | null,
    onStateChange?: (state: BillingPurchaseState) => void
  ): Promise<RestorePurchasesResult>;
}

class GooglePlayBillingAdapter implements BillingService {
  private getNativeBridge(): NativeAndroidBillingBridge | null {
    if (typeof window === 'undefined') return null;
    const bridge = window.RubiAndroidBilling;
    if (!bridge || typeof bridge.isAvailable !== 'function') return null;
    try {
      return bridge.isAvailable() ? bridge : null;
    } catch {
      return null;
    }
  }

  isNativePlayBillingAvailable(): boolean {
    return this.getNativeBridge() !== null;
  }

  getCatalog(): BillingProductDefinition[] {
    return PLAY_BILLING_CATALOG;
  }

  async queryLivePrices(): Promise<Record<string, PlayProductDetails>> {
    const bridge = this.getNativeBridge();
    if (!bridge) return {};
    try {
      const ids = PLAY_BILLING_CATALOG.map((p) => p.productId);
      const details = await bridge.queryProductDetails(ids);
      const map: Record<string, PlayProductDetails> = {};
      for (const item of details) {
        if (item?.productId) {
          map[item.productId] = item;
        }
      }
      return map;
    } catch {
      return {};
    }
  }

  /**
   * Executes a compliant Google Play Billing purchase flow.
   * On standard web browsers, returns `state: 'unavailable_web'` and NEVER fakes
   * or locally approves purchases. On Android, requires backend verification via
   * `/api/billing/verify-purchase` before granting any coins, hints, keys, or upgrades.
   */
  async purchaseProduct(
    productId: string,
    firebaseIdToken: string | null,
    onStateChange?: (state: BillingPurchaseState) => void
  ): Promise<PurchaseExecutionResult> {
    const product = getProductById(productId);
    if (!product) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        productId,
        verified: false,
        message: 'Unknown product ID.',
      };
    }

    const bridge = this.getNativeBridge();
    if (!bridge) {
      onStateChange?.('unavailable_web');
      return {
        state: 'unavailable_web',
        productId,
        verified: false,
        message:
          'Google Play Billing is only available in the signed Android Google Play build. Web preview cannot process real purchases.',
      };
    }

    if (!firebaseIdToken) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        productId,
        verified: false,
        message: 'Google Sign-In is required to verify purchases securely.',
      };
    }

    try {
      onStateChange?.('purchasing');
      const flowResult = await bridge.launchPurchaseFlow(productId);

      if (flowResult.status === 'cancelled') {
        onStateChange?.('cancelled');
        return {
          state: 'cancelled',
          productId,
          verified: false,
          message: 'Purchase cancelled.',
        };
      }

      if (flowResult.status === 'pending') {
        onStateChange?.('pending');
        return {
          state: 'pending',
          productId,
          verified: false,
          purchaseToken: flowResult.purchaseToken,
          orderId: flowResult.orderId,
          message:
            'Payment is pending confirmation from Google Play. Your items will unlock once confirmed.',
        };
      }

      if (flowResult.status !== 'purchased' || !flowResult.purchaseToken) {
        onStateChange?.('failed');
        return {
          state: 'failed',
          productId,
          verified: false,
          message: flowResult.error || 'Google Play purchase failed.',
        };
      }

      // Mandatory server-side verification before granting entitlement or currency
      onStateChange?.('verifying');
      const verifyResp = await fetch('/api/billing/verify-purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${firebaseIdToken}`,
        },
        body: JSON.stringify({
          productId,
          purchaseToken: flowResult.purchaseToken,
          orderId: flowResult.orderId,
          productType: product.productType,
        }),
      });

      const verifyData = (await verifyResp.json().catch(() => ({}))) as {
        verified?: boolean;
        reason?: string;
        error?: string;
      };

      if (!verifyResp.ok || !verifyData.verified) {
        onStateChange?.('failed');
        return {
          state: 'failed',
          productId,
          verified: false,
          purchaseToken: flowResult.purchaseToken,
          message:
            verifyData.reason ||
            verifyData.error ||
            'Purchase could not be verified with Google Play backend.',
        };
      }

      // Acknowledge or consume via Google Play Billing after verified grant
      await bridge.acknowledgeOrConsume(
        productId,
        flowResult.purchaseToken,
        product.productType === 'inapp_consumable'
      );

      onStateChange?.('granted');
      return {
        state: 'granted',
        productId,
        verified: true,
        purchaseToken: flowResult.purchaseToken,
        orderId: flowResult.orderId,
      };
    } catch (err) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        productId,
        verified: false,
        message: err instanceof Error ? err.message : 'Billing error',
      };
    }
  }

  async restorePurchases(
    firebaseIdToken: string | null,
    onStateChange?: (state: BillingPurchaseState) => void
  ): Promise<RestorePurchasesResult> {
    const bridge = this.getNativeBridge();
    if (!bridge) {
      onStateChange?.('unavailable_web');
      return {
        state: 'unavailable_web',
        restoredProducts: [],
        message:
          'Purchase restoration connects to Google Play Billing inside the Android app.',
      };
    }

    if (!firebaseIdToken) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        restoredProducts: [],
        message: 'Sign in with Google to restore previous purchases.',
      };
    }

    try {
      onStateChange?.('querying');
      const owned = await bridge.queryOwnedPurchases();
      const restored: Array<{ productId: string; purchaseToken: string }> = [];

      onStateChange?.('verifying');
      for (const item of owned) {
        const product = getProductById(item.productId);
        if (!product || product.productType !== 'inapp_non_consumable') continue;
        const resp = await fetch('/api/billing/verify-purchase', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${firebaseIdToken}`,
          },
          body: JSON.stringify({
            productId: item.productId,
            purchaseToken: item.purchaseToken,
            orderId: item.orderId,
            productType: product.productType,
            isRestore: true,
          }),
        });
        const data = (await resp.json().catch(() => ({}))) as { verified?: boolean };
        if (resp.ok && data.verified) {
          restored.push({ productId: item.productId, purchaseToken: item.purchaseToken });
        }
      }

      onStateChange?.('ready');
      return {
        state: 'ready',
        restoredProducts: restored,
      };
    } catch (err) {
      onStateChange?.('failed');
      return {
        state: 'failed',
        restoredProducts: [],
        message: err instanceof Error ? err.message : 'Restore purchases failed',
      };
    }
  }
}

export const billingService = new GooglePlayBillingAdapter();
