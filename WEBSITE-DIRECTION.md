# jasmin online — approved website direction

This brief supersedes earlier creative directions that used scrapbook elements, faux-vintage materials, or forced whimsical copy. Apply it to the existing site rather than starting over unnecessarily.

## Visual direction

Experimental personal internet site, digital garden, and editorial archive. Weirdness should come from the layout, images, content, and interactions, not from constantly announcing that the site is weird.

- Asymmetrical arrangements of rectangular boxes with thin borders, occasional overlap, and varying dimensions and density. Avoid a uniform card grid.
- Expressive typography: editorial serif, plain sans-serif, and small monospace labels. Use lowercase where appropriate.
- Muted off-white, olive, gray-green, and occasional dusty pink or unexpected accent colors. These are suggested starting colors, not a mandate to replace an existing palette that works.
- Peculiar scientific illustrations, strange digital artifacts, unexplained images, little pixel graphics, and unexpected placement. Use original or appropriately licensed assets.
- Keep some negative space, but do not make everything symmetrical, polished, or neatly centered.
- No tape, paper scraps, torn edges, faux paper textures, Polaroids, handwritten decoration, or scrapbook styling.
- No generic developer portfolio, startup landing page, rounded SaaS cards, glassmorphism, or relentless fake-retro operating-system styling.
- Keep professional information easy to find, navigation usable, and the site responsive and accessible.

### Illustrative homepage composition

A large, simple `jasmin online` heading with a tiny `woman on computer` label. An offset directory box with `i love information` and links to `go somewhere`, `various files`, and `sid`. Next to it, an odd black-and-white scientific illustration of a marine organism or other strange object, captioned `no relation`. Below, an olive-colored BRAINWORMS panel and a small pink `normal website` box. Tiny `?????????` text can appear somewhere without explanation. The music dock lives in the bottom-right corner.

This is a visual direction, not a rigid wireframe. Let the composition have some irregularity and avoid adding decorative features to every section.

## Approved copy

### Clips
1. Page intro: videos i feel strongly about
2. Empty grid: nothing to see

### Home
3. Headline: jasmin online
4. Bio line: computer person. currently in new york.
5. Intro: I like computers and a lot of other stuff. It's all going here.
6. Link over the fern: click the plant
7. Recent links: stuff i've been thinking about / sid / website looking different again
8. Section headings: recent activity / go somewhere / brainworms
9. Rotating interests: computers with chess intuition / finding patterns in things / why is most software so annoying to use
10. Next interest button: more

### Garden
11. Page intro: Things that have been bouncing around in my head.
12. Empty notes section: buffering
13. Question section: questions / unresolved
14. First question: How do you design an alert system that people don't eventually learn to ignore?
15. Second question: Can a computer develop something resembling intuition?
16. Third question: Is there a point where having more information makes you worse at making decisions?
17. Links under questions: job monitor / chess engine / diagnostics dashboard
18. Unfinished ideas placeholder: many such cases
19. Backlink labels: related / also this

### Finds and Sid
20. Page intro: stuff i like
21. Sid section title: sid
22. Sid intro: my son. i gave birth to him.
23. Sid's reactions: staring / he doesn't know you / prrrrrrrrr / there's something behind you
24. Hidden link: ?
25. Collections placeholder: i'll get to it
26. Hidden page title and intro: sid's room / what are you doing in here
27. Hidden note: get off my computer

### Working on
28. Page intro: stuff i've been making
29. Distributed job monitoring platform: A distributed job monitoring system with scheduling, failure detection, and a live metrics dashboard.
30. AI log root cause analyzer: Using clustering and optional LLM summaries to make sense of large amounts of logs and investigate failures.
31. Intuitive chess engine: Exploring human-like decision-making in chess through computational heuristics and a visual reasoning interface.
32. Diagnostics dashboard: An interface for exploring operational data, identifying anomalies, and understanding system behavior.

