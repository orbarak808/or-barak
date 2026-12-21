/**
 * The privacy notice and the accessibility statement, in English and
 * Hebrew. DRAFTS for Or's approval: written from what the site actually
 * does (checked in the code on the date below); no legal or compliance
 * claims. Edit the text here; the layout is in src/components/legal/.
 *
 * In a paragraph, {email} becomes the contact email as a link.
 */

export interface LegalSection {
  heading: string;
  paragraphs: string[];
  /** Shown as a bulleted list after the paragraphs */
  list?: string[];
}

export interface LegalDocument {
  title: string;
  /** One line under the title */
  intro: string;
  sections: LegalSection[];
}

type Localized = Record<"en" | "he", LegalDocument>;

/** When these texts were last checked against the site */
export const LEGAL_UPDATED = "2026-12-21";

export const privacyNotice: Localized = {
  en: {
    title: "Privacy",
    intro:
      "This is a personal portfolio site. It has no accounts, no payments and no advertising. This page explains what happens to information when you visit it or write to me.",
    sections: [
      {
        heading: "The contact form",
        paragraphs: [
          "If you send me a message, the form collects your name, your email address and your message. They are stored in a database run by Supabase, and a copy is sent to my inbox as an email notification through Resend.",
          "I use them only to reply to you. They are not shared, sold or used for marketing.",
          "To keep spam out, the form has a hidden field and checks how quickly it was filled in. These checks are not stored. Your IP address is not stored with your message."
        ]
      },
      {
        heading: "Visitor statistics",
        paragraphs: [
          "The site uses Vercel Web Analytics to count page views. It does not use cookies. According to Vercel, a visitor is recognised only by a hash of the incoming request, which is discarded after 24 hours, and the data is not tied to an individual or an IP address.",
          "For each page view it records:"
        ],
        list: [
          "the page address and the referring page",
          "an approximate location (country, region, city)",
          "the browser, operating system and device type, with their versions",
          "the time of the visit"
        ]
      },
      {
        heading: "Films, photographs and Google",
        paragraphs: [
          "The films are hosted on YouTube. A video player loads only when you click a film, and it uses YouTube's privacy-enhanced mode (youtube-nocookie.com). Once a video plays, Google may set cookies and collect information under Google's own privacy policy.",
          "Film thumbnails and the photographs in the gallery are delivered through this site, so viewing a page does not contact Google. When you open a photograph full size, it is loaded directly from Google Drive, so Google receives technical information such as your IP address."
        ]
      },
      {
        heading: "Cookies",
        paragraphs: [
          "The site itself sets one cookie, app.locale, which remembers the language the site is shown in. It is kept for one year and contains nothing else. No advertising or tracking cookies are set by the site."
        ]
      },
      {
        heading: "Hosting",
        paragraphs: [
          "The site is hosted by Vercel. As with any website, the hosting provider receives technical information about each request, such as IP address and browser type, in order to deliver the pages."
        ]
      },
      {
        heading: "Your information",
        paragraphs: [
          "To see, correct or delete what you sent through the contact form, write to me at {email} and I will take care of it."
        ]
      }
    ]
  },
  he: {
    title: "פרטיות",
    intro:
      "זהו אתר תיק עבודות אישי. אין בו חשבונות משתמש, תשלומים או פרסומות. בעמוד הזה מוסבר מה קורה למידע כשנכנסים לאתר או כותבים לי.",
    sections: [
      {
        heading: "טופס יצירת הקשר",
        paragraphs: [
          "כששולחים לי הודעה, הטופס אוסף שם, כתובת אימייל ואת ההודעה. הם נשמרים במסד נתונים של Supabase, ועותק נשלח לתיבת הדואר שלי כהתראה במייל דרך Resend.",
          "אני משתמש בהם רק כדי לענות לך. הם לא מועברים, לא נמכרים ולא משמשים לשיווק.",
          "כדי לסנן ספאם, בטופס יש שדה נסתר ובדיקה של מהירות המילוי. הבדיקות האלה לא נשמרות. כתובת ה-IP לא נשמרת יחד עם ההודעה."
        ]
      },
      {
        heading: "סטטיסטיקת ביקורים",
        paragraphs: [
          "האתר משתמש ב-Vercel Web Analytics כדי לספור צפיות בעמודים, בלי עוגיות. לפי Vercel, מבקר מזוהה רק באמצעות גיבוב (hash) של הבקשה, שנמחק אחרי 24 שעות, והנתונים לא נקשרים לאדם מסוים או לכתובת IP.",
          "בכל צפייה בעמוד נרשמים:"
        ],
        list: [
          "כתובת העמוד והעמוד שממנו הגעת",
          "מיקום משוער (מדינה, אזור, עיר)",
          "הדפדפן, מערכת ההפעלה וסוג המכשיר, עם הגרסאות שלהם",
          "זמן הביקור"
        ]
      },
      {
        heading: "סרטים, תמונות וגוגל",
        paragraphs: [
          "הסרטים מאוחסנים ביוטיוב. נגן הווידאו נטען רק אחרי לחיצה על סרט, ומשתמש במצב הפרטיות המוגברת של יוטיוב (youtube-nocookie.com). ברגע שסרט מתחיל להתנגן, גוגל עשויה להגדיר עוגיות ולאסוף מידע לפי מדיניות הפרטיות שלה.",
          "תמונות התצוגה של הסרטים והצילומים בגלריה מוגשים דרך האתר עצמו, כך שצפייה בעמוד לא פונה לגוגל. כשפותחים צילום בגודל מלא, הוא נטען ישירות מגוגל דרייב, ולכן גוגל מקבלת מידע טכני כמו כתובת ה-IP."
        ]
      },
      {
        heading: "עוגיות",
        paragraphs: [
          "האתר עצמו מגדיר עוגייה אחת, app.locale, שזוכרת את שפת התצוגה. היא נשמרת לשנה ולא מכילה שום דבר אחר. האתר לא מגדיר עוגיות פרסום או מעקב."
        ]
      },
      {
        heading: "אחסון",
        paragraphs: [
          "האתר מאוחסן ב-Vercel. כמו בכל אתר, ספק האחסון מקבל מידע טכני על כל בקשה, כמו כתובת IP וסוג דפדפן, כדי להציג את העמודים."
        ]
      },
      {
        heading: "המידע שלך",
        paragraphs: [
          "כדי לראות, לתקן או למחוק את מה ששלחת בטופס, אפשר לכתוב לי לכתובת {email} ואטפל בזה."
        ]
      }
    ]
  }
};

