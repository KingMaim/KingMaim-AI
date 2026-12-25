#include "PluginProcessor.h"
#include "PluginEditor.h"

NickotineSynthAudioProcessor::NickotineSynthAudioProcessor()
    : AudioProcessor (BusesProperties().withOutput ("Output", juce::AudioChannelSet::stereo(), true)),
      parameters (*this, nullptr, "NICKOTINE_STATE", createParameterLayout())
{
}

juce::AudioProcessorValueTreeState::ParameterLayout NickotineSynthAudioProcessor::createParameterLayout()
{
    using Float = juce::AudioParameterFloat;
    using Choice = juce::AudioParameterChoice;
    std::vector<std::unique_ptr<juce::RangedAudioParameter>> p;
    p.push_back (std::make_unique<Choice> ("wave", "Waveform", juce::StringArray { "Sine", "Saw", "Square", "Triangle" }, 1));
    p.push_back (std::make_unique<Float> ("cutoff", "Filter Cutoff", juce::NormalisableRange<float> (80.0f, 18000.0f, 1.0f, 0.35f), 5200.0f));
    p.push_back (std::make_unique<Float> ("resonance", "Resonance", juce::NormalisableRange<float> (0.1f, 10.0f, 0.01f, 0.5f), 3.0f));
    p.push_back (std::make_unique<Float> ("attack", "Attack", juce::NormalisableRange<float> (0.001f, 3.0f, 0.001f, 0.5f), 0.02f));
    p.push_back (std::make_unique<Float> ("decay", "Decay", juce::NormalisableRange<float> (0.001f, 3.0f, 0.001f, 0.5f), 0.28f));
    p.push_back (std::make_unique<Float> ("sustain", "Sustain", juce::NormalisableRange<float> (0.0f, 1.0f, 0.001f, 1.0f), 0.68f));
    p.push_back (std::make_unique<Float> ("release", "Release", juce::NormalisableRange<float> (0.01f, 5.0f, 0.01f, 0.5f), 0.42f));
    p.push_back (std::make_unique<Float> ("detune", "Unison Detune", juce::NormalisableRange<float> (0.0f, 40.0f, 0.1f, 1.0f), 7.0f));
    p.push_back (std::make_unique<Float> ("master", "Master", juce::NormalisableRange<float> (0.0f, 1.0f, 0.001f, 1.0f), 0.72f));
    return { p.begin(), p.end() };
}

void NickotineSynthAudioProcessor::prepareToPlay (double sampleRate, int samplesPerBlock)
{
    currentSampleRate = sampleRate;
    juce::dsp::ProcessSpec spec { sampleRate, static_cast<juce::uint32> (samplesPerBlock), static_cast<juce::uint32> (getTotalNumOutputChannels()) };
    filterLeft.prepare (spec);
    filterRight.prepare (spec);
    filterLeft.setType (juce::dsp::StateVariableTPTFilterType::lowpass);
    filterRight.setType (juce::dsp::StateVariableTPTFilterType::lowpass);
    filterLeft.reset();
    filterRight.reset();
    for (auto& voice : voices) voice = {};
}

void NickotineSynthAudioProcessor::releaseResources()
{
    for (auto& voice : voices) voice = {};
}

bool NickotineSynthAudioProcessor::isBusesLayoutSupported (const BusesLayout& layouts) const
{
    const auto output = layouts.getMainOutputChannelSet();
    return output == juce::AudioChannelSet::mono() || output == juce::AudioChannelSet::stereo();
}

float NickotineSynthAudioProcessor::nextSample (Voice& voice, float, float detune, int waveform)
{
    const auto frequency = juce::MidiMessage::getMidiNoteInHertz (voice.note);
    const auto incrementA = juce::MathConstants<double>::twoPi * frequency / currentSampleRate;
    const auto incrementB = incrementA * std::pow (2.0, detune / 1200.0);
    auto sampleFor = [waveform] (double phase)
    {
        const auto cycle = phase / juce::MathConstants<double>::twoPi;
        switch (waveform)
        {
            case 0: return static_cast<float> (std::sin (phase));
            case 2: return cycle < 0.5 ? 1.0f : -1.0f;
            case 3: return static_cast<float> (1.0 - 4.0 * std::abs (cycle - 0.5));
            default: return static_cast<float> (2.0 * cycle - 1.0);
        }
    };
    const auto output = 0.5f * (sampleFor (voice.phaseA) + sampleFor (voice.phaseB));
    voice.phaseA = std::fmod (voice.phaseA + incrementA, juce::MathConstants<double>::twoPi);
    voice.phaseB = std::fmod (voice.phaseB + incrementB, juce::MathConstants<double>::twoPi);
    return output * voice.level * voice.velocity;
}