Keep project descriptions direct and technically accurate. Check them against existing project documentation; flag discrepancies rather than inventing implemented features.

### Writing
33. Page intro: sometimes i have something to say
34. Archive headings: writing / other
35. Placeholder: eventually
36. Topic list: Technology, economics, society, data, whatever else.

### About
37. Page intro: hi i'm jasmin
38. First paragraph: I studied computer science. Learning how to code changed the way I looked at pretty much everything, and I've been interested in the relationship between technology and everyday life ever since.
39. Second paragraph: I'm interested in systems, data, and how people interact with technology. I also really like music, books, and developing increasingly niche interests that have nothing to do with my degree.
40. Values line: delete.
41. Technical work: Most of my current projects involve distributed systems, machine learning, or data visualization. I work primarily with Python, Java, SQL, and JavaScript.
42. Resume placeholder: résumé (soon)
43. Contact line: email me if you want

### Changelog and shared copy
44. Changelog intro: things i've done to this website
45. Changelog entry titles: changed everything again / music :) / more pages
46. Changelog entry label: wip
47. Changelog line about Sid: added my cat to the internet
48. Navigation and Finds index: somewhere random / misc
49. Footer: jasmin was here
50. Music dock title: good sound burgers

## Optional miscellaneous text

Use sparingly where it works visually. Do not use all these phrases at once or turn every phrase into a UI component.

- freakcel containment zone
- normal website
- i love information
- computer activities
- ?????????
- do not perceive me
- internet debris
- unfortunately i have more thoughts
- woman on computer
- click things
- no relation
- huge developments
- not a productive activity
- my beautiful website
- i'm literally at home
- personal computer moment
- there are things here
- please look at my cat
- various files
- bad at having one hobby
- ok moving on
- nothing happened
- many such cases
- enrichment for my enclosure

## Voice rules

- Casual, occasionally chaotic, and comfortable being strange.
- Short phrases over elaborate punchlines. Do not explain the joke.
- Lowercase when natural; ordinary capitalization for essays and technical writing.
- No manufactured intellectual persona, corporate language, personal branding, millennial quirky humor, or forced Gen Z slang.
- Not every sentence needs a joke. Some things can be unexplained.
- No excessive self-deprecation. Keep professional information straightforward and accurate.
- The guiding principle: stop trying to convince the visitor that the website is weird. Just make a weird website.

## Music dock

Keep `good sound burgers` small, calm, and fixed to the bottom-right; use understated controls for play/pause, previous, next, and mute. A tiny record or musical mark is enough. Avoid a large retro dashboard or distracting visualizer.

Use Jasmin’s SoundCloud playlist through the official audio widget. Configure its URL in music-config.js. Start paused, load the embed on opt-in, keep playback running when the dock is minimized and pause it when the tab is hidden, and keep the dock small on mobile.

## Codex implementation instructions

1. Inspect the existing repository and its instructions, content sources, current screenshots, and GitHub Pages setup.
2. Use this brief as the source of truth for this revision. Update DESIGN.md and CONTENT.md; add a reference to them in AGENTS.md while preserving other useful repository instructions.
3. Implement the approved copy across existing pages. Remove obsolete copy and avoid unnecessary new placeholder sections.
4. Revise the visual system and homepage composition using the rules above, keeping useful existing functionality. Treat any screenshots attached by the author as important visual references, not assets to copy wholesale.
5. Preserve links, the existing stack, accessibility, and GitHub Pages compatibility. Do not fabricate projects or personal details.
6. Preview at desktop and mobile widths, run available tests/build checks, and inspect the result visually. Fix obvious layout problems.
7. Report what changed and any unresolved issues. Keep changes reviewable; do not deploy, merge, or push to the production branch without explicit permission.

## Unified Finds

Finds now holds Clips, Writing, and Inspiration alongside other media and discoveries. Use “finds” and “stuff i like”. Keep the previous section URLs as entry points to the filters. Add material through finds.json and keep Sid outside the filter and sort updates.
