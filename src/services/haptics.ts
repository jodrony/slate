import { Capacitor, registerPlugin } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

interface SlateHapticsNative {
  navTick(): Promise<void>;
  habitCheck(): Promise<void>;
  uncheck(): Promise<void>;
  stepUp(): Promise<void>;
  stepDown(): Promise<void>;
  taskDone(): Promise<void>;
  quotaAdd(): Promise<void>;
  sheetOpen(): Promise<void>;
  complete100(): Promise<void>;
  holdTick(): Promise<void>;
  confirmHeavy(): Promise<void>;
  reject(): Promise<void>;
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

  private async run(
    nativeFn: () => Promise<void>,
    fallbackFn: () => Promise<void>
  ): Promise<void> {
    if (!this.enabled || !Capacitor.isNativePlatform()) return;
    try {
      await nativeFn();
    } catch {
      try {
        await fallbackFn();
      } catch {
        // Ignore on unsupported devices
      }
    }
  }

  navTick(): Promise<void> {
    return this.run(
      () => SlateHaptics.navTick(),
      () => Haptics.selectionChanged()
    );
  }

  habitCheck(): Promise<void> {
    return this.run(
      () => SlateHaptics.habitCheck(),
      () => Haptics.impact({ style: ImpactStyle.Light })
    );
  }

  uncheck(): Promise<void> {
    return this.run(
      () => SlateHaptics.uncheck(),
      () => Haptics.selectionChanged()
    );
  }

  stepUp(): Promise<void> {
    return this.run(
      () => SlateHaptics.stepUp(),
      () => Haptics.impact({ style: ImpactStyle.Light })
    );
  }

  stepDown(): Promise<void> {
    return this.run(
      () => SlateHaptics.stepDown(),
      () => Haptics.selectionChanged()
    );
  }

  taskDone(): Promise<void> {
    return this.run(
      () => SlateHaptics.taskDone(),
      () => Haptics.impact({ style: ImpactStyle.Medium })
    );
  }

  quotaAdd(): Promise<void> {
    return this.run(
      () => SlateHaptics.quotaAdd(),
      () => Haptics.impact({ style: ImpactStyle.Light })
    );
  }

  sheetOpen(): Promise<void> {
    return this.run(
      () => SlateHaptics.sheetOpen(),
      () => Haptics.impact({ style: ImpactStyle.Light })
    );
  }

  complete100(): Promise<void> {
    return this.run(
      () => SlateHaptics.complete100(),
      () => Haptics.notification({ type: NotificationType.Success })
    );
  }

  holdTick(): Promise<void> {
    return this.run(
      () => SlateHaptics.holdTick(),
      () => Haptics.selectionChanged()
    );
  }

  confirmHeavy(): Promise<void> {
    return this.run(
      () => SlateHaptics.confirmHeavy(),
      () => Haptics.impact({ style: ImpactStyle.Heavy })
    );
  }

  reject(): Promise<void> {
    return this.run(
      () => SlateHaptics.reject(),
      () => Haptics.notification({ type: NotificationType.Warning })
    );
  }
}

export const HapticManager = new SlateHapticManager();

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
