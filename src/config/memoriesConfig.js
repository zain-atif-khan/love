/**
 * Centralized Memory Configuration for Section 7 — Universe of Memories.
 *
 * Replace the placeholder titles, dates, locations, messages, and photo URLs
 * below with each customer's real memories without modifying any component code.
 */

function createPlaceholderPhotoDataUri(label, subtitle) {
  const safeLabel = String(label).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const safeSubtitle = String(subtitle).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
    <defs>
      <radialGradient id="g" cx="50%" cy="42%" r="65%">
        <stop offset="0%" stop-color="#221118" />
        <stop offset="100%" stop-color="#050304" />
      </radialGradient>
    </defs>
    <rect width="800" height="1000" fill="url(#g)" />
    <rect x="36" y="36" width="728" height="928" fill="none" stroke="rgba(244,152,176,0.22)" stroke-width="1" />
    <circle cx="400" cy="430" r="2.5" fill="rgba(244,152,176,0.85)" />
    <circle cx="340" cy="390" r="1.2" fill="rgba(255,255,255,0.45)" />
    <circle cx="470" cy="370" r="1.4" fill="rgba(244,152,176,0.55)" />
    <circle cx="430" cy="495" r="1.1" fill="rgba(255,255,255,0.35)" />
    <text x="400" y="515" text-anchor="middle" fill="rgba(244,152,176,0.80)" font-family="Georgia, serif" font-style="italic" font-size="22" letter-spacing="2">${safeLabel}</text>
    <text x="400" y="555" text-anchor="middle" fill="rgba(255,255,255,0.40)" font-family="Georgia, serif" font-size="14" letter-spacing="3">${safeSubtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const UNIVERSE_CONFIG = {
  openingLines: [
    'Of all the moments in my life,',
    "these are the ones I'd live again.",
  ],
  closingLine: 'Every little moment led me to you.',
};

export const TWO_LIVES_CONFIG = {
  // Temporary placeholder names — replace per customer
  firstName: 'Aarav',
  secondName: 'Meera',
  // Derived automatically from names unless explicitly overridden
  firstInitial: 'A',
  secondInitial: 'M',
  openingMessage: 'Two different lives.',
  closingLines: [
    'Two different lives.',
    'One beautiful story.',
    'And a lifetime still waiting to be written.',
  ],
  particleColor: '#f498b0',
};

export const VOICE_CONFESSION_CONFIG = {
  // REQUIRED: Replace with the customer's real recorded voice file (30–60s recommended),
  // e.g. '/voice_confession.mp3'. No AI or synthetic voice is included.
  audioUrl: null,
  openingLines: [
    "I've written so many words for you,",
    'but some things are better said than written.',
  ],
  closingLines: [
    "And after everything I've said,",
    "there's still one thing I want to ask you.",
  ],
  // Optional readable transcript for accessibility
  transcript: null,
  voiceVolume: 1.0,
  musicDuckVolume: 0.10, // ~10% of max while confession plays
  particleColor: '#f498b0',
};

export const FINAL_PROPOSAL_CONFIG = {
  // Reuses TWO_LIVES_CONFIG.secondName by default — set here only to override
  recipientName: null,
  introLines: [
    'Of all the things I could wish for,',
    "there's only one thing my heart truly wants.",
  ],
  question: 'Will you be my forever?',
  acceptLabel: 'Yes',
  pauseLabel: 'I need a moment',
  acceptLines: [
    'And just like that,',
    'my favourite dream came true.',
  ],
  pauseMessage: 'Take all the time you need.',
  particleColor: '#f498b0',
};

export const OUR_STORY_ENDING_CONFIG = {
  messageLines: [
    "Our story doesn't end here.",
    'This was only a little part of us.',
    'There are still countless memories to make,',
    'places to discover,',
    'songs to listen to,',
    'and moments to fall in love all over again.',
  ],
  worldHeading: "Our story doesn't end here.",
  worldSubtext: [
    "There's a whole little world waiting for you,",
    'filled with everything that makes us, us.',
  ],
  exploreLabel: 'Explore Our Little World',
  replayLabel: 'Replay Our Story',
  signature: 'Made for you, with all my love.',
  particleColor: '#f498b0',
};

export const OUR_LITTLE_WORLD_CONFIG = {
  // Unique namespace per customer couple to isolate local progress storage
  experienceId: 'demo-couple-01',
  title: 'Our Little World',
  subtitle: 'Every little thing that makes us, us.',
  // Development placeholder date with explicit timezone offset — replace with real customer date
  relationshipStartDate: '2023-02-14T18:30:00+05:30',
  relationshipTimezone: 'Asia/Kolkata',
  isPlaceholderDate: true,
  heroHeading: 'Since the day I found you.',
  heroSubtext: 'Every second with you is my favourite.',
  counterClosing: "And forever still doesn't feel long enough.",
  closingSignature: 'Made with love, just for you.',
  primarySong: {
    heading: 'Our song',
    title: 'Your chosen song',
    artist: 'Add authorized audio source',
    audioUrl: null,
    artworkUrl: null,
    defaultRepeat: true,
    defaultVolume: 0.65,
  },
  theme: {
    ivory: '#FAF5ED',
    blush: '#EBD1D5',
    burgundy: '#79263C',
    brown: '#382426',
    gold: '#C29B75',
  },
  navigationGroups: [
    {
      label: 'Our Story',
      items: [
        { id: 'time-together', label: 'Our Time Together', active: true },
        { id: 'soundtrack', label: 'The Soundtrack of Us', active: true },
        { id: 'places', label: 'Our Favourite Places', active: true },
        { id: 'album', label: 'Our Memory Album', active: true },
      ],
    },
    {
      label: 'Little Things',
      items: [
        { id: 'secret-hearts', label: 'Secret Hearts', active: true },
        { id: 'open-when', label: 'Open When You Need Me', active: true },
        { id: 'reasons', label: 'Reasons Why I Love You', active: true },
      ],
    },
    {
      label: 'Just for Fun',
      items: [
        { id: 'quiz', label: 'How Well Do You Know Me?', active: true },
        { id: 'likely-to', label: 'Who Is More Likely To?', active: true },
      ],
    },
    {
      label: 'Our Future',
      items: [
        { id: 'bucket-list', label: 'Our Future Bucket List', active: true },
        { id: 'special-dates', label: 'Our Special Dates', active: true },
        { id: 'future-letter', label: 'Letter to Our Future Selves', active: true },
      ],
    },
  ],
};

export const SECRET_HEARTS_CONFIG = {
  heading: 'Little things I never told you.',
  subtitle: 'Every heart holds a little piece of my heart.',
  completionMessage: "And even these aren't enough to tell you how much I love you.",
  // Development placeholder secrets — replace with customer messages
  secrets: [
    { id: 'sh-01', message: 'I still smile every time I see your name appear on my screen.' },
    { id: 'sh-02', message: 'You make ordinary afternoons feel like memories worth keeping.' },
    { id: 'sh-03', message: 'I quietly remember the smallest things you mention in passing.' },
    { id: 'sh-04', message: 'Hearing you laugh is genuinely my favourite sound.' },
    { id: 'sh-05', message: 'I look for you in every room before anyone else.' },
    { id: 'sh-06', message: 'Being around you feels like finally exhaling after a long day.' },
    { id: 'sh-07', message: 'You inspire me to be softer, braver, and kinder.' },
    { id: 'sh-08', message: 'Even in complete silence, everything feels right with you.' },
    { id: 'sh-09', message: 'I replay our favourite conversations when I cannot sleep.' },
    { id: 'sh-10', message: 'You turned little routines into my favourite rituals.' },
    { id: 'sh-11', message: 'I notice how your eyes light up when you talk about what you love.' },
    { id: 'sh-12', message: 'Holding your hand still calms every worry in an instant.' },
    { id: 'sh-13', message: 'I fall for your honesty and warmth a little more each week.' },
    { id: 'sh-14', message: 'Every future plan I picture quietly has you standing beside me.' },
    { id: 'sh-15', message: 'Thank you for letting me be completely myself with you.' },
  ],
};

export const OPEN_WHEN_CONFIG = {
  heading: 'For the days you need a little love.',
  subtitle: "Whenever you need me, there's a little piece of me waiting here.",
  // Development placeholder letters — replace with customer letters
  letters: [
    {
      id: 'ow-miss',
      label: 'Open when you miss me.',
      salutation: 'My dearest,',
      body: [
        'If distance feels a little heavier right now, close your eyes for a moment and remember the last time we laughed together.',
        'I am probably thinking about you at this very second too. No matter how far apart we are today, we are still looking up at the same sky.',
      ],
      signature: 'Always yours',
      date: null,
      photo: null,
    },
    {
      id: 'ow-sad',
      label: "Open when you're feeling sad.",
      salutation: 'Hey love,',
      body: [
        'You do not have to carry everything quietly or pretend to feel okay today.',
        'Take a slow breath, be gentle with yourself, and remember that you are deeply loved even on the days you feel tired or small.',
      ],
      signature: 'Right here beside you',
      date: null,
      photo: null,
    },
    {
      id: 'ow-sleep',
      label: "Open when you can't sleep.",
      salutation: 'Goodnight, my heart,',
      body: [
        'Let the day rest for now. Whatever is still unfinished can wait until the morning.',
        'Imagine me sitting beside you, quiet and steady, until your breathing slows and sleep finally finds you.',
      ],
      signature: 'Sweet dreams',
      date: null,
      photo: null,
    },
    {
      id: 'ow-angry',
      label: "Open when you're angry with me.",
      salutation: 'My love,',
      body: [
        'I never want to be the reason you feel hurt or unheard.',
        'Take whatever space you need, and when you are ready, I am here to listen with patience, honesty, and love.',
      ],
      signature: 'Always willing to listen',
      date: null,
      photo: null,
    },
    {
      id: 'ow-smile',
      label: 'Open when you need a smile.',
      salutation: 'To my favourite person,',
      body: [
        'Just a gentle reminder that you have the kind of smile that changes the whole mood of a room.',
        'Go grab something you love, think of our funniest moment together, and smile just once for me right now.',
      ],
      signature: 'Your biggest fan',
      date: null,
      photo: null,
    },
    {
      id: 'ow-hug',
      label: 'Open when you need a hug.',
      salutation: 'Come here,',
      body: [
        'If I could reach through this screen, I would hold you tightly for a long, quiet minute without saying a word.',
        'Until I can do that in person, let these words wrap around you for a moment.',
      ],
      signature: 'Holding you close',
      date: null,
      photo: null,
    },
    {
      id: 'ow-hard',
      label: "Open when you're having a difficult day.",
      salutation: 'Brave heart,',
      body: [
        'Today might feel heavy, and that is okay. You have made it through every hard day before this one.',
        'I am so proud of how hard you try, and I am always in your corner cheering you on.',
      ],
      signature: 'So proud of you',
      date: null,
      photo: null,
    },
    {
      id: 'ow-love',
      label: 'Open when you want to know how much I love you.',
      salutation: 'My forever,',
      body: [
        'More than the quiet mornings, more than all the songs we share, and more than words on paper could ever carry.',
        'Loving you is the easiest and best decision my heart has ever made.',
      ],
      signature: 'With all my love',
      date: null,
      photo: null,
    },
  ],
};

export const REASONS_JAR_CONFIG = {
  heading: 'A jar full of reasons.',
  subtitle: 'Because one reason could never be enough.',
  jarLabel: 'Reasons why I love you.',
  completionMessage: 'If you ever forget how much I love you, read them all again.',
  // Development placeholder reasons — easily expand to 50 or 100+ per customer
  reasons: [
    { id: 'r-01', text: 'The way you laugh before finishing a funny story.' },
    { id: 'r-02', text: 'How safe and peaceful I feel just sitting near you.' },
    { id: 'r-03', text: 'Your kindness to people who might never repay it.' },
    { id: 'r-04', text: 'How you turn simple errands into small adventures.' },
    { id: 'r-05', text: 'The way you remember tiny details about the people you care for.' },
    { id: 'r-06', text: 'Your honesty, even when the truth takes courage.' },
    { id: 'r-07', text: 'How your voice softens when you are genuinely happy.' },
    { id: 'r-08', text: 'The patience you show when life gets messy.' },
    { id: 'r-09', text: 'How deeply you care about the things you love.' },
    { id: 'r-10', text: 'The way you always make me feel understood.' },
    { id: 'r-11', text: 'Your warmth on cold or quiet days.' },
    { id: 'r-12', text: 'How easy it is to be myself around you.' },
    { id: 'r-13', text: 'The little pauses where we just smile at each other.' },
    { id: 'r-14', text: 'How you celebrate small wins like they matter.' },
    { id: 'r-15', text: 'Your curiosity about the world around us.' },
    { id: 'r-16', text: 'The comfort of your hand in mine.' },
    { id: 'r-17', text: 'How you make every place feel more like home.' },
    { id: 'r-18', text: 'The thoughtfulness hidden in everything you do.' },
    { id: 'r-19', text: 'How you listen with your whole heart.' },
    { id: 'r-20', text: 'The way you bring light into ordinary rooms.' },
    { id: 'r-21', text: 'Your strength when things do not go as planned.' },
    { id: 'r-22', text: 'The songs that instantly remind me of you.' },
    { id: 'r-23', text: 'How you make tomorrow feel worth waiting for.' },
    { id: 'r-24', text: 'Simply because you are you.' },
  ],
};

export const SOUNDTRACK_CONFIG = {
  heading: 'If our love had a soundtrack.',
  subtitle: 'Some songs will always sound like you.',
  // Development placeholder tracks — replace with authorized audioUrl or externalUrl
  tracks: [
    {
      id: 'song-01',
      title: 'Our Primary Song',
      artist: 'Add artist name',
      memory: 'The song we will always come back to.',
      occasion: 'Our song',
      date: null,
      audioUrl: null,
      externalUrl: null,
      artworkUrl: null,
      isPrimary: true,
    },
    {
      id: 'song-02',
      title: 'First Drive Together',
      artist: 'Add artist name',
      memory: 'The song playing quietly while the city lights drifted past.',
      occasion: 'First drive',
      date: null,
      audioUrl: null,
      externalUrl: null,
      artworkUrl: null,
    },
    {
      id: 'song-03',
      title: 'Late Night Conversations',
      artist: 'Add artist name',
      memory: 'The melody that still brings me straight back to our first long call.',
      occasion: 'First conversation',
      date: null,
      audioUrl: null,
      externalUrl: null,
      artworkUrl: null,
    },
    {
      id: 'song-04',
      title: 'The One We Always Sing',
      artist: 'Add artist name',
      memory: 'Replace with the song you both know every single word to.',
      occasion: 'Everywhere',
      date: null,
      audioUrl: null,
      externalUrl: null,
      artworkUrl: null,
    },
  ],
};

export const FAVOURITE_PLACES_CONFIG = {
  heading: 'Places that feel like us.',
  subtitle: 'The world became a little more beautiful with you.',
  // Coordinates are intentionally null until verified customer locations are provided
  places: [
    {
      id: 'place-01',
      category: 'Where we first met',
      title: 'Where our story quietly began',
      placeName: '[Add Place Name / City]',
      date: '[Add Date]',
      coordinates: null,
      memory: 'Replace with the memory of the very first place you crossed paths.',
      photo: null,
      mapUrl: null,
    },
    {
      id: 'place-02',
      category: 'Our favourite café',
      title: 'Two cups and endless time',
      placeName: '[Add Café Name]',
      date: '[Add Date]',
      coordinates: null,
      memory: 'Replace with a short note about your go-to corner table.',
      photo: null,
      mapUrl: null,
    },
    {
      id: 'place-03',
      category: 'Our favourite evening spot',
      title: 'Golden hour together',
      placeName: '[Add Spot Name]',
      date: '[Add Date]',
      coordinates: null,
      memory: 'Replace with a memory of watching the sky change colour.',
      photo: null,
      mapUrl: null,
    },
    {
      id: 'place-04',
      category: 'Our first trip',
      title: 'Somewhere new, side by side',
      placeName: '[Add Destination]',
      date: '[Add Date]',
      coordinates: null,
      memory: 'Replace with your favourite moment from your first getaway.',
      photo: null,
      mapUrl: null,
    },
  ],
  futurePlacesHeading: 'Places we still have to discover.',
  futurePlaces: [
    { id: 'future-01', placeName: '[Dream Destination 01]', note: 'Someday soon.' },
    { id: 'future-02', placeName: '[Dream Destination 02]', note: 'On our list.' },
    { id: 'future-03', placeName: '[Dream Destination 03]', note: 'Waiting for us.' },
  ],
};

export const MEMORY_ALBUM_CONFIG = {
  heading: "Moments I'd live again.",
  subtitle: 'Some memories deserve more than a place in our camera roll.',
  closingLines: [
    'My favourite memories are the ones with you.',
    'And the best part is,',
    'we still have so many more to make.',
  ],
  // Reuses existing placeholder photographs from MEMORIES_CONFIG (zero duplicate media)
  pages: [
    {
      id: 'page-01',
      layout: 'A',
      title: 'The day we met',
      date: '[Add Date]',
      caption: 'Replace with a short handwritten note about your first memory together.',
      photos: [{ src: null, alt: 'Memory Photograph Placeholder 01', label: 'Photo Placeholder 01' }],
    },
    {
      id: 'page-02',
      layout: 'B',
      title: 'Little moments that stayed',
      date: '[Add Date]',
      caption: 'Replace with a short story connecting two or three favourite snapshots.',
      photos: [
        { src: null, alt: 'Memory Photograph Placeholder 02', label: 'Photo Placeholder 02' },
        { src: null, alt: 'Memory Photograph Placeholder 03', label: 'Photo Placeholder 03' },
      ],
    },
    {
      id: 'page-03',
      layout: 'D',
      title: 'In your own words',
      date: '[Add Date]',
      caption: 'Every quiet smile, every late evening, every laugh we could not hold back — I keep all of them close.',
      photos: [{ src: null, alt: 'Memory Photograph Placeholder 04', label: 'Photo Placeholder 04' }],
    },
    {
      id: 'page-04',
      layout: 'E',
      title: 'Our favourite frames',
      date: '[Add Date]',
      caption: 'Replace with polaroid moments from your favourite trips and ordinary days.',
      photos: [
        { src: null, alt: 'Polaroid 01', label: 'Polaroid 01' },
        { src: null, alt: 'Polaroid 02', label: 'Polaroid 02' },
        { src: null, alt: 'Polaroid 03', label: 'Polaroid 03' },
      ],
    },
    {
      id: 'page-05',
      layout: 'F',
      title: 'A moment in motion',
      date: '[Add Date]',
      caption: 'Add an optional short customer video clip here. Music ducks softly while it plays.',
      videoUrl: null,
      posterUrl: null,
    },
  ],
};

export const QUIZ_CONFIG = {
  heading: 'How well do you know me?',
  subtitle: "Let's find out, my love.",
  reassurance: "No matter your score, you're still my favourite person.",
  results: {
    high: { minPct: 80, message: 'You know me better than I know myself.' },
    medium: { minPct: 50, message: "You know me pretty well, but I've still got a few surprises for you." },
    low: { minPct: 0, message: 'Looks like we have even more reasons to make memories together.' },
  },
  // Development placeholder questions — replace with customer-specific questions
  questions: [
    {
      id: 'q-01',
      question: 'Where did we first talk for way longer than we planned?',
      options: [
        { id: 'a', label: 'A quiet café table' },
        { id: 'b', label: 'Over late-night messages' },
        { id: 'c', label: 'On a long walk' },
        { id: 'd', label: 'At a mutual friend’s place' },
      ],
      correctId: 'b',
      correctReaction: 'And neither of us wanted to say goodnight.',
      wrongReaction: 'Close — it was those late-night messages that started it all.',
    },
    {
      id: 'q-02',
      question: 'What is the one comfort food I almost never say no to?',
      options: [
        { id: 'a', label: 'Warm pasta' },
        { id: 'b', label: 'Street-side momos or snacks' },
        { id: 'c', label: 'Homemade comfort meal' },
        { id: 'd', label: 'Late-night dessert' },
      ],
      correctId: 'c',
      correctReaction: 'You really do pay attention to the little things.',
      wrongReaction: 'Honestly, I would still share any of these with you.',
    },
    {
      id: 'q-03',
      question: 'Which habit of mine always makes you laugh?',
      options: [
        { id: 'a', label: 'Losing my phone right in my hand' },
        { id: 'b', label: 'Over-explaining simple stories' },
        { id: 'c', label: 'Humming random songs' },
        { id: 'd', label: 'Taking forever to pick a movie' },
      ],
      correctId: 'a',
      correctReaction: 'Guilty as charged — thank you for always finding it.',
      wrongReaction: 'To be fair, I probably do all four.',
    },
    {
      id: 'q-04',
      question: 'What makes an ordinary day instantly better for me?',
      options: [
        { id: 'a', label: 'A quiet evening together' },
        { id: 'b', label: 'A spontaneous drive' },
        { id: 'c', label: 'Hearing your voice on the phone' },
        { id: 'd', label: 'All of the above, honestly' },
      ],
      correctId: 'd',
      correctReaction: 'Always all of the above when it involves you.',
      wrongReaction: 'Trick question — any day with you wins.',
    },
    {
      id: 'q-05',
      question: 'What is my favourite thing about us?',
      options: [
        { id: 'a', label: 'Our inside jokes' },
        { id: 'b', label: 'How peaceful silence feels together' },
        { id: 'c', label: 'How we support each other' },
        { id: 'd', label: 'Everything that makes us, us' },
      ],
      correctId: 'd',
      correctReaction: 'Every single piece of it.',
      wrongReaction: 'Every single one of these is true, really.',
    },
  ],
};

export const WHO_IS_MORE_LIKELY_CONFIG = {
  heading: 'Who is more likely to?',
  subtitle: 'A little game about the two of us.',
  closingMessage: 'Different in so many ways.\nPerfectly us in all the important ones.',
  compareClosingMessage: "Some answers matched.\nSome definitely didn't.\nThat's what makes us, us.",
  firstPhoto: null,
  secondPhoto: null,
  firstNickname: null,
  secondNickname: null,
  // Development placeholder rounds — replace with customer inside jokes
  rounds: [
    {
      id: 'wl-01',
      question: "Who is more likely to steal the other's food?",
      reactions: {
        first: 'No food is safe around you.',
        second: 'Sharing is caring, apparently.',
        both: 'Ordering extra food is officially necessary.',
      },
    },
    {
      id: 'wl-02',
      question: 'Who takes longer to get ready?',
      reactions: {
        first: 'Worth the wait every single time.',
        second: 'Just five more minutes, right?',
        both: 'We should always start getting ready an hour early.',
      },
    },
    {
      id: 'wl-03',
      question: 'Who falls asleep first during movies?',
      reactions: {
        first: 'Lights out before the opening credits finish.',
        second: 'I promise I was just resting my eyes.',
        both: 'The movie definitely wins against both of us.',
      },
    },
    {
      id: 'wl-04',
      question: 'Who is more likely to plan a surprise date?',
      reactions: {
        first: 'Always keeping the little sparks alive.',
        second: 'Secret planner in disguise.',
        both: 'Double the surprises, double the memories.',
      },
    },
    {
      id: 'wl-05',
      question: 'Who sends more random messages during the day?',
      reactions: {
        first: 'And every single one makes me smile.',
        second: 'Just letting you know you are on my mind.',
        both: 'Our chat history is basically our diary.',
      },
    },
    {
      id: 'wl-06',
      question: 'Who laughs at the worst jokes?',
      reactions: {
        first: 'Your laugh makes even bad jokes brilliant.',
        second: 'Zero regrets about loving terrible puns.',
        both: 'An unstoppable comedy duo.',
      },
    },
  ],
};

export const BUCKET_LIST_CONFIG = {
  heading: 'Things we still have to do.',
  subtitle: 'A little list for a lifetime together.',
  addLabel: 'Add another little dream',
  closingMessage: 'A lifetime of quiet mornings and wild adventures still waiting for us.',
  // Development placeholder dreams — replace with actual customer dreams
  items: [
    { id: 'bl-01', title: 'Watch the sunrise together.', category: 'Moments', createdAt: '2026-01-01' },
    { id: 'bl-02', title: 'Go on a spontaneous road trip.', category: 'Travel', createdAt: '2026-01-01' },
    { id: 'bl-03', title: 'Cook dinner together from scratch.', category: 'Home', createdAt: '2026-01-01' },
    { id: 'bl-04', title: 'Dance together in the rain.', category: 'Moments', createdAt: '2026-01-01' },
    { id: 'bl-05', title: 'Recreate our first date.', category: 'Us', createdAt: '2026-01-01' },
    { id: 'bl-06', title: 'Visit our dream destination.', category: 'Travel', createdAt: '2026-01-01' },
    { id: 'bl-07', title: 'Celebrate an anniversary somewhere special.', category: 'Milestones', createdAt: '2026-01-01' },
    { id: 'bl-08', title: 'Build a little home of our own.', category: 'Home', createdAt: '2026-01-01' },
    { id: 'bl-09', title: 'Grow old together.', category: 'Forever', createdAt: '2026-01-01' },
  ],
};

export const SPECIAL_DATES_CONFIG = {
  heading: 'Days worth counting down to.',
  subtitle: 'Every special chapter, past and still to come.',
  // Policy for Feb 29 recurring dates in non-leap years: 'feb28' or 'mar01'
  feb29Policy: 'feb28',
  isPlaceholderDates: true,
  // Development placeholder occasions with explicit ISO timezone offsets
  dates: [
    {
      id: 'sd-01',
      title: 'Our Anniversary',
      date: '2023-02-14T00:00:00+05:30',
      recurring: true,
      note: 'The day everything quietly began.',
    },
    {
      id: 'sd-02',
      title: 'First Trip Together',
      date: '2023-08-20T00:00:00+05:30',
      recurring: true,
      note: 'Replace with the date of your first getaway.',
    },
    {
      id: 'sd-03',
      title: 'A Special Celebration',
      date: '2027-02-14T00:00:00+05:30',
      recurring: false,
      note: 'Add a birthday, trip, or milestone you are looking forward to.',
    },
  ],
};

export const FUTURE_LETTER_CONFIG = {
  heading: 'A letter to our future selves.',
  subtitle: 'Written today, sealed with love, waiting for the right day.',
  sealedDate: '2026-12-23T00:00:00+05:30',
  // Set an explicit ISO date with timezone offset. Keep in the future for sealed state.
  openDate: '2027-12-23T00:00:00+05:30',
  isDevelopmentDemo: true,
  // Non-sensitive development placeholder copy shown ONLY when unlocked
  letterSalutation: 'To us, one year from today,',
  letterBody: [
    'Replace this placeholder with the real letter written for your future selves before sealing it with a secure backend.',
    'When the real time-lock backend is connected, this message will remain encrypted on the server and will only be returned after the opening date arrives.',
  ],
  letterSignature: 'With all the love we have today',
};

export const MEMORIES_CONFIG = [
  {
    id: 'memory-1',
    title: 'The day we met',
    date: '[Add Date — e.g. 14 Feb 2023]',
    location: '[Optional Location]',
    message: 'Replace with a short note about the moment your paths first crossed.',
    photo: createPlaceholderPhotoDataUri('Memory Photograph Placeholder 01', 'REPLACE WITH COUPLE PHOTO'),
    isPlaceholder: true,
    starPosition: [-1.45, 0.55, -2.5],
  },
  {
    id: 'memory-2',
    title: 'Our first conversation',
    date: '[Add Date]',
    location: '[Optional Location]',
    message: 'Replace with a short note about the words that stayed with you.',
    photo: createPlaceholderPhotoDataUri('Memory Photograph Placeholder 02', 'REPLACE WITH COUPLE PHOTO'),
    isPlaceholder: true,
    starPosition: [1.35, 0.72, -5.2],
  },
  {
    id: 'memory-3',
    title: 'The first time we laughed together',
    date: '[Add Date]',
    location: '[Optional Location]',
    message: 'Replace with a short note about that unforgettable laugh.',
    photo: createPlaceholderPhotoDataUri('Memory Photograph Placeholder 03', 'REPLACE WITH COUPLE PHOTO'),
    isPlaceholder: true,
    starPosition: [-1.15, -0.35, -8.0],
  },
  {
    id: 'memory-4',
    title: 'The moment I knew',
    date: '[Add Date]',
    location: '[Optional Location]',
    message: 'Replace with a short note about when everything quietly became clear.',
    photo: createPlaceholderPhotoDataUri('Memory Photograph Placeholder 04', 'REPLACE WITH COUPLE PHOTO'),
    isPlaceholder: true,
    starPosition: [1.20, -0.45, -10.8],
  },
  {
    id: 'memory-5',
    title: 'My favourite memory of us',
    date: '[Add Date]',
    location: '[Optional Location]',
    message: 'Replace with a short note about the memory you want to keep forever.',
    photo: createPlaceholderPhotoDataUri('Memory Photograph Placeholder 05', 'REPLACE WITH COUPLE PHOTO'),
    isPlaceholder: true,
    starPosition: [0.0, 0.28, -13.6],
  },
];
