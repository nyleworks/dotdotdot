// Turns the packaging photos into site layers (macOS only, uses the Vision framework).
// usage: swift scripts/packaging.swift
//   reference/packaging-original/box-front.jpg → public/assets/box/box-{lid,back,front}.avif (lid above the hinge,
//     front wall below its top edge, back = the rest; the bun lands between back and front)
//   reference/packaging-original/cup.jpg       → public/assets/cup/cup-{body,lid}.avif (split at the lid's lower edge;
//     the body gets a drawn open mouth, hidden under the lid until it pops off)
// The split lines are fractions of the tight cut-out, measured on these exact photos: re-measure for new photos.
import Vision
import CoreImage
import ImageIO
import UniformTypeIdentifiers

func lift(_ path: String) -> CGImage {
  let h = VNImageRequestHandler(ciImage: CIImage(contentsOf: URL(fileURLWithPath: path))!)
  let r = VNGenerateForegroundInstanceMaskRequest()
  try! h.perform([r])
  let o = r.results!.first!
  let buf = try! o.generateMaskedImage(ofInstances: o.allInstances, from: h, croppedToInstancesExtent: true)
  let ci = CIImage(cvPixelBuffer: buf)
  return CIContext().createCGImage(ci, from: ci.extent)!
}

// draw `img` scaled to width `w`, keeping only the region `keep` (fractions, top-left origin; nil = all)
func layer(_ img: CGImage, _ w: Int, keep: [CGRect]?) -> CGImage {
  let h = Int((Double(img.height) * Double(w) / Double(img.width)).rounded())
  let g = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  g.interpolationQuality = .high
  if let keep {
    // CG origin is bottom-left: flip the top-left fractions
    g.clip(to: keep.map { CGRect(x: $0.minX * Double(w), y: (1 - $0.maxY) * Double(h), width: $0.width * Double(w), height: $0.height * Double(h)) })
  }
  g.draw(img, in: CGRect(x: 0, y: 0, width: w, height: h))
  return g.makeImage()!
}

func save(_ img: CGImage, _ path: String) {
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, "public.avif" as CFString, 1, nil)!
  CGImageDestinationAddImage(d, img, [kCGImageDestinationLossyCompressionQuality: 0.62] as CFDictionary)
  if !CGImageDestinationFinalize(d) { fatalError("write failed \(path)") }
  print(path, img.width, img.height)
}

let box = lift("reference/packaging-original/box-front.jpg")
let hinge = 0.523, lidL = 0.138, lidR = 0.862, wallTop = 0.750 // measured on the 1032×1165 cut-out
save(layer(box, 880, keep: [CGRect(x: lidL, y: 0, width: lidR - lidL, height: hinge)]), "public/assets/box/box-lid.avif")
save(layer(box, 880, keep: [CGRect(x: 0, y: 0, width: lidL, height: wallTop),
                            CGRect(x: lidR, y: 0, width: 1 - lidR, height: wallTop),
                            CGRect(x: lidL, y: hinge, width: lidR - lidL, height: wallTop - hinge)]), "public/assets/box/box-back.avif")
save(layer(box, 880, keep: [CGRect(x: 0, y: wallTop, width: 1, height: 1 - wallTop)]), "public/assets/box/box-front.avif")

// cup: the lid's lower edge is the front half of an ellipse (measured on the 932×1368 cut-out)
let cup = lift("reference/packaging-original/cup.jpg")
let cw = 600, ch = Int((Double(cup.height) * Double(cw) / Double(cup.width)).rounded())
let k = Double(cw) / Double(cup.width)
let rim = CGRect(x: (465 - 405) * k, y: Double(ch) - (383 + 64) * k, width: 810 * k, height: 128 * k) // CG coords (bottom-left)
let rimMidY = rim.midY
func canvas() -> CGContext {
  let g = CGContext(data: nil, width: cw, height: ch, bitsPerComponent: 8, bytesPerRow: 0,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  g.interpolationQuality = .high
  return g
}
let full = CGRect(x: 0, y: 0, width: cw, height: ch)
// body: below the rim line, minus the ellipse, then a drawn open mouth
let body = canvas()
body.saveGState()
body.clip(to: CGRect(x: 0, y: 0, width: Double(cw), height: rimMidY))
body.addRect(full); body.addEllipse(in: rim); body.clip(using: .evenOdd)
body.draw(cup, in: full)
body.restoreGState()
body.setFillColor(CGColor(srgbRed: 0.94, green: 0.93, blue: 0.91, alpha: 1)); body.fillEllipse(in: rim)
body.setStrokeColor(CGColor(srgbRed: 0.78, green: 0.76, blue: 0.73, alpha: 1)); body.setLineWidth(1.5); body.strokeEllipse(in: rim.insetBy(dx: 0.75, dy: 0.75))
let inner = rim.insetBy(dx: rim.width * 0.035, dy: rim.height * 0.16).offsetBy(dx: 0, dy: -rim.height * 0.04)
body.saveGState(); body.addEllipse(in: inner); body.clip()
body.drawLinearGradient(CGGradient(colorsSpace: nil, colors: [CGColor(srgbRed: 0.16, green: 0.10, blue: 0.08, alpha: 1),
                                                               CGColor(srgbRed: 0.33, green: 0.21, blue: 0.15, alpha: 1)] as CFArray, locations: [0, 1])!,
                        start: CGPoint(x: inner.midX, y: inner.maxY), end: CGPoint(x: inner.midX, y: inner.minY), options: [])
body.restoreGState()
save(body.makeImage()!, "public/assets/cup/cup-body.avif")
// lid: above the rim line, plus the ellipse's lower half
let lid = canvas()
lid.saveGState(); lid.clip(to: CGRect(x: 0, y: rimMidY - 1, width: Double(cw), height: Double(ch) - rimMidY + 1)); lid.draw(cup, in: full); lid.restoreGState()
lid.saveGState(); lid.clip(to: CGRect(x: 0, y: 0, width: Double(cw), height: rimMidY)); lid.addEllipse(in: rim); lid.clip(); lid.draw(cup, in: full); lid.restoreGState()
save(lid.makeImage()!, "public/assets/cup/cup-lid.avif")
