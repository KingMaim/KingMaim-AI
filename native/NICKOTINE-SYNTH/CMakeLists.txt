cmake_minimum_required(VERSION 3.22)
project(NICKOTINE_SYNTH VERSION 0.1.0 LANGUAGES C CXX)

include(FetchContent)
FetchContent_Declare(JUCE
  GIT_REPOSITORY https://github.com/juce-framework/JUCE.git
  GIT_TAG 8.0.6
  GIT_SHALLOW TRUE)
FetchContent_MakeAvailable(JUCE)

juce_add_plugin(NICKOTINE_SYNTH
  COMPANY_NAME "KingMaim"
  BUNDLE_ID "com.kingmaim.nickotinesynth"
  PLUGIN_MANUFACTURER_CODE KngM
  PLUGIN_CODE Nkts
  PRODUCT_NAME "NICK'OTINE-SYNTH"
  DESCRIPTION "NICK'OTINE-SYNTH dual-oscillator synthesizer"
  FORMATS VST3 Standalone
  IS_SYNTH TRUE
  NEEDS_MIDI_INPUT TRUE
  NEEDS_MIDI_OUTPUT FALSE
  IS_MIDI_EFFECT FALSE
  EDITOR_WANTS_KEYBOARD_FOCUS TRUE
  COPY_PLUGIN_AFTER_BUILD FALSE)

juce_generate_juce_header(NICKOTINE_SYNTH)

target_sources(NICKOTINE_SYNTH PRIVATE
  Source/PluginProcessor.cpp
  Source/PluginProcessor.h
  Source/PluginEditor.cpp
  Source/PluginEditor.h)

target_compile_features(NICKOTINE_SYNTH PRIVATE cxx_std_17)
target_compile_definitions(NICKOTINE_SYNTH PUBLIC
  JUCE_WEB_BROWSER=0 JUCE_USE_CURL=0 JUCE_VST3_CAN_REPLACE_VST2=0)
target_link_libraries(NICKOTINE_SYNTH PRIVATE
  juce::juce_audio_utils
  juce::juce_dsp
  juce::juce_recommended_config_flags
  juce::juce_recommended_lto_flags
  juce::juce_recommended_warning_flags)
