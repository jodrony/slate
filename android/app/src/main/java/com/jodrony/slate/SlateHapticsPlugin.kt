package com.jodrony.slate

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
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

    private fun vibrateEffect(effect: VibrationEffect) {
        val vibrator = getVibrator() ?: return
        if (!vibrator.hasVibrator()) return
        vibrator.vibrate(effect)
    }

    @PluginMethod
    fun tick(call: PluginCall) {
        val effect = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK)
        } else {
            VibrationEffect.createOneShot(12L, 80)
        }
        vibrateEffect(effect)
        call.resolve()
    }

    @PluginMethod
    fun click(call: PluginCall) {
        val effect = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK)
        } else {
            VibrationEffect.createOneShot(18L, 140)
        }
        vibrateEffect(effect)
        call.resolve()
    }

    @PluginMethod
    fun heavy(call: PluginCall) {
        val effect = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK)
        } else {
            VibrationEffect.createOneShot(28L, 220)
        }
        vibrateEffect(effect)
        call.resolve()
    }

    @PluginMethod
    fun success(call: PluginCall) {
        val vibrator = getVibrator()
        if (vibrator != null && vibrator.hasVibrator()) {
            val effect = if (
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.R &&
                vibrator.areAllPrimitivesSupported(
                    VibrationEffect.Composition.PRIMITIVE_CLICK,
                    VibrationEffect.Composition.PRIMITIVE_QUICK_RISE
                )
            ) {
                VibrationEffect.startComposition()
                    .addPrimitive(VibrationEffect.Composition.PRIMITIVE_CLICK, 0.7f)
                    .addPrimitive(VibrationEffect.Composition.PRIMITIVE_QUICK_RISE, 0.9f, 45)
                    .compose()
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK)
            } else {
                VibrationEffect.createWaveform(
                    longArrayOf(0L, 16L, 45L, 24L),
                    intArrayOf(0, 140, 0, 210),
                    -1
                )
            }
            vibrator.vibrate(effect)
        }
        call.resolve()
    }

    @PluginMethod
    fun warning(call: PluginCall) {
        val effect = VibrationEffect.createWaveform(
            longArrayOf(0L, 20L, 40L, 20L),
            intArrayOf(0, 180, 0, 180),
            -1
        )
        vibrateEffect(effect)
        call.resolve()
    }
}
