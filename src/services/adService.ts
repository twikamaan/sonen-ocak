// Ödüllü Reklam Servisi (Monetization Altyapısı)
// Şu an tarayıcıda 3 saniyelik simüle edilmiş bir ödüllü reklam ekranı gösterir.
// İleride Capacitor + @capacitor-community/admob bağlandığında sadece showRewardedAd() içi değiştirilecek.

export interface AdRequest {
  rewardLabel: string;
  durationSec?: number;
}

export interface AdState {
  open: boolean;
  rewardLabel: string;
  remainingSec: number;
  totalSec: number;
}

type Listener = (state: AdState | null) => void;

let currentState: AdState | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let resolver: ((res: { rewarded: boolean }) => void) | null = null;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((fn) => fn(currentState));
}

export const adService = {
  getState(): AdState | null {
    return currentState;
  },

  subscribe(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /**
   * Ödüllü reklam başlatır. Süre dolduğunda { rewarded: true } döner.
   * TODO (Android/Capacitor): AdMob.prepareRewardVideoAd / AdMob.showRewardVideoAd ile değiştir.
   */
  showRewardedAd({ rewardLabel, durationSec = 3 }: AdRequest): Promise<{ rewarded: boolean }> {
    if (currentState) return Promise.resolve({ rewarded: false });

    return new Promise((resolve) => {
      resolver = resolve;
      currentState = {
        open: true,
        rewardLabel,
        remainingSec: durationSec,
        totalSec: durationSec,
      };
      notify();

      timer = setInterval(() => {
        if (!currentState) return;
        const next = currentState.remainingSec - 1;
        if (next <= 0) {
          if (timer) clearInterval(timer);
          timer = null;
          currentState = null;
          notify();
          const done = resolver;
          resolver = null;
          done?.({ rewarded: true });
        } else {
          currentState = { ...currentState, remainingSec: next };
          notify();
        }
      }, 1000);
    });
  },

  cancelAd() {
    if (timer) clearInterval(timer);
    timer = null;
    currentState = null;
    notify();
    const done = resolver;
    resolver = null;
    done?.({ rewarded: false });
  },
};
