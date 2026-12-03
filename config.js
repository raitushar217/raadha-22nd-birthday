/**
 * ============================================================
 *  MIDNIGHT CONFETTI — SINGLE-FILE SITE CONFIGURATION
 *  Edit this file to customize names, dates, photos, wishes,
 *  puzzle image, password gate, and final letter.
 * ============================================================
 */
window.BIRTHDAY_CONFIG = {
  recipientName: "Raadha",
  age: 22,
  birthdayDate: "3rd December 2026",
  siteTitle: "Happy 22nd Birthday, Raadha!",

  // Optional password gate (set enabled: true to require a passcode before entering)
  passwordGate: {
    enabled: false,
    passcode: "22",
    hint: "Hint: The fabulous age you're turning today!",
    prompt: "psst, Raadha — enter the secret number to unlock your midnight party",
    wrongMessage: "Nope! Nice try, birthday girl. Check the hint!"
  },

  // 12 rotating cheeky & warm wishes (used in popups, puzzle rewards, wish jar, and Easter eggs)
  wishes: [
    "Another year older, same level of chaos.",
    "You're not old, you're limited edition.",
    "Cake first. Adulting later.",
    "Legally, you can now blame everything on age.",
    "May your Wi-Fi be strong and your excuses stronger.",
    "You're aging like fine wine: loud, expensive and slightly dramatic.",
    "22 looks dangerously good on you, Raadha.",
    "Calories don't count when the candles are lit.",
    "Here's to bad decisions that make great stories.",
    "Still iconic. Still undefeated. Happy 22nd!",
    "Official reminder: today, everyone has to agree with you.",
    "Keep shining, keep snacking, keep being wonderfully chaotic."
  ],

  // Background drifting Polaroid photos (10 real photos from /photos)
  photos: [
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.44.jpeg", caption: "Midnight sparkle", alt: "Birthday memory photo of Raadha 1" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.44%20(1).jpeg", caption: "Sweetest chaos", alt: "Birthday memory photo of Raadha 2" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.44%20(2).jpeg", caption: "Chapter 22", alt: "Birthday memory photo of Raadha 3" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.44%20(3).jpeg", caption: "Main character energy", alt: "Birthday memory photo of Raadha 4" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.45.jpeg", caption: "Golden vibes", alt: "Birthday memory photo of Raadha 5" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.45%20(1).jpeg", caption: "Unapologetically Raadha", alt: "Birthday memory photo of Raadha 6" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.45%20(2).jpeg", caption: "Cheers to 22", alt: "Birthday memory photo of Raadha 7" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.34.46.jpeg", caption: "Wish upon a star", alt: "Birthday memory photo of Raadha 8" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.36.18.jpeg", caption: "Forever iconic", alt: "Birthday memory photo of Raadha 9" },
    { src: "photos/WhatsApp%20Image%202026-12-02%20at%2016.36.18%20(1).jpeg", caption: "Raadha Day", alt: "Birthday memory photo of Raadha 10" }
  ],

  // Stage copy & game settings
  stages: {
    welcome: {
      heading: "happy birthday, Raadha",
      subtitle: "22 years of brilliance, laughter, and mild mayhem — 3rd December 2026",
      cta: "tap to begin",
      balloonHint: "Psst: tap the balloons to pop them!"
    },
    puzzle: {
      title: "unlock the memory",
      subtitle: "Slide the tiles to put Raadha's birthday snapshot back together.",
      image: "photos/puzzle-raadha.jpeg",
      imageAlt: "Raadha's birthday snapshot puzzle",
      unlockedWishIndex: 0, // Uses wishes[0] as the first cheeky reward
      nextCta: "next surprise"
    },
    catcher: {
      title: "catch the treats",
      subtitle: "Catch 10 cupcakes, stars & gifts! Move with your finger, mouse, or arrow keys.",
      targetScore: 10,
      maxMisses: 4,
      retryMessages: [
        "The cupcakes escaped! Gravity: 1, Raadha: 0. Ready for a rematch?",
        "Whoa, those treats are slippery! Give it another whirl, Raadha.",
        "Almost had 'em! Even birthday stars need a second take."
      ],
      winMessage: "Sweet victory! 10/10 reflexes, Raadha.",
      nextCta: "light the cake"
    },
    cake: {
      title: "make a wish",
      subtitle: "Tap every candle to light it up, then blow into your mic (or tap the button) to blow them out!",
      blowPrompt: "All candles lit! Blow into your mic or tap below:",
      blowButton: "blow out candles",
      micButton: "use microphone",
      finaleTitle: "happy 22nd, Raadha!",
      finaleSubtitle: "Close your eyes and make your biggest wish for 22.",
      nextCta: "open your letter"
    },
    letter: {
      title: "a note for Raadha",
      subtitle: "Tap the wax seal to open your birthday letter.",
      envelopeLabel: "For Raadha — 3rd December 2026",
      // 80 to 120 words, sincere, with one cheeky line at the end
      body: [
        "Dear Raadha,",
        "Happy 22nd birthday! Looking back at every laugh, late-night talk, and ridiculous adventure we have shared, I am endlessly grateful to have you in my life. You bring warmth, chaos, and unmistakable sparkle into every room you walk into, and watching you grow into the brilliant, kind, and unstoppable person you are today has been such a joy. May this year bring you bold new dreams, quiet mornings when you need them, and every bit of happiness you deserve. Thank you for always being unapologetically you.",
        "Now go eat an unreasonable amount of cake before anyone asks you to act your age."
      ],
      signature: "With so much love, always, Daddypie",
      replayCta: "replay party",
      shareCta: "share the love",
      shareText: "Celebrating Raadha turning 22 on 3rd December 2026!"
    }
  },

  // Easter egg & Wish Jar labels
  easterEggs: {
    moonMessage: "Moon secret unlocked! The cosmos officially declares today Raadha Day.",
    starMessage: "You found the hidden shooting star! Double birthday luck activated."
  },
  wishJar: {
    title: "Raadha's wish jar",
    subtitle: "Pick any glowing star for a hand-picked birthday fortune.",
    buttonLabel: "Wish Jar"
  }
};
