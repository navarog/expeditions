import { useEffect, useRef, useState } from "react";
import { fromSearchParams, sameButText, withView } from "./address.mjs";

// The browser's own two methods, taken before any other script can wrap
// them. Google's tag, once a visitor has accepted it, can count a change of
// the address as a page view. The browser sends no event for `pushState`
// and `replaceState`, so a script that wants to hear of them wraps the two
// on `history`. This site has one page, and a change of view is not a visit
// to another one, so the view is written with the methods as the browser
// made them. See "View in the address" in CLAUDE.md.
const { pushState, replaceState } = window.history;

const RETRY_MS = 1000;

const readView = () => fromSearchParams(window.location.search);
const searchNow = () => window.location.search.replace(/^\?/, "");

// The view (search text, kinds, expansions) kept in the address bar, so that
// a link shows the same list, a reload keeps it and Back undoes the last
// change. Every change of a filter is a step of its own. Typing is one step:
// the first letter adds an entry and the following letters replace it, so
// Back after a search goes back to the list before it, not one letter at a
// time. The first run only tidies the address that was opened: what it holds
// of the view is written the way this site writes it, and parameters that
// are not the view's stay as they came.
export default function useViewInAddress() {
  const [query, setQuery] = useState(readView);
  // The view the address holds now; null when the address was not written
  // here (the first run, and after Back or Forward).
  const inAddress = useRef(null);
  const typing = useRef(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const search = withView(window.location.search, query);
    const before = searchNow();
    if (search !== before) {
      const { pathname, hash } = window.location;
      const url = `${pathname}${search ? `?${search}` : ""}${hash}`;
      const textOnly = inAddress.current !== null && sameButText(inAddress.current, query);
      const replace = inAddress.current === null || (textOnly && typing.current);
      try {
        (replace ? replaceState : pushState).call(window.history, null, "", url);
      } catch {
        // Safari throws when the address has been changed too often in a
        // short time. An error here would take the whole page down.
      }
      // Chrome does not throw: past its own limit it drops the change
      // without a word. Either way the address did not take the change.
      // The list is right; the address is tried again in a moment.
      if (searchNow() === before) {
        const timer = setTimeout(() => setAttempt((n) => n + 1), RETRY_MS);
        return () => clearTimeout(timer);
      }
      typing.current = textOnly;
    }
    inAddress.current = query;
  }, [query, attempt]);

  useEffect(() => {
    // Back or Forward. The event stops here: nothing else on the page needs
    // it, and a tag that counts changes of the address as page views would
    // count the step (see the top of this file). This listener is added
    // before the tag can be on the page, so it runs first.
    const onPopState = (event) => {
      event.stopImmediatePropagation();
      typing.current = false;
      inAddress.current = null;
      setQuery(readView());
    };
    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
  }, []);

  return [query, setQuery];
}
