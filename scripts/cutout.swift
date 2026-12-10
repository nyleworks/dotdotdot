// Turns a bun photo on a plain background into a site-ready cut-out (macOS only, uses the Vision framework).
// usage: swift scripts/cutout.swift reference/buns-original/1-milk-bun.jpg public/assets/buns/milk-bun/whole.avif [preview.png]
// Lifts the subject off its background (Vision), fits it on a 960x768 (5:4) transparent canvas
// with a soft baked shadow underneath, and writes AVIF (+ optional PNG preview).
import Vision
import CoreImage
import ImageIO
import AppKit
import UniformTypeIdentifiers

let a = CommandLine.arguments
let src = CIImage(contentsOf: URL(fileURLWithPath: a[1]))!
let handler = VNImageRequestHandler(ciImage: src)
let req = VNGenerateForegroundInstanceMaskRequest()
try handler.perform([req])
guard let obs = req.results?.first else { fatalError("no subject found") }
let buf = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: handler, croppedToInstancesExtent: true)
let ctx = CIContext()
let cut = ctx.createCGImage(CIImage(cvPixelBuffer: buf), from: CIImage(cvPixelBuffer: buf).extent)!

let W = 960, H = 768
let cs = CGColorSpace(name: CGColorSpace.sRGB)!
let g = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: cs,
                  bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
g.interpolationQuality = .high

// fit: at most 90% wide / 74% tall, bottom of the bun at 84% of the canvas (CG origin is bottom-left)
let cw = CGFloat(cut.width), ch = CGFloat(cut.height)
let s = min(CGFloat(W) * 0.90 / cw, CGFloat(H) * 0.74 / ch)
let bw = cw * s, bh = ch * s
let bx = (CGFloat(W) - bw) / 2, by = CGFloat(H) * 0.16

// shadow: draw an ellipse far off-canvas and keep only its blurred shadow
let sw = bw * 0.78, sh = max(bw * 0.07, 18)
g.saveGState()
g.setShadow(offset: CGSize(width: 0, height: 10000), blur: 28,
            color: CGColor(srgbRed: 59/255, green: 42/255, blue: 34/255, alpha: 0.42))
g.setFillColor(CGColor(gray: 0, alpha: 1))
g.fillEllipse(in: CGRect(x: (CGFloat(W) - sw) / 2, y: by - sh * 0.55 - 10000, width: sw, height: sh))
g.restoreGState()

g.draw(cut, in: CGRect(x: bx, y: by, width: bw, height: bh))
let out = g.makeImage()!

func write(_ img: CGImage, _ path: String, _ type: UTType, _ q: Double) {
  let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: path) as CFURL, type.identifier as CFString, 1, nil)!
  CGImageDestinationAddImage(d, img, [kCGImageDestinationLossyCompressionQuality: q] as CFDictionary)
  if !CGImageDestinationFinalize(d) { fatalError("write failed \(path)") }
}
write(out, a[2], UTType("public.avif")!, 0.62)
if a.count > 3 { write(out, a[3], .png, 1) }
print("ok", a[2], Int(bw), Int(bh))
