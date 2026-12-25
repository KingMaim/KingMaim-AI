#pragma once
#include <JuceHeader.h>
#include "PluginProcessor.h"

class NickotineSynthAudioProcessorEditor final : public juce::AudioProcessorEditor
{
public:
    explicit NickotineSynthAudioProcessorEditor (NickotineSynthAudioProcessor&);
    void paint (juce::Graphics&) override;
    void resized() override;
private:
    NickotineSynthAudioProcessor& processor;
    juce::ComboBox waveform;
    juce::Slider cutoff, resonance, attack, decay, sustain, release, detune, master;
    juce::Label title, subtitle;
    juce::OwnedArray<juce::Label> labels;
    using Attachment = juce::AudioProcessorValueTreeState::SliderAttachment;
    std::unique_ptr<juce::AudioProcessorValueTreeState::ComboBoxAttachment> waveAttachment;
    std::unique_ptr<Attachment> cutoffAttachment, resonanceAttachment, attackAttachment, decayAttachment, sustainAttachment, releaseAttachment, detuneAttachment, masterAttachment;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (NickotineSynthAudioProcessorEditor)
};
