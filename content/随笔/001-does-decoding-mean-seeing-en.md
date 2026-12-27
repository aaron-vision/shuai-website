---
type: essay
slug: does-decoding-mean-seeing
order: 1
date: '2026-12-27'
link_url: 'https://doi.org/10.1016/j.cub.2025.05.010'
featured_home: true
publish: true
lang: en
title: If the brain carries the information, why is there no picture?
category: Aphantasia · visual awareness
link_label: Read our reply ↗
paper_ids:
  - chang-2025-aphantasia
  - chang-2025-reply
---
*What aphantasia can tell us about visual representations and subjective experience*

Try to picture an apple. What colour is it? Is the skin smooth? Where is the light coming from? Can you turn the apple around in your mind and look at it from another angle?

For some people, this comes naturally. They close their eyes and an apple appears in their mind’s eye, right down to the texture of the skin, the glint of light on it and the shadow it casts. For others, the image is hazy. They might make out a rough outline and a little colour.

Some people can’t picture the apple at all, however hard they try.

They know what apples look like and what colours they come in. They can describe the shape of an apple, how it tastes and how it feels in the hand. Show them a real apple and they’ll recognise it immediately.

Once you take it away, though, they can’t voluntarily bring it back into view in their mind’s eye.

Whichever of these experiences is familiar to you, you may find the others hard to imagine. We rarely get the chance to compare what goes on in our minds.

## When the mind’s eye is missing

The experience of seeing something in the mind’s eye when there is no corresponding visual stimulus in front of us is called *visual imagery*.

