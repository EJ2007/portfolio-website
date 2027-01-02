// encode <frames folder> <out.mp4> <hevc|h264> <width> <height> <quality, 0 to 1> <every nth frame>
import AVFoundation
import CoreImage
import VideoToolbox

let a = CommandLine.arguments
let (dir, out, kind) = (a[1], URL(fileURLWithPath: a[2]), a[3])
let (w, h, nth) = (Int(a[4])!, Int(a[5])!, Int(a[7])!); let q = Double(a[6])!
let names = try FileManager.default.contentsOfDirectory(atPath: dir).filter { $0.hasSuffix(".jpg") }.sorted()
let frames = stride(from: 0, to: names.count, by: nth).map { names[$0] }
let fps = Int32(60 / nth)
try? FileManager.default.removeItem(at: out)
let writer = try AVAssetWriter(outputURL: out, fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
var props: [String: Any] = [
  AVVideoQualityKey: q,
  AVVideoExpectedSourceFrameRateKey: fps,
  AVVideoMaxKeyFrameIntervalDurationKey: 2,
  AVVideoAllowFrameReorderingKey: true,
  AVVideoProfileLevelKey: kind == "hevc" ? kVTProfileLevel_HEVC_Main_AutoLevel as String : AVVideoProfileLevelH264HighAutoLevel,
]
if kind == "h264" { props[AVVideoH264EntropyModeKey] = AVVideoH264EntropyModeCABAC }
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: kind == "hevc" ? AVVideoCodecType.hevc : .h264,
  AVVideoWidthKey: w, AVVideoHeightKey: h,
  AVVideoColorPropertiesKey: [
    AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
    AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
    AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
  ],
  AVVideoCompressionPropertiesKey: props,
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String: w, kCVPixelBufferHeightKey as String: h,
  kCVPixelBufferIOSurfacePropertiesKey as String: [:],
])
writer.add(input)
guard writer.startWriting() else { fatalError("\(writer.error!)") }
writer.startSession(atSourceTime: .zero)
// The pictures are handed over as they are, without a colour conversion.
let ctx = CIContext(options: [.workingColorSpace: NSNull(), .outputColorSpace: NSNull()])
for (i, name) in frames.enumerated() {
  autoreleasepool {
    while !input.isReadyForMoreMediaData { usleep(2000) }
    var pb: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &pb)
    var img = CIImage(contentsOf: URL(fileURLWithPath: dir + "/" + name), options: [.colorSpace: NSNull()])!
    if Int(img.extent.width) != w {
      img = img.applyingFilter("CILanczosScaleTransform", parameters: [kCIInputScaleKey: Double(h) / img.extent.height])
    }
    ctx.render(img, to: pb!, bounds: CGRect(x: 0, y: 0, width: w, height: h), colorSpace: nil)
    if !adaptor.append(pb!, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: fps)) { fatalError("\(writer.error!)") }
  }
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { fatalError("\(writer.error!)") }
print(frames.count, "frames", Double(frames.count) / Double(fps), "s")