void NickotineSynthAudioProcessor::processBlock (juce::AudioBuffer<float>& buffer, juce::MidiBuffer& midi)
{
    juce::ScopedNoDenormals noDenormals;
    buffer.clear();
    const auto cutoff = parameters.getRawParameterValue ("cutoff")->load();
    const auto detune = parameters.getRawParameterValue ("detune")->load();
    const auto master = parameters.getRawParameterValue ("master")->load();
    const auto waveform = static_cast<int> (parameters.getRawParameterValue ("wave")->load());
    const auto attack = parameters.getRawParameterValue ("attack")->load();
    const auto decay = parameters.getRawParameterValue ("decay")->load();
    const auto sustain = parameters.getRawParameterValue ("sustain")->load();
    const auto release = parameters.getRawParameterValue ("release")->load();
    const auto resonance = parameters.getRawParameterValue ("resonance")->load();
    filterLeft.setCutoffFrequency (cutoff);
    filterRight.setCutoffFrequency (cutoff);
    filterLeft.setResonance (juce::jlimit (0.1f, 10.0f, resonance));
    filterRight.setResonance (juce::jlimit (0.1f, 10.0f, resonance));
    const auto attackStep = 1.0f / juce::jmax (1.0f, static_cast<float> (attack * currentSampleRate));
    const auto decayStep = (1.0f - sustain) / juce::jmax (1.0f, static_cast<float> (decay * currentSampleRate));
    const auto releaseStep = 1.0f / juce::jmax (1.0f, static_cast<float> (release * currentSampleRate));

    for (const auto metadata : midi)
    {
        const auto message = metadata.getMessage();
        if (message.isNoteOn())
        {
            auto* slot = &voices[0];
            for (auto& voice : voices) if (! voice.active) { slot = &voice; break; }
            *slot = {};
            slot->note = message.getNoteNumber();
            slot->velocity = message.getFloatVelocity();
            slot->active = true;
        }
        else if (message.isNoteOff())
            for (auto& voice : voices) if (voice.active && voice.note == message.getNoteNumber()) voice.releasing = true;
        else if (message.isAllNotesOff() || message.isAllSoundOff())
            for (auto& voice : voices) voice.releasing = true;
    }

    for (int sample = 0; sample < buffer.getNumSamples(); ++sample)
    {
        float mixed = 0.0f;
        for (auto& voice : voices)
        {
            if (! voice.active) continue;
            if (voice.releasing)
            {
                voice.level -= releaseStep;
                if (voice.level <= 0.0f) { voice = {}; continue; }
            }
            else if (voice.level < 1.0f) voice.level = juce::jmin (1.0f, voice.level + attackStep);
            else voice.level = juce::jmax (sustain, voice.level - decayStep);
            mixed += nextSample (voice, cutoff, detune, waveform);
        }
        const auto value = mixed * master * 0.18f;
        if (buffer.getNumChannels() > 0)
            buffer.setSample (0, sample, filterLeft.processSample (0, value));
        if (buffer.getNumChannels() > 1)
            buffer.setSample (1, sample, filterRight.processSample (0, value));
    }
}

juce::AudioProcessorEditor* NickotineSynthAudioProcessor::createEditor()
{
    return new NickotineSynthAudioProcessorEditor (*this);
}

void NickotineSynthAudioProcessor::getStateInformation (juce::MemoryBlock& destData)
{
    auto state = parameters.copyState();
    std::unique_ptr<juce::XmlElement> xml (state.createXml());
    copyXmlToBinary (*xml, destData);
}

void NickotineSynthAudioProcessor::setStateInformation (const void* data, int sizeInBytes)
{
    std::unique_ptr<juce::XmlElement> xml (getXmlFromBinary (data, sizeInBytes));
    if (xml && xml->hasTagName (parameters.state.getType()))
        parameters.replaceState (juce::ValueTree::fromXml (*xml));
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new NickotineSynthAudioProcessor();
}
