#include "PluginEditor.h"

NickotineSynthAudioProcessorEditor::NickotineSynthAudioProcessorEditor (NickotineSynthAudioProcessor& p)
    : AudioProcessorEditor (&p), processor (p)
{
    setSize (760, 520);
    title.setText ("NICK'OTINE-SYNTH", juce::dontSendNotification);
    title.setFont (juce::Font (juce::FontOptions (24.0f, juce::Font::bold)));
    title.setColour (juce::Label::textColourId, juce::Colour (0xffeaf0ff));
    addAndMakeVisible (title);
    subtitle.setText ("KINGMAIM  /  DUAL OSCILLATOR SYNTH", juce::dontSendNotification);
    subtitle.setColour (juce::Label::textColourId, juce::Colour (0xff70d5e5));
    subtitle.setFont (juce::Font (juce::FontOptions (10.0f)));
    addAndMakeVisible (subtitle);

    waveform.addItemList ({ "Sine", "Saw", "Square", "Triangle" }, 1);
    addAndMakeVisible (waveform);
    waveAttachment = std::make_unique<juce::AudioProcessorValueTreeState::ComboBoxAttachment> (processor.parameters, "wave", waveform);

    auto setup = [this] (juce::Slider& slider, const juce::String& name, const juce::String& id, std::unique_ptr<Attachment>& attachment)
    {
        slider.setSliderStyle (juce::Slider::RotaryHorizontalVerticalDrag);
        slider.setTextBoxStyle (juce::Slider::TextBoxBelow, false, 72, 20);
        slider.setColour (juce::Slider::rotarySliderFillColourId, juce::Colour (0xff66d7e6));
        slider.setColour (juce::Slider::textBoxTextColourId, juce::Colour (0xffe8efff));
        slider.setColour (juce::Slider::textBoxBackgroundColourId, juce::Colour (0xff182438));
        addAndMakeVisible (slider);
        auto* label = new juce::Label();
        label->setText (name, juce::dontSendNotification);
        label->setColour (juce::Label::textColourId, juce::Colour (0xff9baac4));
        label->setFont (juce::Font (juce::FontOptions (10.0f)));
        addAndMakeVisible (label);
        labels.add (label);
        attachment = std::make_unique<Attachment> (processor.parameters, id, slider);
    };
    setup (cutoff, "FILTER CUTOFF", "cutoff", cutoffAttachment);
    setup (resonance, "RESONANCE", "resonance", resonanceAttachment);
    setup (attack, "ATTACK", "attack", attackAttachment);
    setup (decay, "DECAY", "decay", decayAttachment);
    setup (sustain, "SUSTAIN", "sustain", sustainAttachment);
    setup (release, "RELEASE", "release", releaseAttachment);
    setup (detune, "UNISON DETUNE", "detune", detuneAttachment);
    setup (master, "MASTER", "master", masterAttachment);
}

void NickotineSynthAudioProcessorEditor::paint (juce::Graphics& g)
{
    g.fillAll (juce::Colour (0xff0b101b));
    g.setColour (juce::Colour (0xff16263a));
    g.fillRoundedRectangle (18.0f, 82.0f, static_cast<float> (getWidth() - 36), 110.0f, 12.0f);
    g.setColour (juce::Colour (0xff59d7e8));
    juce::Path wave;
    for (int x = 0; x < getWidth() - 60; ++x)
    {
        const auto y = 137.0f + 31.0f * std::sin (x * 0.045f) * std::sin (x * 0.009f);
        if (x == 0) wave.startNewSubPath (30.0f, y); else wave.lineTo (30.0f + static_cast<float> (x), y);
    }
    g.strokePath (wave, juce::PathStrokeType (2.0f));
    g.setColour (juce::Colour (0xff25344a));
    g.drawRoundedRectangle (18.0f, 210.0f, static_cast<float> (getWidth() - 36), 285.0f, 12.0f, 1.0f);
}

void NickotineSynthAudioProcessorEditor::resized()
{
    title.setBounds (22, 16, 360, 34);
    subtitle.setBounds (24, 49, 360, 20);
    waveform.setBounds (22, 94, 150, 28);
    const int left = 25, top = 220, cellW = (getWidth() - 60) / 4, cellH = 130;
    for (int i = 0; i < labels.size(); ++i)
    {
        const int row = i / 4, col = i % 4;
        labels[i]->setBounds (left + col * cellW, top + row * cellH, cellW - 8, 20);
    }
    juce::Slider* sliders[] = { &cutoff, &resonance, &attack, &decay, &sustain, &release, &detune, &master };
    for (int i = 0; i < 8; ++i)
    {
        const int row = i / 4, col = i % 4;
        sliders[i]->setBounds (left + col * cellW, top + row * cellH + 18, cellW - 8, 104);
    }
}
