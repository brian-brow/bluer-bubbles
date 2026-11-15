// swift-tools-version: 5.9

import PackageDescription

let package = Package(
    name: "BluerBubblesMac",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(
            name: "bluer-bubbles-mac",
            targets: ["BluerBubblesMac"]
        )
    ],
    dependencies: [
        .package(
            url: "https://github.com/hummingbird-project/hummingbird.git",
            from: "2.0.0"
        )
    ],
    targets: [
        .executableTarget(
            name: "BluerBubblesMac",
            dependencies: [
                .product(name: "Hummingbird", package: "hummingbird")
            ],
            exclude: [
                "Info.plist"
            ],
            linkerSettings: [
                .linkedLibrary("sqlite3"),
                .linkedFramework("Security"),
                .linkedFramework("Contacts"),
                .unsafeFlags([
                    "-Xlinker", "-sectcreate",
                    "-Xlinker", "__TEXT",
                    "-Xlinker", "__info_plist",
                    "-Xlinker", "Sources/BluerBubblesMac/Info.plist"
                ])
            ]
        )
    ]
)
