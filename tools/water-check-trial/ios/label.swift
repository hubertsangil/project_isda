// Labels every prepared photo with Apple Vision. Run on a Mac:
//   swift ios/label.swift work/prepared work/ios.csv
// It also writes every label Vision knows next to the CSV, as ios_labels.txt.

import CryptoKit
import Foundation
import ImageIO
import Vision

guard CommandLine.arguments.count == 3 else {
  fatalError("Usage: swift label.swift <prepared folder> <output.csv>")
}
let folder = URL(fileURLWithPath: CommandLine.arguments[1])
let output = URL(fileURLWithPath: CommandLine.arguments[2])

let known = try VNClassifyImageRequest().supportedIdentifiers().sorted()
try known.joined(separator: "\n").write(
  to: output.deletingLastPathComponent().appendingPathComponent("ios_labels.txt"),
  atomically: true, encoding: .utf8)

let files = try FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)
  .filter { $0.pathExtension == "jpg" }
  .sorted { $0.lastPathComponent < $1.lastPathComponent }

var csv = "file,label,confidence,precise,ms,sha256\n"
for file in files {
  // Read once, so the hash is of the very bytes Vision sees. score.py checks it.
  let bytes = try Data(contentsOf: file)
  let sha256 = SHA256.hash(data: bytes).map { String(format: "%02x", $0) }.joined()
  guard let source = CGImageSourceCreateWithData(bytes as CFData, nil),
    let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
  else { fatalError("Cannot read \(file.lastPathComponent)") }
  let request = VNClassifyImageRequest()
  let start = Date()
  try VNImageRequestHandler(cgImage: image, options: [:]).perform([request])
  let ms = Int(Date().timeIntervalSince(start) * 1000)
  let labels = (request.results ?? []).filter { $0.confidence >= 0.1 }
  // Always one row, so "no labels" differs from "not run".
  if labels.isEmpty { csv += "\(file.lastPathComponent),,0,0,\(ms),\(sha256)\n" }
  for label in labels {
    // Apple's high-precision filter, from its image classification sample.
    let precise = label.hasMinimumRecall(0.01, forPrecision: 0.9) ? 1 : 0
    let confidence = String(format: "%.4f", label.confidence)
    csv += "\(file.lastPathComponent),\(label.identifier),\(confidence),\(precise),\(ms),\(sha256)\n"
  }
}
try csv.write(to: output, atomically: true, encoding: .utf8)
print("Labelled \(files.count) images; Vision knows \(known.count) labels.")
