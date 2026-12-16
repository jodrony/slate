import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

interface SlateHapticsNative {
  tick(): Promise<void>;
  click(): Promise<void>;
  heavy(): Promise<void>;
  success(): Promise<void>;
  warning(): Promise<void>;
}

const SlateHaptics = registerPlugin<SlateHapticsNative>('SlateHaptics');

class SlateHapticManager {
  private enabled = true;

  setEnabled(value: boolean): void {
    this.enabled = value;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async tick(): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await SlateHaptics.tick();
    } catch {
      try {
        await Haptics.selectionChanged();
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  async click(): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await SlateHaptics.click();
    } catch {
      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  async heavy(): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await SlateHaptics.heavy();
    } catch {
      try {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  async success(): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await SlateHaptics.success();
    } catch {
      try {
        await Haptics.notification({ type: NotificationType.Success });
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  async warning(): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await SlateHaptics.warning();
    } catch {
      try {
        await Haptics.notification({ type: NotificationType.Warning });
      } catch {
        // Ignore on unsupported devices
      }
    }
  }
}

export const HapticManager = new SlateHapticManager();

export async function triggerLightImpact(): Promise<void> {
  await HapticManager.click();
}

export async function triggerSuccessHaptic(): Promise<void> {
  await HapticManager.success();
}

export async function configureStatusBar(theme: 'dark' | 'light'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({
      style: theme === 'dark' ? Style.Dark : Style.Light,
    });
  } catch {
    // Ignore StatusBar errors on unsupported webviews
  }
}
