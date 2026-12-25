# NICK'OTINE-SYNTH

A KingMaim original instrument concept by Noah Daniyel Croteau, integrated with the KingMaim AI / NDY-OS ecosystem.

This folder contains the native JUCE project for the standalone desktop instrument and VST3 plugin. The browser-based NDY-OS launcher is a companion interface and does not itself load native VST3 binaries.

## Build requirements

- CMake 3.22+
- C++17 toolchain
- Git (CMake fetches JUCE 8.0.6)
- Windows: Visual Studio 2022 with C++ desktop workload; macOS: Xcode; Linux: a supported Clang/GCC toolchain and JUCE Linux dependencies

## Build

From this directory:

\`\`\`bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
\`\`\`

JUCE generates both the VST3 and Standalone targets. The plugin bundle and standalone executable are produced in the build tree under the generated JUCE target folders. Install the VST3 bundle in the DAW's standard VST3 location after reviewing the generated artifact.

## Current native-engine scope

The initial native target includes MIDI note input, 16-voice allocation, dual detuned oscillators, waveform selection, ADSR-style amplitude controls, filter parameters, master level, and host state serialization. This is the first playable-engine foundation, not a completed commercial wavetable synthesizer. The next engineering passes should add band-limited wavetable tables, modulation routing, proper filter DSP, oversampling, effects, preset browser, MIDI expression, parameter automation tests, and cross-platform packaging.

## Browser launcher

The NDY-OS desktop entry opens the browser sound lab. It provides an interactive Web Audio instrument and preset controls in-browser. Native standalone/VST3 binaries are built separately with the CMake project above.

## Ownership and third-party notices

The original NICK'OTINE-SYNTH concept, product name, design direction, and project integration are attributed to Noah Daniyel Croteau. JUCE is a third-party framework under its own license; review JUCE's current licensing terms before distributing binaries. This project does not include Vital code, UI assets, presets, or branding.
