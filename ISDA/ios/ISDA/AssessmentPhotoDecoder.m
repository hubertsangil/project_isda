#import <Foundation/Foundation.h>
#import <CoreGraphics/CoreGraphics.h>
#import <ImageIO/ImageIO.h>
#import <React/RCTBridgeModule.h>

/**
 * Native iOS photo-region decoder for Project ISDA (#91).
 *
 * Mirrors Android's AssessmentPhotoDecoder.kt:
 *  - Validates image/crop bounds (<= 64 MP image, <= 4 MP crop, in-bounds rect).
 *  - Enforces path jail inside <DocumentDirectory>/captures/.
 *  - Applies EXIF orientation, verifies oriented dimensions match (imageWidth, imageHeight),
 *    crops (x, y, width, height) into an sRGB RGBA8 buffer on a background queue, and
 *    returns { width, height, rgbaBase64 }.
 */
@interface AssessmentPhotoDecoder : NSObject <RCTBridgeModule>
@end

@implementation AssessmentPhotoDecoder {
  dispatch_queue_t _decodeQueue;
}

RCT_EXPORT_MODULE(AssessmentPhotoDecoder);

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

- (instancetype)init {
  if ((self = [super init])) {
    _decodeQueue = dispatch_queue_create("com.isda.AssessmentPhotoDecoder", DISPATCH_QUEUE_SERIAL);
  }
  return self;
}

/**
 * Returns the affine transform that maps raw CGImage pixel coordinates (with CoreGraphics
 * bottom-left origin) into EXIF-oriented coordinates of size (orientedW, orientedH).
 */
static CGAffineTransform OrientationTransform(CGImagePropertyOrientation orientation,
                                              size_t rawW,
                                              size_t rawH) {
  CGFloat w = (CGFloat)rawW;
  CGFloat h = (CGFloat)rawH;
  switch (orientation) {
    case kCGImagePropertyOrientationUp:
      return CGAffineTransformIdentity;
    case kCGImagePropertyOrientationUpMirrored:
      return CGAffineTransformMake(-1, 0, 0, 1, w, 0);
    case kCGImagePropertyOrientationDown:
      return CGAffineTransformMake(-1, 0, 0, -1, w, h);
    case kCGImagePropertyOrientationDownMirrored:
      return CGAffineTransformMake(1, 0, 0, -1, 0, h);
    case kCGImagePropertyOrientationLeftMirrored:
      return CGAffineTransformMake(0, -1, -1, 0, h, w);
    case kCGImagePropertyOrientationRight:
      // 90 deg CW: raw (0,0) bottom-left -> oriented (0,0) bottom-left after rotate -90 + translate
      return CGAffineTransformMake(0, -1, 1, 0, 0, w);
    case kCGImagePropertyOrientationRightMirrored:
      return CGAffineTransformMake(0, 1, 1, 0, 0, 0);
    case kCGImagePropertyOrientationLeft:
      // 90 deg CCW
      return CGAffineTransformMake(0, 1, -1, 0, h, 0);
    default:
      return CGAffineTransformIdentity;
  }
}

