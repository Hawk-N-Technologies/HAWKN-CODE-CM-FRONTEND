import { useEffect, useState } from "react";
import { CalendarHeart, X } from "lucide-react";
import { getTodaysBirthdays } from "../../services/birthdayService";

/**
 * Slim "Today is …'s birthday" line on every staff Overview page.
 * Shows nothing when nobody has a birthday today (or if loading fails), and
 * can be hidden for the rest of the day.
 */

const DISMISS_KEY = "hawkn-birthday-banner-hidden";

// "Asha" · "Asha and Ravi" · "Asha, Ravi and Meera"
function joinNames(names) {
  if (names.length <= 1) return names[0] || "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function readHiddenDate() {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function messageFor(people) {
  const you = people.find((person) => person.isYou);
  const others = people.filter((person) => !person.isYou);
  const otherNames = joinNames(others.map((person) => person.name));

  if (you) {
    return {
      title: `Happy Birthday, ${you.firstName}! 🎂🎉`,
      text: others.length
        ? `You share your special day with ${otherNames} 🥳 Wishing you all a fantastic year ahead 🎈🎁`
        : "The whole Hawk'N family is wishing you a fantastic year ahead, full of joy and success 🥳🎈🎁",
    };
  }

  return {
    title:
      others.length === 1
        ? `Today is ${others[0].name}'s birthday! 🎂🎉`
        : `${otherNames} are celebrating their birthdays today! 🎂🎉`,
    text: `Don't forget to wish ${others.length === 1 ? "them" : "everyone"} a very happy birthday and a wonderful year ahead 🥳🎈🎁`,
  };
}

export default function BirthdayBanner() {
  const [birthdays, setBirthdays] = useState(null);
  const [hiddenDate, setHiddenDate] = useState(readHiddenDate);

  useEffect(() => {
    let active = true;
    getTodaysBirthdays()
      .then((data) => {
        if (active) setBirthdays(data);
      })
      .catch(() => {
        // Not important enough to show an error on the dashboard
      });
    return () => {
      active = false;
    };
  }, []);

  if (!birthdays?.people?.length || hiddenDate === birthdays.date) return null;

  const { title, text } = messageFor(birthdays.people);

  const hideForToday = () => {
    setHiddenDate(birthdays.date);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, birthdays.date);
    } catch {
      // Storage unavailable — hidden until the page reloads
    }
  };

  return (
    <section
      aria-label="Birthdays today"
      className="mb-5 flex items-start gap-3 overflow-hidden rounded-2xl border border-cm-purple-500/20 bg-gradient-to-r from-cm-purple-100 via-white to-white p-4 shadow-sm sm:items-center sm:px-5"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cm-purple-100 text-cm-purple-500">
        <CalendarHeart className="h-5 w-5" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cm-purple-500">
          Birthday today
        </p>
        <p className="text-base font-bold text-slate-900">{title}</p>
        <p className="text-xs leading-5 text-slate-600">{text}</p>
      </div>

      <span className="hidden shrink-0 text-2xl sm:block" aria-hidden="true">
        🎈🎁
      </span>

      <button
        type="button"
        onClick={hideForToday}
        aria-label="Hide birthday message for today"
        title="Hide for today"
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-cm-purple-100 hover:text-cm-purple-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cm-focus/30"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </section>
  );
}