export const accessibilityStatement: Localized = {
  en: {
    title: "Accessibility",
    intro:
      "I want everyone to be able to watch, read and get in touch. This page describes what has been done so far and what is still open.",
    sections: [
      {
        heading: "The standard",
        paragraphs: [
          "The site aims for the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA. It was last reviewed on the date below, with automated checks (axe-core) on every public page and a manual keyboard review."
        ]
      },
      {
        heading: "What has been done",
        paragraphs: [],
        list: [
          "A “Skip to content” link, a visible focus outline and a logical order for keyboard users",
          "Video and image dialogs that take focus, close with Escape and return focus to where you were",
          "Carousels and the film programme that work with the arrow keys",
          "Text alternatives for images, and decorative images hidden from screen readers",
          "Form fields with labels, and errors that are announced",
          "Text colours checked for contrast against the dark background",
          "Animation, the background video and automatic slides stop when your device asks for reduced motion, and the background video has a pause button"
        ]
      },
      {
        heading: "Known limitations",
        paragraphs: [],
        list: [
          "The films are played in YouTube's own player. Its controls are provided by YouTube, and captions are available only where they have been added to the video on YouTube.",
          "The photographs in the gallery have generic descriptions (such as “Selected work 1” or “Catalog image 2”) rather than a description of each picture.",
          "The site is shown in English. A Hebrew version is in preparation."
        ]
      },
      {
        heading: "Report a problem",
        paragraphs: [
          "If something on the site doesn't work for you, please tell me at {email}. Describe the page and what happened, and I will do my best to fix it."
        ]
      }
    ]
  },
  he: {
    title: "נגישות",
    intro:
      "חשוב לי שכל אחד ואחת יוכלו לצפות, לקרוא וליצור קשר. בעמוד הזה מתואר מה נעשה עד עכשיו ומה עדיין פתוח.",
    sections: [
      {
        heading: "התקן",
        paragraphs: [
          "האתר שואף לעמוד בהנחיות הנגישות לתוכן אינטרנט (WCAG) 2.2 ברמה AA. הבדיקה האחרונה נעשתה בתאריך שלמטה, עם בדיקות אוטומטיות (axe-core) בכל העמודים הציבוריים ובדיקה ידנית במקלדת."
        ]
      },
      {
        heading: "מה נעשה",
        paragraphs: [],
        list: [
          "קישור „דילוג לתוכן”, מסגרת מיקוד גלויה וסדר הגיוני למשתמשי מקלדת",
          "חלונות וידאו ותמונות שמקבלים את המיקוד, נסגרים ב-Escape ומחזירים את המיקוד למקום שבו היית",
          "קרוסלות ותוכניית הסרטים שעובדות עם מקשי החיצים",
          "טקסט חלופי לתמונות, ותמונות דקורטיביות מוסתרות מקוראי מסך",
          "שדות טופס עם תוויות, והודעות שגיאה שמוקראות",
          "צבעי טקסט שנבדקו לניגודיות מול הרקע הכהה",
          "אנימציות, וידאו הרקע והחלפה אוטומטית נעצרים כשהמכשיר מבקש תנועה מופחתת, ולווידאו הרקע יש כפתור השהיה"
        ]
      },
      {
        heading: "מגבלות ידועות",
        paragraphs: [],
        list: [
          "הסרטים מתנגנים בנגן של יוטיוב. הפקדים שלו מגיעים מיוטיוב, וכתוביות זמינות רק בסרטים שהועלו אליהם כתוביות ביוטיוב.",
          "לצילומים בגלריה יש תיאורים כלליים (כמו „Selected work 1” או „Catalog image 2”) ולא תיאור של כל תמונה.",
          "האתר מוצג באנגלית. גרסה בעברית בהכנה."
        ]
      },
      {
        heading: "דיווח על בעיה",
        paragraphs: [
          "אם משהו באתר לא עובד בשבילך, אפשר לכתוב לי לכתובת {email}. כדאי לציין את העמוד ומה קרה, ואעשה כמיטב יכולתי לתקן."
        ]
      }
    ]
  }
};
