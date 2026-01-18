import { useState, useEffect } from "react";

// This is a custom hook. It takes a value (what you type) and a delay (time in ms).
export function useDebounce(value, delay) {
  // 1. State to store the "debounced" value
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // 2. Set a timer to update the value after 'delay' milliseconds
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // 3. If the user types again *before* the timer ends, clear the old timer.
    // This is the magic part that cancels the previous search.
    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}