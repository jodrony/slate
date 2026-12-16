package com.jodrony.slate

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "SlateHaptics")
class SlateHapticsPlugin : Plugin() {

    private fun getVibrator(): Vibrator? {
        val ctx = context ?: return null
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = ctx.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            ctx.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    private fun vibrate(effect: VibrationEffect) {
        val vibrator = getVibrator() ?: return
        if (!vibrator.hasVibrator()) return
        vibrator.vibrate(effect)
    }

    private fun performViewHaptic(constant: Int): Boolean {
        val webView = bridge?.webView ?: return false
        var performed = false
        webView.post {
            webView.performHapticFeedback(constant)
        }
        performed = true
        return performed
    }

    @PluginMethod
    fun navTick(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_LOW_TICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_LOW_TICK, 0.45f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE -> {
                    performViewHaptic(HapticFeedbackConstants.SEGMENT_TICK)
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(6L, 65))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun habitCheck(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_CLICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.78f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE -> {
                    performViewHaptic(HapticFeedbackConstants.TOGGLE_ON)
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(12L, 145))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun uncheck(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_LOW_TICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_LOW_TICK, 0.35f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE -> {
                    performViewHaptic(HapticFeedbackConstants.TOGGLE_OFF)
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(7L, 75))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun stepUp(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_TICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_TICK, 0.65f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(10L, 130))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun stepDown(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_TICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_TICK, 0.40f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(8L, 85))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun taskDone(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_THUD,
                        VibrationEffect.Composition.PRIMITIVE_CLICK
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_THUD, 0.60f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.85f, 18)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK))
                }
                else -> {
                    vibrate(
                        VibrationEffect.createWaveform(
                            longArrayOf(0L, 10L, 18L, 14L),
                            intArrayOf(0, 140, 0, 200),
                            -1
                        )
                    )
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun quotaAdd(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_TICK,
                        VibrationEffect.Composition.PRIMITIVE_CLICK
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_TICK, 0.55f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.75f, 32)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK))
                }
                else -> {
                    vibrate(
                        VibrationEffect.createWaveform(
                            longArrayOf(0L, 9L, 32L, 12L),
                            intArrayOf(0, 120, 0, 180),
                            -1
                        )
                    )
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun sheetOpen(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_QUICK_RISE) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_RISE, 0.48f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R -> {
                    performViewHaptic(HapticFeedbackConstants.GESTURE_START)
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(10L, 90))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun complete100(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_LOW_TICK,
                        VibrationEffect.Composition.PRIMITIVE_CLICK,
                        VibrationEffect.Composition.PRIMITIVE_QUICK_RISE
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_LOW_TICK, 0.45f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.72f, 38)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_RISE, 0.92f, 48)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_TICK,
                        VibrationEffect.Composition.PRIMITIVE_CLICK,
                        VibrationEffect.Composition.PRIMITIVE_QUICK_RISE
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_TICK, 0.55f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.75f, 38)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_RISE, 0.92f, 48)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK))
                }
                else -> {
                    vibrate(
                        VibrationEffect.createWaveform(
                            longArrayOf(0L, 10L, 38L, 12L, 48L, 16L),
                            intArrayOf(0, 100, 0, 160, 0, 220),
                            -1
                        )
                    )
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun holdTick(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_LOW_TICK) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_LOW_TICK, 0.35f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(6L, 60))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun confirmHeavy(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_THUD) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_THUD, 1.0f)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
                    vibrate(VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK))
                }
                else -> {
                    vibrate(VibrationEffect.createOneShot(18L, 230))
                }
            }
        }
        call.resolve()
    }

    @PluginMethod
    fun reject(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            when {
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_QUICK_FALL,
                        VibrationEffect.Composition.PRIMITIVE_LOW_TICK
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_FALL, 0.65f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_LOW_TICK, 0.45f, 28)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                    vibrator.areAllPrimitivesSupported(
                        VibrationEffect.Composition.PRIMITIVE_QUICK_FALL,
                        VibrationEffect.Composition.PRIMITIVE_TICK
                    ) -> {
                    vibrate(
                        VibrationEffect.startComposition()
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_FALL, 0.65f)
                            .addPrimitive(VibrationEffect.Composition.PRIMITIVE_TICK, 0.45f, 28)
                            .compose()
                    )
                }
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R -> {
                    performViewHaptic(HapticFeedbackConstants.REJECT)
                }
                else -> {
                    vibrate(
                        VibrationEffect.createWaveform(
                            longArrayOf(0L, 12L, 28L, 8L),
                            intArrayOf(0, 170, 0, 100),
                            -1
                        )
                    )
                }
            }
        }
        call.resolve()
    }
}
