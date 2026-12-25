#pragma once

#include <array>
#include <cmath>
#include <memory>
#include <vector>

#include <JuceHeader.h>

class NickotineSynthAudioProcessor final : public juce::AudioProcessor
{
public:
    NickotineSynthAudioProcessor();
    ~NickotineSynthAudioProcessor() override = default;

    void prepareToPlay (double sampleRate, int samplesPerBlock) override;
    void releaseResources() override;
    void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    juce::AudioProcessorEditor* createEditor() override;
    bool hasEditor() const override { return true; }
    const juce::String getName() const override { return "NICK'OTINE-SYNTH"; }
    bool acceptsMidi() const override { return true; }
    bool producesMidi() const override { return false; }
    bool isMidiEffect() const override { return false; }
    double getTailLengthSeconds() const override { return 2.5; }
    int getNumPrograms() override { return 1; }
    int getCurrentProgram() override { return 0; }
    void setCurrentProgram (int) override {}
    const juce::String getProgramName (int) override { return "Init"; }
    void changeProgramName (int, const juce::String&) override {}
    void getStateInformation (juce::MemoryBlock&) override;
    void setStateInformation (const void*, int) override;
    bool isBusesLayoutSupported (const BusesLayout&) const override;

    juce::AudioProcessorValueTreeState parameters;
    static juce::AudioProcessorValueTreeState::ParameterLayout createParameterLayout();

private:
    struct Voice
    {
        double phaseA = 0.0, phaseB = 0.0;
        float level = 0.0f, velocity = 0.0f;
        int note = -1;
        bool active = false, releasing = false;
    };
    static constexpr int voiceCount = 16;
    std::array<Voice, voiceCount> voices {};
    double currentSampleRate = 44100.0;
    juce::dsp::StateVariableTPTFilter<float> filterLeft, filterRight;
    float nextSample (Voice&, float cutoff, float detune, int waveform);
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (NickotineSynthAudioProcessor)
};
