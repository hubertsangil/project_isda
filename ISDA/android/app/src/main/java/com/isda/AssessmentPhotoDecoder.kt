package com.isda

import android.graphics.ColorSpace
import android.graphics.ImageDecoder
import android.graphics.Rect
import android.os.Build
import android.util.Base64
import androidx.annotation.RequiresApi
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableMap
import com.facebook.react.uimanager.ViewManager
import java.io.File
import java.util.concurrent.Executors

class AssessmentPhotoDecoder(context: ReactApplicationContext) :
  ReactContextBaseJavaModule(context) {
  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "AssessmentPhotoDecoder"

  @ReactMethod
  fun decodeRegion(path: String, region: ReadableMap, promise: Promise) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
      promise.reject("PHOTO_DECODER_UNAVAILABLE", "Photo analysis requires Android 9 or later")
      return
    }
    val bounds = try {
      readBounds(region)
    } catch (error: Exception) {
      promise.reject("INVALID_PHOTO_REGION", "Invalid photo region", error)
      return
    }
    try {
      executor.execute {
        try {
          val captureRoot = File(reactApplicationContext.filesDir, "captures").canonicalFile
          val photo = File(path.removePrefix("file://")).canonicalFile
          require(photo.path.startsWith(captureRoot.path + File.separator) && photo.isFile) {
            "Capture photo is unavailable"
          }
          promise.resolve(decode(photo, bounds))
        } catch (error: Exception) {
          promise.reject("PHOTO_DECODE_FAILED", error.message, error)
        }
      }
    } catch (error: Exception) {
      promise.reject("PHOTO_DECODER_UNAVAILABLE", "Photo analysis is unavailable", error)
    }
  }

  private data class Bounds(val imageWidth: Int, val imageHeight: Int, val crop: Rect)

  private fun readBounds(region: ReadableMap): Bounds {
    val imageWidth = region.getInt("imageWidth")
    val imageHeight = region.getInt("imageHeight")
    val x = region.getInt("x")
    val y = region.getInt("y")
    val width = region.getInt("width")
    val height = region.getInt("height")
    require(imageWidth > 0 && imageHeight > 0 && imageWidth.toLong() * imageHeight <= 64_000_000)
    require(x >= 0 && y >= 0 && width > 0 && height > 0)
    require(width <= imageWidth - x && height <= imageHeight - y)
    require(width.toLong() * height <= 4_000_000)
    return Bounds(imageWidth, imageHeight, Rect(x, y, x + width, y + height))
  }

  @RequiresApi(Build.VERSION_CODES.P)
  private fun decode(photo: File, bounds: Bounds) = Arguments.createMap().apply {
    val bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(photo)) { decoder, info, _ ->
      require(info.size.width == bounds.imageWidth && info.size.height == bounds.imageHeight) {
        "Decoded photo dimensions do not match the capture orientation"
      }
      decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
      decoder.setTargetColorSpace(ColorSpace.get(ColorSpace.Named.SRGB))
      decoder.setCrop(bounds.crop)
    }
    try {
      require(bitmap.colorSpace?.isSrgb == true) { "Could not convert the photo to sRGB" }
      val width = bitmap.width
      val height = bitmap.height
      val row = IntArray(width)
      val rgba = ByteArray(width * height * 4)
      var offset = 0
      for (y in 0 until height) {
        bitmap.getPixels(row, 0, width, 0, y, width, 1)
        for (pixel in row) {
          rgba[offset++] = (pixel ushr 16).toByte()
          rgba[offset++] = (pixel ushr 8).toByte()
          rgba[offset++] = pixel.toByte()
          rgba[offset++] = (pixel ushr 24).toByte()
        }
      }
      putInt("width", width)
      putInt("height", height)
      putString("rgbaBase64", Base64.encodeToString(rgba, Base64.NO_WRAP))
    } finally {
      bitmap.recycle()
    }
  }

  override fun invalidate() {
    executor.shutdownNow()
    super.invalidate()
  }
}

class AssessmentPhotoDecoderPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
    listOf(AssessmentPhotoDecoder(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