In the nineteenth century, [Francis Galton](https://galton.org/essays/1880-1889/galton-1880-mind-statistics-mental-imagery.pdf) asked people to recall the breakfast table as they had sat down to it that morning. How bright was the scene? How sharply could they see the objects on the table? Did the colours look natural? Some could bring the scene back in vivid detail. Others struggled to understand what he meant by a picture in the mind’s eye.

More than a century later, in 2015, [Adam Zeman and colleagues](https://doi.org/10.1016/j.cortex.2015.05.019) coined the term *aphantasia* for the absence of voluntary visual imagery.

Many people who have lived with aphantasia since birth spend years unaware that anyone else’s experience differs from theirs. They may have taken “seeing a picture in your head” to be a figure of speech.

Then one day they discover how literally some people mean it.

People with aphantasia can learn, remember, reason, create and carry out a wide range of everyday tasks involving visual information. Some even have vivid visual dreams.

For those of us who study vision, aphantasia offers an unusual opportunity to tease apart processes that ordinarily go hand in hand.

**When you know what something looks like but can’t picture it, what has your brain retained, and what is missing?**

## What does the visual cortex do when we imagine?

When we look at an apple, light reflected from it enters the eye and triggers neural responses in the retina. Signals travel along visual pathways to the visual cortex, where processing involves interactions among many brain areas.

Now close your eyes and picture the apple. No light from it is reaching your eyes, yet the experience may bear a striking resemblance to seeing it.

Where does that visual information come from?

Decades of research in cognitive neuroscience suggest that imagery and perception share some of their neural machinery. When people imagine an object, a scene or even a simple geometric shape, activity in some of the areas involved in seeing can tell us something about what they’re imagining.

These areas include the early visual cortex at the back of the brain, extending all the way to the primary visual cortex, or V1.

V1 is one of the first cortical areas to receive incoming visual signals. When we look at a pattern, neurons there are sensitive to features such as its location and orientation. During imagery, feedback from other brain areas may influence activity in V1.

One possibility is that when we picture something, the brain partially reinstates the pattern of activity that would occur if we were looking at it.

What happens in aphantasia? Could a difficulty in reinstating that activity account for the absence of a visual experience? When someone tries to picture something, does their visual cortex still carry information about it?

Those were the questions that motivated our study.

## Reading information from brain activity

We used functional magnetic resonance imaging (fMRI) to measure brain activity in people with and without aphantasia as they viewed patterns and as they tried to imagine them.

Our stimuli were considerably simpler than an apple. We used patches of red horizontal or green vertical stripes, presented to the left or right of fixation. These gave us precise control over the features and locations we wanted to study.

How could we tell whether the visual cortex carried information about a particular pattern?

We could ask whether activity in a brain area increased during imagery. Even a large increase, though, would tell us very little about which pattern someone was trying to imagine.

So we also used a technique called *multivariate pattern analysis* (MVPA).

Suppose that looking at two different images produces two reliably different patterns of activity across many locations in the visual cortex. We can train a machine learning algorithm called a classifier to pick up on those differences.

We then give it brain activity data it has never encountered before. Can it tell which image the person was looking at?

This is a form of *neural decoding*. We can apply the same approach to imagery and ask which pattern someone was trying to imagine.

The word “decoding” has a very specific meaning here. We give the classifier a small set of alternatives to choose from. That leaves quite a gap between what we do in the lab and what most people would call mind reading.

## What we could decode in aphantasia

One finding stood out. Participants with aphantasia reported that they couldn’t conjure up a picture, yet we could still decode information about the target pattern from activity in their early visual cortex during the attempt.

We found no statistically significant difference in decoding accuracy between the two groups on this task.

How could we tell what someone was trying to imagine if they had no experience of seeing it? A tempting explanation goes like this:

> Perhaps the brain does produce a picture, and the person simply isn’t aware of it.

Before accepting that explanation, we need to ask a further question.

**Does the visual cortex represent the target in a similar way when someone with aphantasia tries to imagine it and when they actually see it?**

## Different ways to represent the same thing

Let’s go back to the apple.

A colour image, a line drawing and a written description can all tell you that you’re looking at an apple. Some details, such as the shape of the fruit, may come through in all three. Yet a picture and a sentence carry that information in very different ways.

[![A red apple with a highlight on the upper left, its outline and a description that gives the colour but omits the highlight.](../../assets/images/essays/001-apple-en.svg)](../../assets/images/essays/001-apple-en.svg)

*Figure 1. Look at just one column. What fruit is it? What colour is the skin? Where is the highlight? Each representation preserves different details. This is an analogy.*

Similarly, if we can identify the same target from brain activity in two different tasks, we still don’t know whether the brain represents it in the same way in both.

To investigate this, we used *cross-decoding*.

We trained a classifier on brain activity recorded as people tried to imagine the different patterns. We then tested it on activity recorded while they actually viewed them.

If the distinctions the classifier learned during imagery also let it discriminate between the patterns during viewing, that would suggest that some features of the neural activity generalise across tasks.

[![Both analyses train on imagery attempts. One tests on separate imagery attempts and the other on actual viewing.](../../assets/images/essays/001-decoding-en.svg)](../../assets/images/essays/001-decoding-en.svg)

*Figure 2. Both analyses use imagery attempts for training. The test data come from independent imagery attempts (left) or from viewing the patterns (right). The diagram illustrates the method only.*

For participants who could form visual images, this worked. In the group with aphantasia, we couldn’t reliably decode what people were viewing using a classifier trained on their imagery attempts.

We also found differences in how activity was distributed across the two hemispheres during imagery attempts. During actual viewing, the group with aphantasia showed a weaker blood-oxygen-level-dependent (BOLD) response in V1.

These findings led us to consider another possibility. The early visual cortex might still represent the target during imagery attempts in aphantasia, but some sensory information might be lost or transformed.

We called our paper *Imageless imagery in aphantasia revealed by early visual cortex decoding*. It appeared in *Current Biology* in 2025.

## Imageless imagery?

There’s a tension in those two words. If there’s no picture, what makes it visual imagery? Could neural activity related to the target, in the absence of a corresponding experience, count as *unconscious visual imagery*?

In a [commentary on our paper](https://doi.org/10.1016/j.cub.2025.05.009), Scholz and colleagues argued that the representations we found in aphantasia lacked the resemblance to perception usually associated with visual imagery. On those grounds, they argued against interpreting the activity as unconscious imagery.

In our reply, we made clear that we weren’t claiming to have demonstrated unconscious visual imagery in aphantasia.

The activity we observed might reflect a representation that retains some sensory features in a transformed format. What sort of representation it is, and how it relates to visual imagery, remain open questions.

The exchange raised a question that goes well beyond terminology:

**What evidence would tell us that someone is having a visual experience?**

## Does decoding mean seeing?

In cognitive neuroscience, we often use brain activity to infer what someone is looking at, remembering or imagining. Advances in brain imaging and machine learning have even made it possible, under certain conditions, to reconstruct images people are looking at.

I find those advances exciting. In interpreting them, I try to keep three questions separate.

**First, can a researcher read the information out of brain activity?**

Neural decoding addresses this question directly. We can test whether patterns of activity vary systematically with the content we’re interested in.

**Second, can the person use that information?**

Can they draw on it to make a judgement, compare two things, remember something or guide an action? To find out, we need behavioural experiments and evidence connecting neural activity to behaviour.

**Third, what does the person experience?**

When they try to picture an apple, does one appear in their mind’s eye? Does it have colour, shape, light and shade? What is that experience like?

An algorithm may pick up information in someone’s brain activity that the person has no way of accessing in the same way. Even if they can use some of it to perform a task, we still have to ask what they experienced as they did so.

## How does a neural representation become a visual experience?

A few years ago, before the paper was published, we described our findings in a [Chinese article](https://mp.weixin.qq.com/s/UjpixmIe0ms3dWmSOTrEzg). One sentence, translated here, read:

> Only when imagery and perception activate similar neural patterns can a “photograph” of a particular pattern appear in the mind’s eye.

Looking back, I think we put that too strongly.

The resemblance between neural representations during imagery and perception may well be an important clue. But a failure to cross-decode cannot establish that the two tasks share no representation at all. The strength, stability and spatial distribution of the signals, as well as how we measure and analyse them, can all affect decoding.

Even if we establish that the representations differ, we still have to work out how those differences relate causally to what people experience.

What kinds of neural activity are necessary for a visual image to appear in the mind’s eye?

If we could change that activity, could we change the experience?

If two people have similar representations in their visual cortices, how much can we infer about the similarity of their experiences?

These questions extend well beyond aphantasia.

## Beyond looking and seeing

It’s easy to overlook how much there is to explain about seeing.

Light enters the eye. Neurons fire. Signals travel between brain areas. We can study how the brain encodes and processes this information and how it guides behaviour.

Why should any of that feel like something?

When we see a red apple, we can recognise it, describe it and reach out to pick it up. Why do we also experience that particular shade of red?

And once the apple is gone, why can some people experience its colour and shape again in their mind’s eye while others can’t?

Much of what draws me to aphantasia is the chance to study these processes separately. A person can know what an object looks like. Their visual cortex can even carry information about it as they try to picture it. And yet they may have no experience of seeing a picture in their mind.

What began as a question about aphantasia has gradually become a much broader one for me.

**How does visual information become part of our subjective experience?**

That’s the question I want to keep pursuing in my research.

[Read the shorter Chinese essay on WeChat](https://mp.weixin.qq.com/s/MFla30iM_uH4heVd8YE_qA)
