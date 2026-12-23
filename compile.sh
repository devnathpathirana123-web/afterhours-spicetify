#!/bin/bash
set -eu
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos14.4" -Xlinker -sectcreate -Xlinker __TEXT -Xlinker __info_plist -Xlinker Info.plist Meter.swift -o meter
./meter --test
