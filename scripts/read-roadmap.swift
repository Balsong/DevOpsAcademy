import Foundation
import PDFKit

let source = URL(fileURLWithPath: CommandLine.arguments[1])
guard let document = PDFDocument(url: source) else { fatalError("Cannot open PDF") }
print("Pages: \(document.pageCount)")
for index in 0..<document.pageCount {
    guard let page = document.page(at: index) else { continue }
    print("\n--- Page \(index+1), bounds: \(page.bounds(for: .mediaBox)) ---\n")
    let text = page.string ?? "[No text layer]"
    if CommandLine.arguments.count > 2 {
        try text.write(toFile: CommandLine.arguments[2], atomically: true, encoding: .utf8)
        print("Extracted \(text.count) characters")
    } else {
        print(text)
    }
}