RCT_EXPORT_METHOD(decodeRegion:(NSString *)path
                  region:(NSDictionary *)region
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  NSNumber *imageWidthNum = region[@"imageWidth"];
  NSNumber *imageHeightNum = region[@"imageHeight"];
  NSNumber *xNum = region[@"x"];
  NSNumber *yNum = region[@"y"];
  NSNumber *widthNum = region[@"width"];
  NSNumber *heightNum = region[@"height"];

  if (![imageWidthNum isKindOfClass:[NSNumber class]] ||
      ![imageHeightNum isKindOfClass:[NSNumber class]] ||
      ![xNum isKindOfClass:[NSNumber class]] ||
      ![yNum isKindOfClass:[NSNumber class]] ||
      ![widthNum isKindOfClass:[NSNumber class]] ||
      ![heightNum isKindOfClass:[NSNumber class]]) {
    reject(@"INVALID_PHOTO_REGION", @"Invalid photo region", nil);
    return;
  }

  NSInteger imageWidth = imageWidthNum.integerValue;
  NSInteger imageHeight = imageHeightNum.integerValue;
  NSInteger x = xNum.integerValue;
  NSInteger y = yNum.integerValue;
  NSInteger width = widthNum.integerValue;
  NSInteger height = heightNum.integerValue;

  if (imageWidth <= 0 || imageHeight <= 0 ||
      (int64_t)imageWidth * (int64_t)imageHeight > 64000000LL ||
      x < 0 || y < 0 || width <= 0 || height <= 0 ||
      width > imageWidth - x || height > imageHeight - y ||
      (int64_t)width * (int64_t)height > 4000000LL) {
    reject(@"INVALID_PHOTO_REGION", @"Invalid photo region", nil);
    return;
  }

  dispatch_async(_decodeQueue, ^{
    @autoreleasepool {
      NSString *stripped = [path hasPrefix:@"file://"] ? [path substringFromIndex:7] : path;
      NSURL *docsUrl = [[[NSFileManager defaultManager] URLsForDirectory:NSDocumentDirectory
                                                               inDomains:NSUserDomainMask] firstObject];
      if (!docsUrl) {
        reject(@"PHOTO_DECODE_FAILED", @"Capture directory is unavailable", nil);
        return;
      }

      NSString *captureRoot = [[docsUrl URLByAppendingPathComponent:@"captures"]
                                URLByResolvingSymlinksInPath].path;
      NSString *resolvedPhoto = [[NSURL fileURLWithPath:stripped] URLByResolvingSymlinksInPath].path;
      NSString *rootPrefix = [captureRoot hasSuffix:@"/"] ? captureRoot : [captureRoot stringByAppendingString:@"/"];

      BOOL isDir = NO;
      BOOL exists = [[NSFileManager defaultManager] fileExistsAtPath:resolvedPhoto isDirectory:&isDir];
      if (![resolvedPhoto hasPrefix:rootPrefix] || !exists || isDir) {
        reject(@"PHOTO_DECODE_FAILED", @"Capture photo is unavailable", nil);
        return;
      }

      NSURL *fileUrl = [NSURL fileURLWithPath:resolvedPhoto];
      CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)fileUrl, NULL);
      if (!source) {
        reject(@"PHOTO_DECODE_FAILED", @"Could not open capture photo", nil);
        return;
      }

      CFDictionaryRef props = CGImageSourceCopyPropertiesAtIndex(source, 0, NULL);
      CGImagePropertyOrientation orientation = kCGImagePropertyOrientationUp;
      if (props) {
        NSNumber *orientNum = (__bridge NSNumber *)CFDictionaryGetValue(props, kCGImagePropertyOrientation);
        if ([orientNum isKindOfClass:[NSNumber class]]) {
          orientation = (CGImagePropertyOrientation)orientNum.unsignedIntValue;
        }
        CFRelease(props);
      }

      CGImageRef rawImage = CGImageSourceCreateImageAtIndex(source, 0, NULL);
      CFRelease(source);
      if (!rawImage) {
        reject(@"PHOTO_DECODE_FAILED", @"Could not decode capture photo", nil);
        return;
      }

      size_t rawW = CGImageGetWidth(rawImage);
      size_t rawH = CGImageGetHeight(rawImage);
      BOOL swapAxes = (orientation == kCGImagePropertyOrientationLeft ||
                       orientation == kCGImagePropertyOrientationRight ||
                       orientation == kCGImagePropertyOrientationLeftMirrored ||
                       orientation == kCGImagePropertyOrientationRightMirrored);
      size_t orientedW = swapAxes ? rawH : rawW;
      size_t orientedH = swapAxes ? rawW : rawH;

      if ((NSInteger)orientedW != imageWidth || (NSInteger)orientedH != imageHeight) {
        CGImageRelease(rawImage);
        reject(@"PHOTO_DECODE_FAILED",
               @"Decoded photo dimensions do not match the capture orientation",
               nil);
        return;
      }

      CGColorSpaceRef srgb = CGColorSpaceCreateWithName(kCGColorSpaceSRGB);
      if (!srgb) {
        CGImageRelease(rawImage);
        reject(@"PHOTO_DECODE_FAILED", @"Could not create sRGB color space", nil);
        return;
      }

      size_t bytesPerRow = (size_t)width * 4;
      size_t totalBytes = bytesPerRow * (size_t)height;
      NSMutableData *rgbaData = [NSMutableData dataWithLength:totalBytes];
      if (!rgbaData) {
        CGColorSpaceRelease(srgb);
        CGImageRelease(rawImage);
        reject(@"PHOTO_DECODE_FAILED", @"Could not allocate pixel buffer", nil);
        return;
      }

      CGBitmapInfo bitmapInfo = (CGBitmapInfo)kCGImageAlphaPremultipliedLast | kCGBitmapByteOrder32Big;
      CGContextRef ctx = CGBitmapContextCreate(rgbaData.mutableBytes,
                                               (size_t)width,
                                               (size_t)height,
                                               8,
                                               bytesPerRow,
                                               srgb,
                                               bitmapInfo);
      CGColorSpaceRelease(srgb);
      if (!ctx) {
        CGImageRelease(rawImage);
        reject(@"PHOTO_DECODE_FAILED", @"Could not create sRGB bitmap context", nil);
        return;
      }

      // Translate so oriented top-left crop (x, y, width, height) lands in the bitmap context.
      // CoreGraphics context origin is bottom-left, so top-left crop y maps to bottom-left:
      //   bottomY = orientedH - (y + height)
      CGFloat bottomY = (CGFloat)(orientedH - (size_t)(y + height));
      CGContextTranslateCTM(ctx, -(CGFloat)x, -bottomY);
      CGContextConcatCTM(ctx, OrientationTransform(orientation, rawW, rawH));
      CGContextDrawImage(ctx, CGRectMake(0, 0, (CGFloat)rawW, (CGFloat)rawH), rawImage);

      CGContextRelease(ctx);
      CGImageRelease(rawImage);

      NSString *base64 = [rgbaData base64EncodedStringWithOptions:0];
      resolve(@{
        @"width": @(width),
        @"height": @(height),
        @"rgbaBase64": base64,
      });
    }
  });
}

@end
